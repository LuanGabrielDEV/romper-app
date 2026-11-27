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
  insert into journal_entries (kind, track_day_id, body) values ('reflection_answer', v_day, 'Minha resposta');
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
exception when others then raise notice 'T18 cliente não grava progresso direto: %', sqlerrm like '%row-level security%';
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
