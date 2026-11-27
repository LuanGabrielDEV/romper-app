-- =============================================================================
-- Romper por Dentro — processamento de webhooks (Asaas) e ciclo de vida da conta
-- -----------------------------------------------------------------------------
-- * ingest_billing_event: a Edge Function asaas-webhook valida o token, valida o
--   formato do JSON e chama esta RPC com a service_role. Inserção do evento +
--   efeitos acontecem numa única transação; reentregas viram 'duplicate'.
-- * O estado da assinatura é sempre RECALCULADO a partir dos pagamentos
--   (refresh_subscription), o que torna o processamento seguro contra eventos
--   fora de ordem.
-- * Exclusão de conta: prepare/complete_account_deletion são chamadas pela
--   rotina process-account-deletions, antes e depois de auth.admin.deleteUser.
-- Nomes de eventos/status do Asaas: validar no sandbox (ver ARCHITECTURE.md §6).
-- =============================================================================

alter table public.billing_events
  add column attempts smallint not null default 0;

-- Busca dos eventos de um cliente do gateway (anonimização na exclusão de conta).
create index billing_events_payment_customer_idx
  on public.billing_events ((payload -> 'payment' ->> 'customer'));
create index billing_events_subscription_customer_idx
  on public.billing_events ((payload -> 'subscription' ->> 'customer'));

-- -----------------------------------------------------------------------------
-- Mapeamentos do Asaas → domínio
-- -----------------------------------------------------------------------------

create or replace function private.asaas_payment_status(p_event_type text, p_status text)
returns public.payment_status
language sql
immutable
set search_path = ''
as $$
  select case
    when p_event_type = 'PAYMENT_DELETED' then 'canceled'
    when p_status in ('PENDING', 'AWAITING_RISK_ANALYSIS') then 'pending'
    when p_status = 'CONFIRMED' then 'confirmed'
    when p_status in ('RECEIVED', 'RECEIVED_IN_CASH', 'DUNNING_RECEIVED') then 'received'
    when p_status in ('OVERDUE', 'DUNNING_REQUESTED') then 'overdue'
    when p_status in ('REFUNDED', 'REFUND_REQUESTED', 'REFUND_IN_PROGRESS', 'CHARGEBACK_REQUESTED',
                      'CHARGEBACK_DISPUTE', 'AWAITING_CHARGEBACK_REVERSAL') then 'refunded'
    else null
  end::public.payment_status;
$$;

create or replace function private.asaas_billing_type(p_value text)
returns public.billing_type
language sql
immutable
set search_path = ''
as $$
  select case p_value
    when 'PIX' then 'pix'
    when 'CREDIT_CARD' then 'credit_card'
    else 'undefined'
  end::public.billing_type;
$$;

-- -----------------------------------------------------------------------------
-- Estado da assinatura derivado dos pagamentos (idempotente e independente da ordem)
-- -----------------------------------------------------------------------------

create or replace function private.refresh_subscription(p_subscription_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sub        public.subscriptions;
  v_step       interval;
  v_period_end timestamptz;
  v_last_paid  date;
  v_overdue    boolean;
  v_billing    public.billing_type;
begin
  select * into v_sub from public.subscriptions where id = p_subscription_id for update;
  if not found then
    return;
  end if;

  select case p.interval when 'yearly' then interval '1 year' else interval '1 month' end
    into v_step
  from public.plans p where p.id = v_sub.plan_id;

  -- Acesso pago vai até o próximo vencimento após o último pagamento confirmado.
  select max(due_date) into v_last_paid
  from public.payments
  where subscription_id = p_subscription_id and status in ('confirmed', 'received');

  v_period_end := case
    when v_last_paid is null then null
    else (v_last_paid + v_step)::timestamp at time zone 'America/Sao_Paulo'
  end;

  -- Inadimplente se existe cobrança vencida mais nova que o último pagamento.
  select exists (
    select 1 from public.payments
    where subscription_id = p_subscription_id
      and status = 'overdue'
      and (v_last_paid is null or due_date > v_last_paid)
  ) into v_overdue;

  select billing_type into v_billing
  from public.payments
  where subscription_id = p_subscription_id and status in ('confirmed', 'received')
  order by due_date desc
  limit 1;

  update public.subscriptions
     set current_period_end = v_period_end,
         billing_type = coalesce(v_billing, billing_type),
         status = case
           when status in ('canceled', 'expired') then status   -- terminal do nosso lado
           when v_overdue then 'past_due'
           when v_last_paid is not null then 'active'
           else 'pending'
         end::public.subscription_status
   where id = p_subscription_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Processamento de um evento já gravado
-- -----------------------------------------------------------------------------

create or replace function private.process_billing_event(p_event_id bigint)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event   public.billing_events;
  v_payment jsonb;
  v_subdata jsonb;
  v_sub     public.subscriptions;
  v_status  public.payment_status;
  v_result  text := 'processed';
begin
  select * into v_event from public.billing_events where id = p_event_id for update;
  if v_event.processed_at is not null then
    return 'duplicate';
  end if;

  update public.billing_events set attempts = attempts + 1 where id = p_event_id;

  begin
    if v_event.event_type like 'PAYMENT\_%' then
      v_payment := v_event.payload -> 'payment';
      if v_payment ->> 'id' is null then
        raise exception 'payload_without_payment';
      end if;

      if v_payment ->> 'subscription' is null then
        v_result := 'ignored';   -- cobrança avulsa: fora do escopo da v1
      else
        select * into v_sub from public.subscriptions
        where provider = 'asaas' and provider_subscription_id = v_payment ->> 'subscription';
        if not found then
          -- Webhook chegou antes do registro local: falha temporária, o retry resolve.
          raise exception 'unknown_subscription: %', v_payment ->> 'subscription';
        end if;

        v_status := private.asaas_payment_status(v_event.event_type, v_payment ->> 'status');
        if v_status is null then
          raise exception 'unmapped_payment_status: %', v_payment ->> 'status';
        end if;

        insert into public.payments as p
          (subscription_id, user_id, provider, provider_payment_id, status, billing_type,
           value_cents, due_date, paid_at, invoice_url)
        values (
          v_sub.id, v_sub.user_id, 'asaas', v_payment ->> 'id', v_status,
          private.asaas_billing_type(v_payment ->> 'billingType'),
          round((v_payment ->> 'value')::numeric * 100)::integer,
          (v_payment ->> 'dueDate')::date,
          case when v_status in ('confirmed', 'received')
               then coalesce((v_payment ->> 'confirmedDate')::timestamptz,
                             (v_payment ->> 'paymentDate')::timestamptz,
                             now())
          end,
          v_payment ->> 'invoiceUrl'
        )
        on conflict (provider, provider_payment_id) do update
          -- Evento atrasado (pendente/vencido) não rebaixa um pagamento já confirmado.
          set status       = case
                               when p.status in ('confirmed', 'received')
                                    and excluded.status in ('pending', 'overdue') then p.status
                               else excluded.status
                             end,
              billing_type = excluded.billing_type,
              value_cents  = excluded.value_cents,
              due_date     = excluded.due_date,
              paid_at      = coalesce(p.paid_at, excluded.paid_at),
              invoice_url  = coalesce(excluded.invoice_url, p.invoice_url);

        perform private.refresh_subscription(v_sub.id);
      end if;

    elsif v_event.event_type in ('SUBSCRIPTION_DELETED', 'SUBSCRIPTION_INACTIVATED') then
      v_subdata := v_event.payload -> 'subscription';
      update public.subscriptions
         set status = 'canceled',
             cancel_at_period_end = true,
             canceled_at = coalesce(canceled_at, now())
       where provider = 'asaas' and provider_subscription_id = v_subdata ->> 'id';
      if not found then
        v_result := 'ignored';
      end if;

    else
      v_result := 'ignored';   -- eventos não usados pela v1
    end if;

    update public.billing_events
       set processed_at = now(), error = null
     where id = p_event_id;

  exception when others then
    -- Só os efeitos deste bloco são desfeitos; o evento fica gravado com o erro para retry.
    update public.billing_events set error = left(sqlerrm, 500) where id = p_event_id;
    v_result := 'failed';
  end;

  return v_result;
end;
$$;

-- -----------------------------------------------------------------------------
-- RPCs de serviço (somente service_role, chamadas por Edge Functions)
-- -----------------------------------------------------------------------------

-- Retorno: processed | ignored | duplicate | failed. A Edge Function responde 200
-- em todos os casos (o retry é nosso, via billing-retry), exceto se a RPC lançar erro.
create or replace function public.ingest_billing_event(p_provider_event_id text, p_event_type text, p_payload jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
begin
  if coalesce(p_provider_event_id, '') = '' or coalesce(p_event_type, '') = '' or p_payload is null then
    raise exception 'invalid_billing_event' using errcode = '22023';
  end if;

  insert into public.billing_events (provider, provider_event_id, event_type, payload)
  values ('asaas', p_provider_event_id, p_event_type, p_payload)
  on conflict (provider, provider_event_id) do nothing
  returning id into v_id;

  if v_id is null then
    -- Reentrega: só reprocessa se a tentativa anterior falhou e ninguém está processando agora.
    select id into v_id
    from public.billing_events
    where provider = 'asaas' and provider_event_id = p_provider_event_id and processed_at is null
    for update skip locked;

    if v_id is null then
      return 'duplicate';
    end if;
  end if;

  return private.process_billing_event(v_id);
end;
$$;

-- Rotina billing-retry (pg_cron): reprocessa falhas recentes.
create or replace function public.retry_billing_events(p_limit integer default 50)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id      bigint;
  v_result  text;
  v_summary jsonb := '{}'::jsonb;
begin
  for v_id in
    select id from public.billing_events
    where processed_at is null
      and received_at < now() - interval '1 minute'
      and received_at > now() - interval '7 days'
      and attempts < 20
    order by received_at
    limit p_limit
    for update skip locked
  loop
    v_result := private.process_billing_event(v_id);
    v_summary := jsonb_set(v_summary, array[v_result],
                           to_jsonb(coalesce((v_summary ->> v_result)::integer, 0) + 1));
  end loop;
  return v_summary;
end;
$$;

-- Minimização: payloads (nome, e-mail, CPF do pagador) não ficam além do necessário.
create or replace function public.purge_billing_payloads(p_older_than interval default interval '90 days')
returns integer
language sql
security definer
set search_path = ''
as $$
  with purged as (
    update public.billing_events
       set payload = jsonb_build_object('redacted', true, 'reason', 'retention')
     where processed_at is not null
       and received_at < now() - p_older_than
       and not (payload ? 'redacted')
    returning 1
  )
  select count(*)::integer from purged;
$$;

-- Passo 1 da exclusão (antes do deleteUser): valida a carência, anonimiza os payloads do
-- gateway e devolve as assinaturas a cancelar no Asaas.
create or replace function public.prepare_account_deletion(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer text;
  v_subs     jsonb;
begin
  perform 1 from public.account_deletion_requests
   where user_id = p_user_id
     and canceled_at is null
     and completed_at is null
     and scheduled_for <= now()
   for update;
  if not found then
    raise exception 'deletion_not_due' using errcode = '42501';
  end if;

  select provider_customer_id into v_customer from public.billing_customers where user_id = p_user_id;

  if v_customer is not null then
    update public.billing_events
       set payload = jsonb_build_object('redacted', true, 'reason', 'account_deletion')
     where payload -> 'payment' ->> 'customer' = v_customer
        or payload -> 'subscription' ->> 'customer' = v_customer;
  end if;

  select coalesce(jsonb_agg(provider_subscription_id), '[]'::jsonb) into v_subs
  from public.subscriptions
  where user_id = p_user_id
    and provider_subscription_id is not null
    and status in ('pending', 'active', 'past_due');

  return jsonb_build_object('provider_customer_id', v_customer, 'subscriptions_to_cancel', v_subs);
end;
$$;

-- Passo 3 (depois do deleteUser): registra a conclusão. O cascade já apagou os dados pessoais;
-- subscriptions/payments/billing_customers ficam com user_id = NULL (retenção fiscal).
create or replace function public.complete_account_deletion(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'user_still_exists' using errcode = '55000';
  end if;

  update public.account_deletion_requests
     set completed_at = now()
   where user_id = p_user_id and completed_at is null;
end;
$$;

-- -----------------------------------------------------------------------------
-- Privilégios: nada disso é acessível a usuárias
-- -----------------------------------------------------------------------------

revoke all on function private.asaas_payment_status(text, text)    from public, anon, authenticated;
revoke all on function private.asaas_billing_type(text)            from public, anon, authenticated;
revoke all on function private.refresh_subscription(uuid)          from public, anon, authenticated;
revoke all on function private.process_billing_event(bigint)       from public, anon, authenticated;
grant execute on function private.asaas_payment_status(text, text) to service_role;
grant execute on function private.asaas_billing_type(text)         to service_role;
grant execute on function private.refresh_subscription(uuid)       to service_role;
grant execute on function private.process_billing_event(bigint)    to service_role;

revoke all on function public.ingest_billing_event(text, text, jsonb) from public, anon, authenticated;
revoke all on function public.retry_billing_events(integer)           from public, anon, authenticated;
revoke all on function public.purge_billing_payloads(interval)        from public, anon, authenticated;
revoke all on function public.prepare_account_deletion(uuid)          from public, anon, authenticated;
revoke all on function public.complete_account_deletion(uuid)         from public, anon, authenticated;
grant execute on function public.ingest_billing_event(text, text, jsonb) to service_role;
grant execute on function public.retry_billing_events(integer)           to service_role;
grant execute on function public.purge_billing_payloads(interval)        to service_role;
grant execute on function public.prepare_account_deletion(uuid)          to service_role;
grant execute on function public.complete_account_deletion(uuid)         to service_role;
