-- =============================================================================
-- Romper por Dentro — concessões explícitas para os papéis da API
-- -----------------------------------------------------------------------------
-- No Supabase atual, tabelas criadas pelo postgres NÃO recebem SELECT/INSERT/
-- UPDATE/DELETE para anon, authenticated e service_role (só TRUNCATE/REFERENCES/
-- TRIGGER). Conferido no projeto real em 27/11/2026 (pg_default_acl).
--
-- Regra: o GRANT diz QUAIS operações um papel pode tentar; a RLS diz em QUAIS
-- LINHAS. Concedemos só as operações que alguma política permite; o resto fica
-- negado já no privilégio (defesa em profundidade).
-- Tabela nova = GRANT explícito aqui (ou na própria migration) + política de RLS.
-- =============================================================================

-- service_role (Edge Functions): acesso total às tabelas; ignora RLS por definição.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ---------------------------------------------------------------- authenticated

-- Configuração e papéis (escrita filtrada pela RLS: só admin)
grant select, update                 on public.app_settings              to authenticated;
grant select, insert, update, delete on public.user_roles                to authenticated;

-- Conteúdo (leitura do publicado; escrita só admin, via RLS)
grant select, insert, update, delete on public.tracks                    to authenticated;
grant select, insert, update, delete on public.track_days                to authenticated;
grant select, insert, update, delete on public.day_contents              to authenticated;
grant select, insert, update, delete on public.assessment_questions      to authenticated;
grant select, insert, update, delete on public.plans                     to authenticated;
grant select, insert, update, delete on public.invite_codes              to authenticated;

-- Perfil: leitura; atualização só de nome e fuso (concessão por coluna da migration inicial)
grant select                         on public.profiles                  to authenticated;

-- LGPD
grant select, insert                 on public.consents                  to authenticated;
grant select                         on public.account_deletion_requests to authenticated;

-- Avaliação (tentativa criada/fechada por RPC; respostas pela usuária)
grant select                         on public.assessment_attempts       to authenticated;
grant select, insert, update         on public.assessment_answers        to authenticated;

-- Jornada (progresso, matrícula e agregados mudam só por RPC/trigger)
grant select                         on public.track_enrollments         to authenticated;
grant select                         on public.user_day_progress         to authenticated;
grant select                         on public.user_active_dates         to authenticated;
grant select                         on public.user_stats                to authenticated;
grant select, insert, update, delete on public.journal_entries           to authenticated;
grant select, insert                 on public.confidence_checkins       to authenticated;

-- Assinatura (escrita só service_role)
grant select                         on public.billing_customers         to authenticated;
grant select                         on public.subscriptions             to authenticated;
grant select                         on public.payments                  to authenticated;
grant select, insert                 on public.access_grants             to authenticated;

-- Notificações
grant select, update                 on public.notification_preferences  to authenticated;
grant select, insert, update, delete on public.push_subscriptions        to authenticated;

-- Views do painel de evolução (security_invoker: a RLS das tabelas de base se aplica)
grant select                         on public.v_evolution_summary       to authenticated;
grant select                         on public.v_weekly_activity         to authenticated;

-- Colunas identity (consents, confidence_checkins): INSERT precisa de USAGE na sequence
grant usage on sequence public.consents_id_seq            to authenticated;
grant usage on sequence public.confidence_checkins_id_seq to authenticated;

-- ---------------------------------------------------------------- anon
-- Visitante sem login só vê os planos ativos (página de preços). Nada mais.
grant select on public.plans to anon;

-- billing_events e notification_log: nenhuma concessão para anon/authenticated (só service_role).
