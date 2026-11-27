-- Checagens do supabase/seed.sql (S1-06). Rodado por run_local.sh num banco onde o seed
-- já foi aplicado DUAS vezes. Cada linha "Sxx descrição: true" é um critério de aceite.
\set ON_ERROR_STOP 1
\set QUIET 1
\pset format unaligned
\pset tuples_only on

select 'S01 idempotente: 13 dias (10 Reconhecer + 3 Romper), sem duplicatas: ' || (
  (select count(*) from track_days) = 13
  and (select count(*) from track_days d join tracks t on t.id = d.track_id where t.stage = 'reconhecer') = 10
  and (select count(*) from track_days d join tracks t on t.id = d.track_id where t.stage = 'romper') = 3);

select 'S02 conteúdo completo: 13 dias com pergunta, atividade e áudio único de 20/30/40 s: ' || (
  (select count(*) from day_contents) = 13
  and (select count(distinct audio_path) from day_contents) = 13
  and (select bool_and(audio_duration_seconds in (20, 30, 40)) from day_contents)
  and (select bool_and(audio_path like 'seed/%.mp3') from day_contents));

select 'S03 dias 1-2 de Reconhecer gratuitos e dia 10 agendado no futuro: ' || (
  (select string_agg(day_number::text, ',' order by day_number) from track_days d join tracks t on t.id = d.track_id
    where t.stage = 'reconhecer' and d.access_tier = 'free') = '1,2'
  and (select publish_at > now() from track_days d join tracks t on t.id = d.track_id
    where t.stage = 'reconhecer' and d.day_number = 10));

select 'S04 avaliação: 12 perguntas ativas, 3 por etapa, ao menos 1 invertida: ' || (
  (select count(*) from assessment_questions where is_active) = 12
  and (select bool_and(n = 3) from (select count(*) as n from assessment_questions group by stage) x)
  and exists (select 1 from assessment_questions where reverse_scored));

select 'S05 convite DEV-2026 (30 dias) e regras de negócio intactas: ' || (
  exists (select 1 from invite_codes where code = 'DEV-2026' and grant_days = 30 and is_active)
  and (select free_journey_days from app_settings) = 7
  and (select count(*) from tracks where is_published) = 4
  and not exists (select 1 from plans where is_active));

-- Jornada real com os dados semeados
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000051', 'seed@teste.local', '{"display_name":"Ana"}');
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000051', false);

do $$
declare v_attempt uuid; v_res jsonb;
begin
  v_attempt := start_assessment();
  insert into assessment_answers (attempt_id, question_id, value)
  select v_attempt, q.id,
         case when q.stage = 'reconhecer' then (case when q.reverse_scored then 5 else 2 end) else 5 end
  from assessment_questions q;
  v_res := finish_assessment(v_attempt, 4);
  raise notice 'S06 avaliação semeada recomenda Reconhecer: %', (v_res ->> 'recommended_stage') = 'reconhecer';
end $$;

select 'S07 início da trilha libera o dia 1, gratuito, com conteúdo e áudio visíveis: ' || (
  (start_track((select id from tracks where stage = 'reconhecer')) ->> 'status') = 'available');
select 'S08 só o dia 1 é legível, com áudio no bucket: ' || (
  (select count(*) from day_contents) = 1
  and (select audio_path from day_contents) like 'seed/reconhecer-dia-01.mp3');
reset role;
