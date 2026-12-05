\set ON_ERROR_STOP 1
\set QUIET 1
\pset format unaligned
\pset tuples_only on

-- ---------------------------------------------------------------- setup (superuser)
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test', '{"display_name":"Admin"}'),
  ('00000000-0000-0000-0000-000000000001', 'u1@test',   '{"display_name":"Ana","terms_version":"v1","privacy_version":"v1"}'),
  ('00000000-0000-0000-0000-000000000002', 'u2@test',   '{"full_name":"Bia"}');
insert into public.user_roles values ('00000000-0000-0000-0000-00000000000a', 'admin');

select 'T01 trigger criou perfil/stats/prefs/consents: ' ||
  ((select count(*) from profiles) = 3 and (select count(*) from user_stats) = 3
   and (select count(*) from notification_preferences) = 3 and (select count(*) from consents) = 2);

-- ---------------------------------------------------------------- admin cadastra conteúdo
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);

insert into track_days (track_id, day_number, title, is_published, access_tier)
select t.id, n, 'Dia ' || n, true, 'paid'
from tracks t, generate_series(1, 10) n where t.stage = 'reconhecer';
-- dia 10 agendado para o futuro
update track_days set publish_at = now() + interval '3 days' where day_number = 10;

insert into day_contents (track_day_id, audio_path, audio_duration_seconds, reflection_question, activity_title, activity_instructions)
select d.id, 'reconhecer/dia-' || d.day_number || '.mp3', 180, 'Pergunta ' || d.day_number, 'Atividade', 'Faça X'
from track_days d;

insert into storage.objects (bucket_id, name) select 'audios', audio_path from day_contents;

insert into assessment_questions (stage, prompt, position) values
  ('reconhecer', 'Q1', 1), ('romper', 'Q2', 2), ('mudar_relacao', 'Q3', 3), ('partir_acao', 'Q4', 4);

select 'T02 admin vê os 10 dias: ' || ((select count(*) from track_days) = 10);

-- ---------------------------------------------------------------- U1: avaliação
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);

select 'T03 usuária vê só 9 dias publicados (dia 10 agendado): ' || ((select count(*) from track_days) = 9);
select 'T04 sem dia liberado, não lê conteúdo: ' || ((select count(*) from day_contents) = 0);
select 'T05 hoje antes da avaliação pede avaliação: ' || ((get_today() ->> 'status') = 'needs_assessment');

do $$
declare v_attempt uuid; v_res jsonb;
begin
  v_attempt := start_assessment();
  insert into assessment_answers (attempt_id, question_id, value)
  select v_attempt, q.id, case q.stage when 'reconhecer' then 2 else 5 end from assessment_questions q;
  v_res := finish_assessment(v_attempt, 4);
  raise notice 'T06 recomenda a 1ª etapa abaixo do limiar (reconhecer): %', (v_res ->> 'recommended_stage') = 'reconhecer';
end $$;

do $$
begin
  perform start_track((select id from tracks where stage = 'romper'));
  raise exception 'should not reach';
exception when others then
  raise notice 'T07 bloqueia pular para trilha posterior: %', sqlerrm = 'track_locked';
end $$;

select 'T08 inicia trilha recomendada: ' || ((start_track((select id from tracks where stage = 'reconhecer')) ->> 'status') = 'available');
select 'T09 lê conteúdo do dia 1 e mais nada: ' || ((select count(*) from day_contents) = 1);
select 'T10 storage: vê só o áudio do dia 1: ' || ((select string_agg(name, ',') from storage.objects) = 'reconhecer/dia-1.mp3');

-- ---------------------------------------------------------------- U1: conclui o dia 1
do $$
declare v_day uuid := (get_today() ->> 'track_day_id')::uuid; r jsonb;
begin
  r := record_audio_progress(v_day, 100);
  raise notice 'T11 áudio a 55%% não conclui a etapa: %', (r ->> 'audio_completed') = 'false';
  r := record_audio_progress(v_day, 144);
  raise notice 'T12 áudio a 80%% conclui a etapa: %', (r ->> 'audio_completed') = 'true';
  -- Exatamente como o app grava (S1-13): upsert em (user_id, client_id), como usuária comum
  insert into journal_entries (user_id, client_id, kind, track_day_id, body)
  values (auth.uid(), '0000c113-0000-4000-8000-000000000001', 'reflection_answer', v_day, 'Rascunho')
  on conflict (user_id, client_id) do update set body = excluded.body;
  raise notice 'T12b responder a pergunta não marca a atividade (D-08): %',
    (get_today() ->> 'question_answered') = 'true' and (get_today() ->> 'activity_done') = 'false';
  -- Reenviar (rede instável) ou editar com o mesmo client_id atualiza a MESMA resposta
  insert into journal_entries (user_id, client_id, kind, track_day_id, body)
  values (auth.uid(), '0000c113-0000-4000-8000-000000000001', 'reflection_answer', v_day, 'Minha resposta')
  on conflict (user_id, client_id) do update set body = excluded.body;
  raise notice 'T58 upsert do app com o mesmo client_id edita a mesma resposta: %',
    (select count(*) = 1 and min(body) = 'Minha resposta' from journal_entries
      where kind = 'reflection_answer' and track_day_id = v_day)
    and (get_today() ->> 'question_answered') = 'true';
  r := mark_activity_done(v_day);
  raise notice 'T13 conclui e libera o dia 2 na hora, com aviso de ritmo: %',
    (r ->> 'day_completed') = 'true' and (r ->> 'day_number') = '2' and (r ->> 'status') = 'available' and (r ->> 'pace_hint') = 'true';
end $$;

select 'T14 stats total/streak/dias ativos = 1/1/1: ' || ((select total_days_completed || '/' || current_streak || '/' || active_days from user_stats) = '1/1/1');

-- ---------------------------------------------------------------- U1: conclui até o dia 7 no mesmo dia (sem teto)
do $$
declare v_day uuid; r jsonb; i int;
begin
  for i in 2..7 loop
    v_day := (get_today() ->> 'track_day_id')::uuid;
    perform record_audio_progress(v_day, 180);
    insert into journal_entries (kind, track_day_id, body) values ('reflection_answer', v_day, 'R' || i);
    r := mark_activity_done(v_day);
  end loop;
  raise notice 'T15 após 7 dias grátis, o dia 8 cai no paywall: %', (r ->> 'day_number') = '8' and (r ->> 'status') = 'paywall';
end $$;

select 'T16 entitlement 7 grátis e sem acesso pago: ' || ((get_entitlement() ->> 'free_days_granted') = '7' and (get_entitlement() ->> 'has_paid_access') = 'false');

do $$
begin
  perform mark_activity_done((get_today() ->> 'track_day_id')::uuid);
  raise exception 'should not reach';
exception when others then raise notice 'T17 paywall bloqueia RPC: %', sqlerrm = 'day_locked';
end $$;

-- ---------------------------------------------------------------- isolamento
do $$
begin
  insert into user_day_progress (user_id, track_day_id) values (auth.uid(), (select id from track_days limit 1));
  raise exception 'should not reach';
exception when others then raise notice 'T18 cliente não grava progresso direto (sem privilégio de INSERT): %', sqlerrm like 'permission denied%';
end $$;

do $$
begin
  update profiles set current_track_id = null where id = auth.uid();
  raise exception 'should not reach';
exception when others then raise notice 'T19 cliente não altera current_track_id: %', sqlerrm like 'permission denied%';
end $$;

do $$
begin
  insert into user_roles values (auth.uid(), 'admin');
  raise exception 'should not reach';
exception when others then raise notice 'T20 cliente não se promove a admin: %', sqlerrm like '%row-level security%';
end $$;

update profiles set display_name = 'Ana Clara' where id = auth.uid();
select 'T21 pode alterar o próprio nome: ' || ((select display_name from profiles) = 'Ana Clara');

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
select 'T22 U2 não vê diário da U1: ' || ((select count(*) from journal_entries) = 0);
select 'T23 U2 não vê progresso/perfil da U1: ' || ((select count(*) from user_day_progress) = 0 and (select count(*) from profiles) = 1);
select 'T24 U2 não lê conteúdo nem áudios: ' || ((select count(*) from day_contents) = 0 and (select count(*) from storage.objects) = 0);
with u as (update journal_entries set body = 'hack' returning 1)
select 'T25 U2 update no diário alheio afeta 0 linhas: ' || ((select count(*) from u) = 0);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select 'T26 admin NÃO lê diário: ' || ((select count(*) from journal_entries) = 0);
select 'T27 admin NÃO lê respostas da avaliação: ' || ((select count(*) from assessment_answers) = 0);
select 'T28 admin lê perfis: ' || ((select count(*) from profiles) = 3);

-- ---------------------------------------------------------------- assinatura (service_role, como o webhook)
reset role;
set role service_role;
insert into plans (code, name, interval, price_cents, is_active) values ('teste', 'Teste', 'monthly', 4990, true);
insert into subscriptions (user_id, plan_id, provider_subscription_id, status, billing_type, current_period_end)
values ('00000000-0000-0000-0000-000000000001', (select id from plans where code = 'teste'), 'sub_123', 'active', 'pix', now() + interval '30 days');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
select 'T29 com assinatura ativa, dia 8 liberado: ' || ((get_today() ->> 'status') = 'available');

do $$
declare v_day uuid; r jsonb; i int;
begin
  for i in 8..9 loop
    v_day := (get_today() ->> 'track_day_id')::uuid;
    perform record_audio_progress(v_day, 180);
    insert into journal_entries (kind, track_day_id, body) values ('reflection_answer', v_day, 'R' || i);
    r := mark_activity_done(v_day);
  end loop;
  raise notice 'T30 dia 10 agendado aguarda publicação: %', (r ->> 'status') = 'waiting_content';
end $$;

-- ---------------------------------------------------------------- inadimplência e cancelamento
reset role;
update subscriptions set status = 'past_due', current_period_end = now() - interval '2 days';
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
select 'T31 inadimplente há 2 dias mantém acesso (carência 3): ' || ((get_entitlement() ->> 'has_paid_access') = 'true');
reset role;
update subscriptions set current_period_end = now() - interval '4 days';
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
select 'T32 inadimplente há 4 dias perde acesso pago: ' || ((get_entitlement() ->> 'has_paid_access') = 'false');
select 'T33 sem acesso pago, dia 8 (pago) bloqueado, dia 1 (grátis) liberado: ' ||
  ((select count(*) from day_contents c join track_days d on d.id = c.track_day_id where d.day_number = 8) = 0
   and (select count(*) from day_contents c join track_days d on d.id = c.track_day_id where d.day_number = 1) = 1);
select 'T34 diário e evolução continuam acessíveis: ' ||
  ((select count(*) from journal_entries) = 9 and (select total_days_completed from v_evolution_summary) = 9);
reset role;
update subscriptions set status = 'canceled', canceled_at = now(), current_period_end = now() + interval '10 days';
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
select 'T35 cancelada mantém acesso até o fim do período: ' || ((get_entitlement() ->> 'has_paid_access') = 'true');

-- ---------------------------------------------------------------- política com calendário + convite + LGPD
reset role;
update app_settings set unlock_policy = 'completion_and_calendar';
update track_days set publish_at = null where day_number = 10;
insert into track_days (track_id, day_number, title, is_published)
select id, 11, 'Dia 11', true from tracks where stage = 'reconhecer';
insert into day_contents (track_day_id, reflection_question, activity_title, activity_instructions)
select id, 'P11', 'A11', 'I11' from track_days where day_number = 11;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
do $$
declare v_day uuid := (get_today() ->> 'track_day_id')::uuid; r jsonb;
begin
  perform record_audio_progress(v_day, 180);
  insert into journal_entries (kind, track_day_id, body) values ('reflection_answer', v_day, 'R10');
  r := mark_activity_done(v_day);
  raise notice 'T36 política com calendário segura o dia 11 até a virada: %', (r ->> 'day_number') = '11' and (r ->> 'status') = 'waiting_calendar';
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
insert into invite_codes (code, grant_days, max_uses) values ('ROMPER2026', 30, 1);
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
select 'T37a convite resgatado: ' || (redeem_invite('romper2026') ? 'grant_ends_at');
-- get_entitlement é STABLE: precisa de outro comando para enxergar a cortesia recém-criada.
select 'T37b convite libera acesso pago: ' || ((get_entitlement() ->> 'has_paid_access') = 'true');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
do $$
begin
  perform redeem_invite('ROMPER2026');
  raise exception 'should not reach';
exception when others then raise notice 'T38 convite esgotado é recusado: %', sqlerrm = 'invite_invalid';
end $$;

select 'T39 exclusão agendada em 7 dias: ' || (date_trunc('day', request_account_deletion()) = date_trunc('day', now() + interval '7 days'));

reset role;
delete from auth.users where id = '00000000-0000-0000-0000-000000000001';
select 'T40 exclusão em cascata (diário/progresso/perfil) e retenção fiscal anonimizada: ' ||
  ((select count(*) from journal_entries where user_id = '00000000-0000-0000-0000-000000000001') = 0
   and (select count(*) from user_day_progress where user_id = '00000000-0000-0000-0000-000000000001') = 0
   and (select count(*) from subscriptions where user_id is null) = 1
   and (select count(*) from account_deletion_requests) = 1);

-- =============================================================================
-- Webhook idempotente (billing_events) e ciclo de vida da conta
-- =============================================================================
reset role;
set role service_role;
insert into billing_customers (user_id, provider_customer_id) values ('00000000-0000-0000-0000-000000000002', 'cus_2');
insert into subscriptions (user_id, plan_id, provider_subscription_id, status)
values ('00000000-0000-0000-0000-000000000002', (select id from plans where code = 'teste'), 'sub_2', 'pending');

-- Ação e verificação em comandos separados: subconsultas do mesmo comando usam o snapshot anterior à ação.
select ingest_billing_event('evt_1', 'PAYMENT_CREATED',
  '{"id":"evt_1","event":"PAYMENT_CREATED","payment":{"id":"pay_1","customer":"cus_2","subscription":"sub_2","value":49.9,"billingType":"UNDEFINED","status":"PENDING","dueDate":"2026-12-01"}}') as r \gset
select 'T41 PAYMENT_CREATED registra cobrança pendente: ' || (:'r' = 'processed'
  and (select status from subscriptions where provider_subscription_id = 'sub_2') = 'pending'
  and (select value_cents from payments where provider_payment_id = 'pay_1') = 4990);

select ingest_billing_event('evt_2', 'PAYMENT_RECEIVED',
  '{"id":"evt_2","event":"PAYMENT_RECEIVED","payment":{"id":"pay_1","customer":"cus_2","subscription":"sub_2","value":49.9,"billingType":"PIX","status":"RECEIVED","dueDate":"2026-12-01","paymentDate":"2026-11-27"}}') as r \gset
select 'T42 PAYMENT_RECEIVED ativa até o próximo vencimento, via PIX: ' || (:'r' = 'processed' and (
  select status = 'active' and billing_type = 'pix'
     and current_period_end = (date '2026-12-01' + interval '1 month')::timestamp at time zone 'America/Sao_Paulo'
  from subscriptions where provider_subscription_id = 'sub_2'));

select ingest_billing_event('evt_2', 'PAYMENT_RECEIVED', '{"payment":{}}') as r \gset
select 'T43 reentrega do mesmo evento é ignorada: ' || (:'r' = 'duplicate'
  and (select count(*) from payments where provider_payment_id = 'pay_1') = 1);

select ingest_billing_event('evt_3', 'PAYMENT_OVERDUE',
  '{"id":"evt_3","event":"PAYMENT_OVERDUE","payment":{"id":"pay_1","customer":"cus_2","subscription":"sub_2","value":49.9,"billingType":"PIX","status":"OVERDUE","dueDate":"2026-12-01"}}') as r \gset
select 'T44 evento atrasado (OVERDUE) não rebaixa pagamento confirmado: ' || (:'r' = 'processed'
  and (select status from payments where provider_payment_id = 'pay_1') = 'received'
  and (select status from subscriptions where provider_subscription_id = 'sub_2') = 'active');

select ingest_billing_event('evt_4', 'PAYMENT_RECEIVED',
  '{"id":"evt_4","event":"PAYMENT_RECEIVED","payment":{"id":"pay_9","customer":"cus_a","subscription":"sub_a","value":49.9,"billingType":"CREDIT_CARD","status":"CONFIRMED","dueDate":"2026-12-05"}}') as r \gset
select 'T45a webhook antes do registro local falha (retry depois): ' || (:'r' = 'failed'
  and (select error like 'unknown_subscription%' from billing_events where provider_event_id = 'evt_4'));
insert into subscriptions (user_id, plan_id, provider_subscription_id, status)
values ('00000000-0000-0000-0000-00000000000a', (select id from plans where code = 'teste'), 'sub_a', 'pending');
reset role;
update billing_events set received_at = now() - interval '2 minutes' where provider_event_id = 'evt_4';
set role service_role;
select retry_billing_events() ->> 'processed' as r \gset
select 'T45b retry processa o evento pendente: ' || (:'r' = '1'
  and (select status from subscriptions where provider_subscription_id = 'sub_a') = 'active'
  and (select billing_type from subscriptions where provider_subscription_id = 'sub_a') = 'credit_card');

select ingest_billing_event('evt_5', 'SUBSCRIPTION_DELETED',
  '{"id":"evt_5","event":"SUBSCRIPTION_DELETED","subscription":{"id":"sub_2","customer":"cus_2"}}') as r \gset
select 'T46 SUBSCRIPTION_DELETED cancela e mantém o período pago: ' || (:'r' = 'processed'
  and (select status = 'canceled' and current_period_end is not null and cancel_at_period_end
       from subscriptions where provider_subscription_id = 'sub_2'));

select ingest_billing_event('evt_6', 'PAYMENT_REFUNDED',
  '{"id":"evt_6","event":"PAYMENT_REFUNDED","payment":{"id":"pay_1","customer":"cus_2","subscription":"sub_2","value":49.9,"billingType":"PIX","status":"REFUNDED","dueDate":"2026-12-01"}}') as r \gset
select 'T47 estorno remove o período pago e mantém cancelada: ' || (:'r' = 'processed'
  and (select status = 'canceled' and current_period_end is null from subscriptions where provider_subscription_id = 'sub_2'));

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
do $$
begin
  perform ingest_billing_event('evt_x', 'PAYMENT_RECEIVED', '{}');
  raise exception 'should not reach';
exception when others then raise notice 'T48 usuária não chama a RPC de webhook: %', sqlerrm like 'permission denied%';
end $$;
select 'T49a usuária vê a própria assinatura e não tem privilégio em billing_events: ' ||
  ((select count(*) from subscriptions) = 1 and not has_table_privilege('public.billing_events', 'select'));
select 'T49b pedido de exclusão registrado: ' || (request_account_deletion() > now());

reset role;
set role service_role;
do $$
begin
  perform prepare_account_deletion('00000000-0000-0000-0000-000000000002');
  raise exception 'should not reach';
exception when others then raise notice 'T50 exclusão antes da carência é recusada: %', sqlerrm = 'deletion_not_due';
end $$;
reset role;
update account_deletion_requests set scheduled_for = now() - interval '1 minute'
 where user_id = '00000000-0000-0000-0000-000000000002';
set role service_role;
select prepare_account_deletion('00000000-0000-0000-0000-000000000002') ->> 'provider_customer_id' as r \gset
select 'T51 preparo anonimiza os payloads do gateway: ' || (:'r' = 'cus_2'
  and (select count(*) from billing_events where payload -> 'payment' ->> 'customer' = 'cus_2'
         or payload -> 'subscription' ->> 'customer' = 'cus_2') = 0);
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-000000000002';   -- = auth.admin.deleteUser
set role service_role;
select complete_account_deletion('00000000-0000-0000-0000-000000000002');
select 'T52 exclusão concluída com retenção fiscal anonimizada: ' || (
  (select completed_at is not null from account_deletion_requests where user_id = '00000000-0000-0000-0000-000000000002')
  and (select user_id is null from subscriptions where provider_subscription_id = 'sub_2')
  and (select user_id is null from payments where provider_payment_id = 'pay_1')
  and (select user_id is null from billing_customers where provider_customer_id = 'cus_2'));

reset role;
update billing_events set received_at = now() - interval '100 days' where provider_event_id = 'evt_4';
set role service_role;
select 'T53 payloads antigos são expurgados (minimização): ' || (purge_billing_payloads() = 1);
reset role;

-- =============================================================================
-- Privilégios da API (Supabase atual não concede nada por padrão; ver 20261127020000)
-- =============================================================================
reset role;
select 'T54 concessões mínimas: anon só lê planos; usuária não grava progresso nem lê webhooks: ' || (
  not has_table_privilege('anon', 'public.journal_entries', 'select')
  and not has_table_privilege('anon', 'public.profiles', 'select')
  and has_table_privilege('anon', 'public.plans', 'select')
  and has_table_privilege('authenticated', 'public.journal_entries', 'insert')
  and not has_table_privilege('authenticated', 'public.user_day_progress', 'insert')
  and not has_table_privilege('authenticated', 'public.subscriptions', 'update')
  and not has_table_privilege('authenticated', 'public.billing_events', 'select')
  and not has_table_privilege('authenticated', 'public.notification_log', 'select')
  and has_table_privilege('service_role', 'public.billing_events', 'insert'));

select 'T55 toda tabela de public tem RLS e é acessível à service_role: ' || (
  select bool_and(c.relrowsecurity and has_table_privilege('service_role', c.oid, 'select'))
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r');

-- Consulta real como visitante (não só o privilégio): a política de plans não pode chamar
-- funções que o anon não executa.
reset role;
insert into plans (code, name, interval, price_cents, is_active) values ('vitrine', 'Vitrine', 'monthly', 3990, true);
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select 'T56 visitante lê só os planos ativos (página de preços): ' ||
  ((select count(*) from plans where code = 'vitrine') = 1 and (select count(*) from plans where not is_active) = 0);
reset role;

-- Cadastro (S1-11): o visitante precisa ler a versão vigente dos termos e da política,
-- e nada além disso de app_settings.
reset role;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select 'T57 visitante lê só as versões legais de app_settings: ' || (
  (select count(*) from app_settings where current_terms_version is not null) = 1
  and has_column_privilege('anon', 'public.app_settings', 'current_privacy_version', 'select')
  and not has_column_privilege('anon', 'public.app_settings', 'free_journey_days', 'select')
  and not has_table_privilege('anon', 'public.app_settings', 'update'));
reset role;
