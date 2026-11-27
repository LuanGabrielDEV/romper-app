-- =============================================================================
-- Romper por Dentro — schema inicial (Supabase / PostgreSQL)
-- -----------------------------------------------------------------------------
-- Convenções
--   * public  : tabelas e RPCs expostas pela API (PostgREST) — sempre com RLS.
--   * private : funções internas (regras de negócio, helpers de RLS, triggers).
--               O schema NÃO deve ser exposto na API (Settings → API → Schemas).
--   * Toda escrita sensível (progresso, liberação, assinatura) passa por
--     funções SECURITY DEFINER; o cliente nunca grava progresso diretamente.
--   * Webhooks e rotinas agendadas usam a service_role (ignora RLS) a partir
--     das Edge Functions.
-- Regras de negócio: ver SPECS.md. Diagramas: ver ARCHITECTURE.md.
-- =============================================================================

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- =============================================================================
-- 1. Tipos
-- =============================================================================

-- A ordem dos valores é a ordem do Método ROMPER (usada na recomendação).
create type public.romper_stage as enum ('reconhecer', 'romper', 'mudar_relacao', 'partir_acao');
create type public.app_role as enum ('user', 'admin');
create type public.access_tier as enum ('free', 'paid');
create type public.unlock_policy as enum ('completion', 'completion_and_calendar');
create type public.journal_kind as enum ('free', 'reflection_answer', 'victory', 'action');
create type public.enrollment_source as enum ('assessment', 'manual', 'progression');
create type public.subscription_status as enum ('pending', 'active', 'past_due', 'canceled', 'expired');
create type public.billing_type as enum ('undefined', 'pix', 'credit_card');
create type public.payment_status as enum ('pending', 'confirmed', 'received', 'overdue', 'refunded', 'canceled');
create type public.plan_interval as enum ('monthly', 'yearly');
create type public.consent_kind as enum ('terms', 'privacy', 'push_notifications', 'email_marketing');
create type public.access_grant_source as enum ('invite', 'admin');
create type public.notification_kind as enum ('daily_reminder', 'reengagement', 'payment_reminder');
create type public.notification_channel as enum ('push', 'email');

-- =============================================================================
-- 2. Configuração global (linha única, editável pelo admin sem código)
-- =============================================================================

create table public.app_settings (
  id                          boolean primary key default true check (id),
  free_journey_days           smallint not null default 7   check (free_journey_days between 0 and 365),
  unlock_policy               public.unlock_policy not null default 'completion',
  max_days_per_local_day      smallint                      check (max_days_per_local_day is null or max_days_per_local_day >= 1),
  day_rollover_hour           smallint not null default 4   check (day_rollover_hour between 0 and 23),
  audio_completion_ratio      numeric(3,2) not null default 0.80 check (audio_completion_ratio between 0.10 and 1.00),
  assessment_threshold        numeric(3,2) not null default 0.60 check (assessment_threshold between 0.10 and 1.00),
  past_due_grace_days         smallint not null default 3   check (past_due_grace_days between 0 and 30),
  account_deletion_grace_days smallint not null default 7   check (account_deletion_grace_days between 0 and 30),
  default_planned_days        smallint not null default 21  check (default_planned_days between 1 and 366),
  current_terms_version       text not null default 'pendente',
  current_privacy_version     text not null default 'pendente',
  updated_at                  timestamptz not null default now()
);

comment on table public.app_settings is 'Linha única com as regras de negócio parametrizáveis (ver SPECS.md §3).';
comment on column public.app_settings.unlock_policy is
  'completion: o próximo dia libera ao concluir o atual (permite fazer mais de um por dia). '
  'completion_and_calendar: libera ao concluir, mas só a partir da próxima virada de dia local.';
comment on column public.app_settings.max_days_per_local_day is
  'Teto opcional de dias concluídos por dia local. NULL = sem teto (padrão confirmado).';

-- =============================================================================
-- 3. Identidade, papéis e LGPD
-- =============================================================================

create table public.user_roles (
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       public.app_role not null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.tracks (
  id           uuid primary key default gen_random_uuid(),
  stage        public.romper_stage not null unique,
  position     smallint not null unique check (position between 1 and 4),
  title        text not null check (char_length(title) between 1 and 80),
  subtitle     text check (char_length(subtitle) <= 160),
  description  text check (char_length(description) <= 4000),
  cover_path   text,
  planned_days smallint not null default 21 check (planned_days between 1 and 366),
  is_published boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on column public.tracks.planned_days is
  'Total de dias previstos. A trilha só conta como concluída ao terminar o dia planned_days, '
  'mesmo que o conteúdo ainda esteja sendo cadastrado.';

create table public.profiles (
  id                      uuid primary key references auth.users (id) on delete cascade,
  display_name            text check (char_length(display_name) <= 80),
  timezone                text not null default 'America/Sao_Paulo',
  recommended_stage       public.romper_stage,
  current_track_id        uuid references public.tracks (id) on delete set null,
  onboarding_completed_at timestamptz,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

-- Registro append-only de consentimentos (prova de consentimento LGPD).
create table public.consents (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind       public.consent_kind not null,
  version    text not null check (char_length(version) between 1 and 40),
  granted    boolean not null,
  created_at timestamptz not null default now()
);
create index consents_user_kind_idx on public.consents (user_id, kind, created_at desc);

-- Sem FK para auth.users: o registro sobrevive à exclusão como prova de atendimento.
create table public.account_deletion_requests (
  user_id       uuid primary key,
  requested_at  timestamptz not null default now(),
  scheduled_for timestamptz not null,
  canceled_at   timestamptz,
  completed_at  timestamptz
);
create index account_deletion_due_idx on public.account_deletion_requests (scheduled_for)
  where canceled_at is null and completed_at is null;

-- =============================================================================
-- 4. Conteúdo (escrita exclusiva do admin)
-- =============================================================================

-- Metadados visíveis no mapa da trilha (título, ordem, gratuito/pago).
create table public.track_days (
  id           uuid primary key default gen_random_uuid(),
  track_id     uuid not null references public.tracks (id) on delete restrict,
  day_number   smallint not null check (day_number >= 1),
  title        text not null check (char_length(title) between 1 and 120),
  summary      text check (char_length(summary) <= 500),
  access_tier  public.access_tier not null default 'paid',
  is_published boolean not null default false,
  publish_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (track_id, day_number)
);
create index track_days_publish_idx on public.track_days (publish_at) where is_published;

comment on column public.track_days.access_tier is
  'free = gratuito para todas, sempre. paid = exige assinatura, exceto nos dias grátis da usuária.';
comment on column public.track_days.publish_at is
  'Agendamento de liberação: trava global somada à regra individual de progresso.';

-- Conteúdo protegido do dia (só quem tem acesso ao dia lê).
create table public.day_contents (
  track_day_id           uuid primary key references public.track_days (id) on delete cascade,
  audio_path             text unique,               -- objeto no bucket privado 'audios'
  audio_duration_seconds integer check (audio_duration_seconds between 10 and 1800),
  reflection_question    text not null check (char_length(reflection_question) between 1 and 1000),
  activity_title         text not null check (char_length(activity_title) between 1 and 160),
  activity_instructions  text not null check (char_length(activity_instructions) between 1 and 6000),
  activity_minutes       smallint not null default 10 check (activity_minutes between 1 and 60),
  updated_at             timestamptz not null default now(),
  constraint audio_needs_duration check (audio_path is null or audio_duration_seconds is not null)
);

-- =============================================================================
-- 5. Avaliação inicial (perguntas cadastradas pela administradora)
-- =============================================================================

create table public.assessment_questions (
  id             uuid primary key default gen_random_uuid(),
  stage          public.romper_stage not null,
  prompt         text not null check (char_length(prompt) between 1 and 500),
  position       smallint not null check (position >= 1),
  weight         numeric(4,2) not null default 1 check (weight > 0),
  reverse_scored boolean not null default false,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index assessment_questions_active_idx on public.assessment_questions (position) where is_active;

comment on column public.assessment_questions.reverse_scored is
  'false: 5 = etapa bem desenvolvida. true: 5 = etapa pouco desenvolvida (nota invertida).';

create table public.assessment_attempts (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users (id) on delete cascade,
  started_at          timestamptz not null default now(),
  completed_at        timestamptz,
  confidence_baseline smallint check (confidence_baseline between 0 and 10),
  stage_scores        jsonb,
  recommended_stage   public.romper_stage
);
create index assessment_attempts_user_idx on public.assessment_attempts (user_id, started_at desc);
create unique index assessment_attempts_one_open_idx on public.assessment_attempts (user_id) where completed_at is null;

create table public.assessment_answers (
  attempt_id  uuid not null references public.assessment_attempts (id) on delete cascade,
  question_id uuid not null references public.assessment_questions (id) on delete restrict,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  value       smallint not null check (value between 1 and 5),
  answered_at timestamptz not null default now(),
  primary key (attempt_id, question_id)
);
create index assessment_answers_user_idx on public.assessment_answers (user_id);
create index assessment_answers_question_idx on public.assessment_answers (question_id);

-- =============================================================================
-- 6. Jornada: matrícula, progresso, diário e evolução
-- =============================================================================

create table public.track_enrollments (
  user_id      uuid not null references auth.users (id) on delete cascade,
  track_id     uuid not null references public.tracks (id) on delete restrict,
  source       public.enrollment_source not null,
  started_at   timestamptz not null default now(),
  completed_at timestamptz,
  primary key (user_id, track_id)
);
create index track_enrollments_track_idx on public.track_enrollments (track_id);

-- Uma linha por dia liberado para a usuária. Só funções SECURITY DEFINER escrevem aqui.
create table public.user_day_progress (
  user_id                    uuid not null references auth.users (id) on delete cascade,
  track_day_id               uuid not null references public.track_days (id) on delete restrict,
  unlocked_at                timestamptz not null default now(),
  available_from             timestamptz not null default now(),
  granted_free               boolean not null default false,
  audio_max_position_seconds integer not null default 0 check (audio_max_position_seconds >= 0),
  audio_completed_at         timestamptz,
  question_answered_at       timestamptz,
  activity_done_at           timestamptz,
  completed_at               timestamptz,
  local_completed_date       date,
  primary key (user_id, track_day_id),
  constraint completion_requires_all_steps check (
    completed_at is null
    or (audio_completed_at is not null and question_answered_at is not null and activity_done_at is not null)
  ),
  constraint completion_has_local_date check ((completed_at is null) = (local_completed_date is null))
);
create index user_day_progress_day_idx on public.user_day_progress (track_day_id);
create index user_day_progress_open_idx on public.user_day_progress (user_id) where completed_at is null;
create index user_day_progress_local_date_idx on public.user_day_progress (user_id, local_completed_date);

comment on column public.user_day_progress.granted_free is
  'Congelado no momento da liberação: true se o dia entrou nos N primeiros dias grátis da jornada.';

-- Diário privado. Também guarda as respostas da pergunta do dia, vitórias e ações.
create table public.journal_entries (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id    uuid not null default gen_random_uuid(),   -- idempotência da fila offline
  kind         public.journal_kind not null default 'free',
  track_day_id uuid references public.track_days (id) on delete restrict,
  title        text check (char_length(title) <= 140),
  body         text not null check (char_length(body) between 1 and 20000),
  created_at   timestamptz not null default now() check (created_at <= now() + interval '5 minutes'),
  updated_at   timestamptz not null default now(),
  unique (user_id, client_id),
  constraint reflection_answer_needs_day check (kind <> 'reflection_answer' or track_day_id is not null)
);
create index journal_entries_user_created_idx on public.journal_entries (user_id, created_at desc);
create index journal_entries_user_kind_idx on public.journal_entries (user_id, kind);
create index journal_entries_day_idx on public.journal_entries (track_day_id) where track_day_id is not null;
create unique index journal_entries_one_answer_per_day_idx
  on public.journal_entries (user_id, track_day_id) where kind = 'reflection_answer';

create table public.confidence_checkins (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  score      smallint not null check (score between 0 and 10),
  source     text not null default 'checkin' check (source in ('assessment', 'checkin')),
  created_at timestamptz not null default now()
);
create index confidence_checkins_user_idx on public.confidence_checkins (user_id, created_at desc);

-- Dias locais com ao menos um dia de jornada concluído (base da consistência).
create table public.user_active_dates (
  user_id        uuid not null references auth.users (id) on delete cascade,
  active_date    date not null,
  days_completed smallint not null default 1 check (days_completed >= 1),
  primary key (user_id, active_date)
);

-- Agregados mantidos por trigger (leitura barata no painel de evolução).
create table public.user_stats (
  user_id              uuid primary key references auth.users (id) on delete cascade,
  total_days_completed integer not null default 0,
  active_days          integer not null default 0,
  current_streak       integer not null default 0,
  longest_streak       integer not null default 0,
  last_active_date     date,
  updated_at           timestamptz not null default now()
);

-- =============================================================================
-- 7. Assinatura e pagamentos (escrita só pela service_role via Edge Functions)
-- =============================================================================

create table public.plans (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique check (code ~ '^[a-z0-9_]{2,40}$'),
  name        text not null check (char_length(name) between 1 and 80),
  interval    public.plan_interval not null,
  price_cents integer check (price_cents > 0),   -- NULL enquanto o preço não for definido
  is_active   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint active_plan_needs_price check (not is_active or price_cents is not null)
);

create table public.billing_customers (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid unique references auth.users (id) on delete set null,
  provider             text not null default 'asaas',
  provider_customer_id text not null,
  created_at           timestamptz not null default now(),
  unique (provider, provider_customer_id)
);

create table public.subscriptions (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid references auth.users (id) on delete set null,
  plan_id                  uuid not null references public.plans (id) on delete restrict,
  provider                 text not null default 'asaas',
  provider_subscription_id text,
  status                   public.subscription_status not null default 'pending',
  billing_type             public.billing_type not null default 'undefined',
  current_period_end       timestamptz,
  cancel_at_period_end     boolean not null default false,
  canceled_at              timestamptz,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  unique (provider, provider_subscription_id)
);
create index subscriptions_user_idx on public.subscriptions (user_id);
create index subscriptions_plan_idx on public.subscriptions (plan_id);
create unique index subscriptions_one_live_per_user_idx
  on public.subscriptions (user_id) where status in ('pending', 'active', 'past_due');

create table public.payments (
  id                  uuid primary key default gen_random_uuid(),
  subscription_id     uuid references public.subscriptions (id) on delete set null,
  user_id             uuid references auth.users (id) on delete set null,
  provider            text not null default 'asaas',
  provider_payment_id text not null,
  status              public.payment_status not null default 'pending',
  billing_type        public.billing_type not null default 'undefined',
  value_cents         integer not null check (value_cents >= 0),
  due_date            date not null,
  paid_at             timestamptz,
  invoice_url         text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (provider, provider_payment_id)
);
create index payments_user_idx on public.payments (user_id);
create index payments_subscription_idx on public.payments (subscription_id);
create index payments_open_due_idx on public.payments (due_date) where status in ('pending', 'overdue');

-- Caixa de entrada de webhooks: idempotência por id do evento do gateway.
create table public.billing_events (
  id                bigint generated always as identity primary key,
  provider          text not null default 'asaas',
  provider_event_id text not null,
  event_type        text not null,
  payload           jsonb not null,
  received_at       timestamptz not null default now(),
  processed_at      timestamptz,
  error             text,
  unique (provider, provider_event_id)
);
create index billing_events_unprocessed_idx on public.billing_events (received_at) where processed_at is null;

-- Convites do evento ROMPER e cortesias concedidas pelo admin.
create table public.invite_codes (
  code        text primary key check (code ~ '^[A-Z0-9-]{4,32}$'),
  description text check (char_length(description) <= 200),
  grant_days  smallint not null check (grant_days between 1 and 366),
  max_uses    integer check (max_uses is null or max_uses > 0),
  uses_count  integer not null default 0 check (uses_count >= 0),
  expires_at  timestamptz,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  constraint uses_within_limit check (max_uses is null or uses_count <= max_uses)
);

create table public.access_grants (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  source      public.access_grant_source not null,
  invite_code text references public.invite_codes (code) on delete set null,
  starts_at   timestamptz not null default now(),
  ends_at     timestamptz not null,
  created_at  timestamptz not null default now(),
  constraint grant_period_valid check (ends_at > starts_at)
);
create index access_grants_user_idx on public.access_grants (user_id, ends_at desc);
create index access_grants_invite_idx on public.access_grants (invite_code);
create unique index access_grants_one_invite_per_user_idx on public.access_grants (user_id) where source = 'invite';

-- =============================================================================
-- 8. Notificações (estrutura pronta; regras de envio definidas depois)
-- =============================================================================

create table public.notification_preferences (
  user_id                   uuid primary key references auth.users (id) on delete cascade,
  daily_reminder_enabled    boolean not null default false,   -- opt-in
  reminder_local_time       time not null default '08:00',
  reengagement_enabled      boolean not null default true,
  payment_reminders_enabled boolean not null default true,
  updated_at                timestamptz not null default now()
);
create index notification_prefs_daily_idx on public.notification_preferences (reminder_local_time)
  where daily_reminder_enabled;

create table public.push_subscriptions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint      text not null check (endpoint ~ '^https://'),
  p256dh        text not null,
  auth_key      text not null,
  user_agent    text check (char_length(user_agent) <= 400),
  created_at    timestamptz not null default now(),
  last_used_at  timestamptz,
  failure_count smallint not null default 0,
  unique (user_id, endpoint)
);

-- Garante no máximo 1 envio por tipo por dia local (idempotência das rotinas agendadas).
create table public.notification_log (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       public.notification_kind not null,
  channel    public.notification_channel not null,
  local_date date not null,
  sent_at    timestamptz not null default now(),
  unique (user_id, kind, local_date)
);

-- =============================================================================
-- 9. Funções internas (schema private)
-- =============================================================================

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.settings()
returns public.app_settings
language sql
stable
security definer
set search_path = ''
as $$
  select s.* from public.app_settings s where s.id;
$$;

create or replace function private.has_role(p_user_id uuid, p_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles r where r.user_id = p_user_id and r.role = p_role
  );
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_role((select auth.uid()), 'admin');
$$;

create or replace function private.user_timezone(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.timezone from public.profiles p where p.id = p_user_id), 'America/Sao_Paulo');
$$;

-- Data local da usuária, considerando a virada do dia (ex.: 04h conta como o dia anterior).
create or replace function private.local_date(p_user_id uuid, p_at timestamptz default now())
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select ((p_at at time zone private.user_timezone(p_user_id))
          - make_interval(hours => (private.settings()).day_rollover_hour))::date;
$$;

-- Próxima virada de dia local (instante absoluto).
create or replace function private.next_rollover(p_user_id uuid, p_at timestamptz default now())
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select ((private.local_date(p_user_id, p_at) + 1)::timestamp
          + make_interval(hours => (private.settings()).day_rollover_hour))
         at time zone private.user_timezone(p_user_id);
$$;

-- Assinatura ativa, inadimplente dentro da carência, cancelada até o fim do período pago
-- ou cortesia/convite vigente.
create or replace function private.has_paid_access(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
           select 1
           from public.subscriptions s
           where s.user_id = p_user_id
             and s.current_period_end is not null
             and (
               (s.status in ('active', 'past_due')
                 and s.current_period_end + make_interval(days => (private.settings()).past_due_grace_days) > now())
               or (s.status = 'canceled' and s.current_period_end > now())
             )
         )
      or exists (
           select 1
           from public.access_grants g
           where g.user_id = p_user_id and now() >= g.starts_at and now() < g.ends_at
         );
$$;

create or replace function private.day_is_live(p_track_day_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.track_days d
    join public.tracks t on t.id = d.track_id
    where d.id = p_track_day_id
      and t.is_published
      and d.is_published
      and (d.publish_at is null or d.publish_at <= now())
  );
$$;

-- Regra central de acesso a um dia (usada em RLS de conteúdo e do Storage).
create or replace function private.can_access_day(p_user_id uuid, p_track_day_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_role(p_user_id, 'admin')
      or exists (
           select 1
           from public.user_day_progress p
           join public.track_days d on d.id = p.track_day_id
           where p.user_id = p_user_id
             and p.track_day_id = p_track_day_id
             and p.available_from <= now()
             and private.day_is_live(d.id)
             and (p.granted_free or d.access_tier = 'free' or private.has_paid_access(p_user_id))
         );
$$;

create or replace function private.can_access_audio(p_object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.day_contents c
    where c.audio_path = p_object_name
      and private.can_access_day((select auth.uid()), c.track_day_id)
  );
$$;

-- Libera um dia para a usuária. O direito ao "dia grátis" é decidido e congelado aqui.
create or replace function private.grant_day(p_user_id uuid, p_track_day_id uuid, p_available_from timestamptz)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_used integer;
begin
  -- Serializa liberações da mesma usuária (contagem de dias grátis sem corrida).
  perform 1 from public.profiles where id = p_user_id for update;

  select count(*) into v_used from public.user_day_progress where user_id = p_user_id;

  insert into public.user_day_progress (user_id, track_day_id, available_from, granted_free)
  values (p_user_id, p_track_day_id, p_available_from, v_used < (private.settings()).free_journey_days)
  on conflict (user_id, track_day_id) do nothing;
end;
$$;

-- Quando o próximo dia fica disponível, segundo a política vigente.
create or replace function private.next_available_from(p_user_id uuid)
returns timestamptz
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  cfg public.app_settings := private.settings();
  v_done_today integer;
begin
  if cfg.unlock_policy = 'completion_and_calendar' then
    return private.next_rollover(p_user_id);
  end if;

  if cfg.max_days_per_local_day is not null then
    select count(*) into v_done_today
    from public.user_day_progress
    where user_id = p_user_id and local_completed_date = private.local_date(p_user_id);

    if v_done_today >= cfg.max_days_per_local_day then
      return private.next_rollover(p_user_id);
    end if;
  end if;

  return now();
end;
$$;

-- Avança a jornada após concluir um dia: próximo dia da trilha ou primeiro dia da próxima trilha.
create or replace function private.unlock_next_day(p_user_id uuid, p_completed_day_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day        public.track_days;
  v_track      public.tracks;
  v_next_track public.tracks;
  v_next_day   uuid;
begin
  select * into v_day from public.track_days where id = p_completed_day_id;
  select * into v_track from public.tracks where id = v_day.track_id;

  select d.id into v_next_day
  from public.track_days d
  where d.track_id = v_day.track_id and d.day_number > v_day.day_number
  order by d.day_number
  limit 1;

  if v_next_day is null then
    -- Sem próximo dia cadastrado: só conclui a trilha se chegou ao total planejado.
    if v_day.day_number < v_track.planned_days then
      return null;   -- aguardando conteúdo; ensure_frontier tenta de novo depois
    end if;

    update public.track_enrollments
       set completed_at = coalesce(completed_at, now())
     where user_id = p_user_id and track_id = v_track.id;

    select * into v_next_track from public.tracks where position = v_track.position + 1;
    if not found then
      return null;   -- jornada completa
    end if;

    insert into public.track_enrollments (user_id, track_id, source)
    values (p_user_id, v_next_track.id, 'progression')
    on conflict (user_id, track_id) do nothing;

    update public.profiles
       set current_track_id = v_next_track.id
     where id = p_user_id and current_track_id = v_track.id;

    select d.id into v_next_day
    from public.track_days d
    where d.track_id = v_next_track.id
    order by d.day_number
    limit 1;

    if v_next_day is null then
      return null;
    end if;
  end if;

  perform private.grant_day(p_user_id, v_next_day, private.next_available_from(p_user_id));
  return v_next_day;
end;
$$;

-- Garante que a usuária tenha um "dia aberto" na trilha atual (idempotente).
create or replace function private.ensure_frontier(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_track_id   uuid;
  v_first_day  uuid;
  v_last_done  uuid;
begin
  select current_track_id into v_track_id from public.profiles where id = p_user_id;
  if v_track_id is null then
    return;
  end if;

  if exists (
    select 1
    from public.user_day_progress p
    join public.track_days d on d.id = p.track_day_id
    where p.user_id = p_user_id and d.track_id = v_track_id and p.completed_at is null
  ) then
    return;
  end if;

  select p.track_day_id into v_last_done
  from public.user_day_progress p
  join public.track_days d on d.id = p.track_day_id
  where p.user_id = p_user_id and d.track_id = v_track_id
  order by d.day_number desc
  limit 1;

  if v_last_done is null then
    select d.id into v_first_day
    from public.track_days d
    where d.track_id = v_track_id
    order by d.day_number
    limit 1;

    if v_first_day is not null then
      perform private.grant_day(p_user_id, v_first_day, now());
    end if;
  else
    perform private.unlock_next_day(p_user_id, v_last_done);
  end if;
end;
$$;

-- Conclui o dia se as 3 etapas foram cumpridas (áudio ≥ X%, pergunta respondida, atividade feita).
create or replace function private.try_complete_day(p_user_id uuid, p_track_day_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Dia sem áudio cadastrado: a etapa do áudio é considerada cumprida.
  update public.user_day_progress p
     set audio_completed_at = now()
   where p.user_id = p_user_id
     and p.track_day_id = p_track_day_id
     and p.audio_completed_at is null
     and not exists (
       select 1 from public.day_contents c where c.track_day_id = p_track_day_id and c.audio_path is not null
     );

  update public.user_day_progress
     set completed_at = now(),
         local_completed_date = private.local_date(p_user_id)
   where user_id = p_user_id
     and track_day_id = p_track_day_id
     and completed_at is null
     and audio_completed_at is not null
     and question_answered_at is not null
     and activity_done_at is not null;

  return found;
end;
$$;

-- Atualiza consistência (streak), dias ativos e total concluído.
create or replace function private.register_activity(p_user_id uuid, p_date date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_new_date boolean;
  v_stats    public.user_stats;
  v_streak   integer;
begin
  insert into public.user_active_dates as a (user_id, active_date)
  values (p_user_id, p_date)
  on conflict (user_id, active_date) do update set days_completed = a.days_completed + 1
  returning (xmax = 0) into v_new_date;

  insert into public.user_stats (user_id) values (p_user_id) on conflict (user_id) do nothing;
  select * into v_stats from public.user_stats where user_id = p_user_id for update;

  v_streak := case
    when not v_new_date then v_stats.current_streak
    when v_stats.last_active_date = p_date - 1 then v_stats.current_streak + 1
    else 1
  end;

  update public.user_stats
     set total_days_completed = total_days_completed + 1,
         active_days          = active_days + case when v_new_date then 1 else 0 end,
         current_streak       = v_streak,
         longest_streak       = greatest(longest_streak, v_streak),
         last_active_date     = greatest(coalesce(last_active_date, p_date), p_date),
         updated_at           = now()
   where user_id = p_user_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Funções de trigger
-- -----------------------------------------------------------------------------

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(left(coalesce(v_meta ->> 'display_name', v_meta ->> 'full_name', ''), 80), ''));

  insert into public.user_roles (user_id, role) values (new.id, 'user');
  insert into public.user_stats (user_id) values (new.id);
  insert into public.notification_preferences (user_id) values (new.id);

  -- Consentimento enviado no formulário de cadastro (e-mail/senha).
  -- Login social registra o consentimento depois, pela tela de aceite.
  if v_meta ? 'terms_version' then
    insert into public.consents (user_id, kind, version, granted)
    values (new.id, 'terms', left(v_meta ->> 'terms_version', 40), true);
  end if;
  if v_meta ? 'privacy_version' then
    insert into public.consents (user_id, kind, version, granted)
    values (new.id, 'privacy', left(v_meta ->> 'privacy_version', 40), true);
  end if;

  return new;
end;
$$;

create or replace function private.validate_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'invalid_timezone: %', new.timezone using errcode = '22023';
  end if;
  return new;
end;
$$;

create or replace function private.on_day_completed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.register_activity(new.user_id, new.local_completed_date);
  perform private.unlock_next_day(new.user_id, new.track_day_id);
  return null;
end;
$$;

-- Resposta da pergunta do dia gravada no diário (funciona também via fila offline).
create or replace function private.on_reflection_answer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_answered_at timestamptz;
begin
  if new.kind <> 'reflection_answer' then
    return null;
  end if;

  select question_answered_at into v_answered_at
  from public.user_day_progress
  where user_id = new.user_id and track_day_id = new.track_day_id;

  if not found then
    raise exception 'day_not_unlocked' using errcode = '42501';
  end if;

  if v_answered_at is null then
    if not private.can_access_day(new.user_id, new.track_day_id) then
      raise exception 'day_locked' using errcode = '42501';
    end if;

    update public.user_day_progress
       set question_answered_at = now()
     where user_id = new.user_id and track_day_id = new.track_day_id;

    perform private.try_complete_day(new.user_id, new.track_day_id);
  end if;

  return null;
end;
$$;

-- Impede trocar o dono ou o tipo de uma entrada já criada.
create or replace function private.guard_journal_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.user_id <> old.user_id
     or new.kind <> old.kind
     or new.track_day_id is distinct from old.track_day_id
     or new.client_id <> old.client_id then
    raise exception 'immutable_journal_fields' using errcode = '42501';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

-- =============================================================================
-- 10. Triggers
-- =============================================================================

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create trigger profiles_validate
  before insert or update of timezone on public.profiles
  for each row execute function private.validate_profile();

create trigger user_day_progress_completed
  after update of completed_at on public.user_day_progress
  for each row
  when (old.completed_at is null and new.completed_at is not null)
  execute function private.on_day_completed();

create trigger journal_reflection_answer
  after insert or update of body on public.journal_entries
  for each row
  when (new.kind = 'reflection_answer')
  execute function private.on_reflection_answer();

create trigger journal_guard_update
  before update on public.journal_entries
  for each row execute function private.guard_journal_update();

do $$
declare
  t text;
begin
  foreach t in array array[
    'app_settings', 'tracks', 'profiles', 'track_days', 'day_contents', 'assessment_questions',
    'plans', 'subscriptions', 'payments', 'notification_preferences'
  ] loop
    execute format(
      'create trigger %1$s_set_updated_at before update on public.%1$I
         for each row execute function private.set_updated_at()', t);
  end loop;
end;
$$;

-- =============================================================================
-- 11. RPCs públicas (chamadas pelo app via supabase.rpc)
-- =============================================================================

create or replace function public.get_entitlement()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_sub public.subscriptions;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into v_sub
  from public.subscriptions
  where user_id = v_uid
  order by created_at desc
  limit 1;

  return jsonb_build_object(
    'has_paid_access',      private.has_paid_access(v_uid),
    'free_days_total',      (private.settings()).free_journey_days,
    'free_days_granted',    (select count(*) from public.user_day_progress where user_id = v_uid and granted_free),
    'subscription_status',  v_sub.status,
    'current_period_end',   v_sub.current_period_end,
    'cancel_at_period_end', coalesce(v_sub.cancel_at_period_end, false),
    'grant_ends_at',        (select max(ends_at) from public.access_grants where user_id = v_uid and ends_at > now())
  );
end;
$$;

-- Tela "Hoje": devolve o dia atual e o motivo, caso esteja bloqueado.
-- status: needs_assessment | available | waiting_calendar | waiting_content | paywall | journey_completed
create or replace function public.get_today()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid        uuid := auth.uid();
  v_track_id   uuid;
  v_row        record;
  v_status     text;
  v_done_today integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  perform private.ensure_frontier(v_uid);

  select current_track_id into v_track_id from public.profiles where id = v_uid;
  if v_track_id is null then
    return jsonb_build_object('status', 'needs_assessment');
  end if;

  select count(*) into v_done_today
  from public.user_day_progress
  where user_id = v_uid and local_completed_date = private.local_date(v_uid);

  select p.*, d.track_id, d.day_number, d.title, d.access_tier, d.publish_at
    into v_row
  from public.user_day_progress p
  join public.track_days d on d.id = p.track_day_id
  where p.user_id = v_uid and d.track_id = v_track_id and p.completed_at is null
  order by d.day_number
  limit 1;

  if not found then
    v_status := case
      when not exists (select 1 from public.tracks t where t.position > (
               select position from public.tracks where id = v_track_id))
       and exists (select 1 from public.track_enrollments e
                   where e.user_id = v_uid and e.track_id = v_track_id and e.completed_at is not null)
        then 'journey_completed'
      else 'waiting_content'
    end;
    return jsonb_build_object('status', v_status, 'track_id', v_track_id, 'completed_today', v_done_today);
  end if;

  v_status := case
    when v_row.available_from > now()                     then 'waiting_calendar'
    when not private.day_is_live(v_row.track_day_id)      then 'waiting_content'
    when not private.can_access_day(v_uid, v_row.track_day_id) then 'paywall'
    else 'available'
  end;

  return jsonb_build_object(
    'status',            v_status,
    'track_id',          v_row.track_id,
    'track_day_id',      v_row.track_day_id,
    'day_number',        v_row.day_number,
    'title',             v_row.title,
    'available_from',    v_row.available_from,
    'publish_at',        v_row.publish_at,
    'granted_free',      v_row.granted_free,
    'audio_completed',   v_row.audio_completed_at is not null,
    'question_answered', v_row.question_answered_at is not null,
    'activity_done',     v_row.activity_done_at is not null,
    'completed_today',   v_done_today,
    -- Ritmo recomendado: um dia por vez. O app mostra um aviso acolhedor, sem bloquear.
    'pace_hint',         v_done_today >= 1
  );
end;
$$;

create or replace function public.record_audio_progress(p_track_day_id uuid, p_position_seconds integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_duration integer;
  v_ratio    numeric := (private.settings()).audio_completion_ratio;
  v_done     boolean;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_position_seconds is null or p_position_seconds < 0 then
    raise exception 'invalid_position' using errcode = '22023';
  end if;
  if not private.can_access_day(v_uid, p_track_day_id) then
    raise exception 'day_locked' using errcode = '42501';
  end if;

  select audio_duration_seconds into v_duration from public.day_contents where track_day_id = p_track_day_id;

  update public.user_day_progress
     set audio_max_position_seconds = greatest(audio_max_position_seconds,
                                               least(p_position_seconds, coalesce(v_duration, p_position_seconds))),
         audio_completed_at = coalesce(
           audio_completed_at,
           case when v_duration is not null and p_position_seconds >= ceil(v_duration * v_ratio) then now() end)
   where user_id = v_uid and track_day_id = p_track_day_id;

  v_done := private.try_complete_day(v_uid, p_track_day_id);
  return jsonb_build_object('day_completed', v_done) || public.get_today();
end;
$$;

create or replace function public.mark_activity_done(p_track_day_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  v_done boolean;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not private.can_access_day(v_uid, p_track_day_id) then
    raise exception 'day_locked' using errcode = '42501';
  end if;

  update public.user_day_progress
     set activity_done_at = coalesce(activity_done_at, now())
   where user_id = v_uid and track_day_id = p_track_day_id;

  v_done := private.try_complete_day(v_uid, p_track_day_id);
  return jsonb_build_object('day_completed', v_done) || public.get_today();
end;
$$;

create or replace function public.start_assessment()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id  uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select id into v_id from public.assessment_attempts where user_id = v_uid and completed_at is null;
  if v_id is null then
    insert into public.assessment_attempts (user_id) values (v_uid) returning id into v_id;
  end if;
  return v_id;
end;
$$;

-- Calcula a trilha recomendada: primeira etapa (na ordem do método) abaixo do limiar.
create or replace function public.finish_assessment(p_attempt_id uuid, p_confidence integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_missing     integer;
  v_scores      jsonb;
  v_recommended public.romper_stage;
  v_track_id    uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_confidence is null or p_confidence not between 0 and 10 then
    raise exception 'invalid_confidence' using errcode = '22023';
  end if;

  perform 1 from public.assessment_attempts
   where id = p_attempt_id and user_id = v_uid and completed_at is null
   for update;
  if not found then
    raise exception 'attempt_not_found' using errcode = 'P0002';
  end if;

  select count(*) into v_missing
  from public.assessment_questions q
  where q.is_active
    and not exists (select 1 from public.assessment_answers a
                    where a.attempt_id = p_attempt_id and a.question_id = q.id);
  if v_missing > 0 then
    raise exception 'assessment_incomplete: % perguntas sem resposta', v_missing using errcode = '22023';
  end if;

  with per_stage as (
    select q.stage,
           sum((case when q.reverse_scored then 6 - a.value else a.value end) * q.weight)
             / sum(5 * q.weight) as score
    from public.assessment_answers a
    join public.assessment_questions q on q.id = a.question_id
    where a.attempt_id = p_attempt_id and q.is_active
    group by q.stage
  )
  select jsonb_object_agg(stage, round(score, 2)),
         (array_agg(stage order by stage) filter (where score < (private.settings()).assessment_threshold))[1]
    into v_scores, v_recommended
  from per_stage;

  v_recommended := coalesce(v_recommended, 'partir_acao');

  update public.assessment_attempts
     set completed_at = now(),
         stage_scores = coalesce(v_scores, '{}'::jsonb),
         recommended_stage = v_recommended,
         confidence_baseline = p_confidence
   where id = p_attempt_id;

  update public.profiles set recommended_stage = v_recommended where id = v_uid;

  insert into public.confidence_checkins (user_id, score, source) values (v_uid, p_confidence, 'assessment');

  select id into v_track_id from public.tracks where stage = v_recommended;

  return jsonb_build_object(
    'recommended_stage',    v_recommended,
    'recommended_track_id', v_track_id,
    'stage_scores',         coalesce(v_scores, '{}'::jsonb)
  );
end;
$$;

-- Inicia/retoma uma trilha. Pode começar por trilha anterior à recomendada, nunca posterior
-- (a não ser que já tenha chegado lá pela progressão).
create or replace function public.start_track(p_track_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_profile     public.profiles;
  v_track       public.tracks;
  v_max_allowed smallint;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if v_profile.recommended_stage is null then
    raise exception 'assessment_required' using errcode = '42501';
  end if;

  select * into v_track from public.tracks where id = p_track_id and is_published;
  if not found then
    raise exception 'track_not_found' using errcode = 'P0002';
  end if;

  select greatest(
           (select position from public.tracks where stage = v_profile.recommended_stage),
           coalesce((select max(t.position) from public.track_enrollments e
                     join public.tracks t on t.id = e.track_id where e.user_id = v_uid), 0))
    into v_max_allowed;

  if v_track.position > v_max_allowed then
    raise exception 'track_locked' using errcode = '42501';
  end if;

  insert into public.track_enrollments (user_id, track_id, source)
  values (v_uid, p_track_id,
          case when v_track.stage = v_profile.recommended_stage then 'assessment' else 'manual' end::public.enrollment_source)
  on conflict (user_id, track_id) do nothing;

  update public.profiles
     set current_track_id = p_track_id,
         onboarding_completed_at = coalesce(onboarding_completed_at, now())
   where id = v_uid;

  return public.get_today();
end;
$$;

create or replace function public.redeem_invite(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_invite public.invite_codes;
  v_ends   timestamptz;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into v_invite from public.invite_codes where code = upper(trim(p_code)) for update;
  if not found
     or not v_invite.is_active
     or (v_invite.expires_at is not null and v_invite.expires_at <= now())
     or (v_invite.max_uses is not null and v_invite.uses_count >= v_invite.max_uses) then
    raise exception 'invite_invalid' using errcode = '22023';
  end if;

  if exists (select 1 from public.access_grants where user_id = v_uid and source = 'invite') then
    raise exception 'invite_already_used' using errcode = '23505';
  end if;

  v_ends := now() + make_interval(days => v_invite.grant_days);

  insert into public.access_grants (user_id, source, invite_code, ends_at)
  values (v_uid, 'invite', v_invite.code, v_ends);

  update public.invite_codes set uses_count = uses_count + 1 where code = v_invite.code;

  return jsonb_build_object('grant_ends_at', v_ends);
end;
$$;

create or replace function public.request_account_deletion()
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  v_when timestamptz := now() + make_interval(days => (private.settings()).account_deletion_grace_days);
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  insert into public.account_deletion_requests (user_id, scheduled_for)
  values (v_uid, v_when)
  on conflict (user_id) do update
    set requested_at = now(), scheduled_for = excluded.scheduled_for, canceled_at = null
  where public.account_deletion_requests.completed_at is null;

  return v_when;
end;
$$;

create or replace function public.cancel_account_deletion()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  update public.account_deletion_requests
     set canceled_at = now()
   where user_id = auth.uid() and completed_at is null and canceled_at is null;
end;
$$;

-- =============================================================================
-- 12. Views do painel de evolução (security_invoker: respeitam a RLS de quem consulta)
-- =============================================================================

create view public.v_evolution_summary with (security_invoker = true) as
select
  s.user_id,
  s.total_days_completed,
  s.active_days,
  case when s.last_active_date >= private.local_date(s.user_id) - 1 then s.current_streak else 0 end as current_streak,
  s.longest_streak,
  s.last_active_date,
  (select count(*) from public.journal_entries j where j.user_id = s.user_id and j.kind = 'victory') as victories,
  (select count(*) from public.journal_entries j where j.user_id = s.user_id and j.kind = 'action')  as actions,
  (select c.score from public.confidence_checkins c where c.user_id = s.user_id
     order by c.created_at desc limit 1) as confidence_current,
  (select c.score from public.confidence_checkins c where c.user_id = s.user_id
     order by c.created_at asc limit 1)  as confidence_baseline
from public.user_stats s;

create view public.v_weekly_activity with (security_invoker = true) as
select
  a.user_id,
  date_trunc('week', a.active_date)::date as week_start,
  sum(a.days_completed)::integer          as days_completed,
  count(*)::integer                       as active_days
from public.user_active_dates a
group by a.user_id, date_trunc('week', a.active_date);

-- =============================================================================
-- 13. Row Level Security
-- =============================================================================

alter table public.app_settings              enable row level security;
alter table public.user_roles                enable row level security;
alter table public.tracks                    enable row level security;
alter table public.profiles                  enable row level security;
alter table public.consents                  enable row level security;
alter table public.account_deletion_requests enable row level security;
alter table public.track_days                enable row level security;
alter table public.day_contents              enable row level security;
alter table public.assessment_questions      enable row level security;
alter table public.assessment_attempts       enable row level security;
alter table public.assessment_answers        enable row level security;
alter table public.track_enrollments         enable row level security;
alter table public.user_day_progress         enable row level security;
alter table public.journal_entries           enable row level security;
alter table public.confidence_checkins       enable row level security;
alter table public.user_active_dates         enable row level security;
alter table public.user_stats                enable row level security;
alter table public.plans                     enable row level security;
alter table public.billing_customers         enable row level security;
alter table public.subscriptions             enable row level security;
alter table public.payments                  enable row level security;
alter table public.billing_events            enable row level security;
alter table public.invite_codes              enable row level security;
alter table public.access_grants             enable row level security;
alter table public.notification_preferences  enable row level security;
alter table public.push_subscriptions        enable row level security;
alter table public.notification_log          enable row level security;

-- Configuração ------------------------------------------------------------------
create policy "settings: leitura autenticada" on public.app_settings
  for select to authenticated using (true);
create policy "settings: admin altera" on public.app_settings
  for update to authenticated using (private.is_admin()) with check (private.is_admin());

-- Papéis ------------------------------------------------------------------------
create policy "roles: vê os próprios" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()) or private.is_admin());
create policy "roles: admin gerencia" on public.user_roles
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

-- Perfil ------------------------------------------------------------------------
create policy "profiles: dona ou admin lê" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or private.is_admin());
create policy "profiles: dona atualiza" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- LGPD --------------------------------------------------------------------------
create policy "consents: dona lê" on public.consents
  for select to authenticated using (user_id = (select auth.uid()));
create policy "consents: dona registra" on public.consents
  for insert to authenticated with check (user_id = (select auth.uid()));

create policy "deletion: dona lê" on public.account_deletion_requests
  for select to authenticated using (user_id = (select auth.uid()));

-- Conteúdo ----------------------------------------------------------------------
create policy "tracks: publicadas ou admin" on public.tracks
  for select to authenticated using (is_published or private.is_admin());
create policy "tracks: admin escreve" on public.tracks
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "track_days: publicados ou admin" on public.track_days
  for select to authenticated using (private.day_is_live(id) or private.is_admin());
create policy "track_days: admin escreve" on public.track_days
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "day_contents: quem tem acesso ao dia" on public.day_contents
  for select to authenticated using (private.can_access_day((select auth.uid()), track_day_id));
create policy "day_contents: admin escreve" on public.day_contents
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

-- Avaliação ---------------------------------------------------------------------
create policy "questions: ativas ou admin" on public.assessment_questions
  for select to authenticated using (is_active or private.is_admin());
create policy "questions: admin escreve" on public.assessment_questions
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

-- Respostas individuais são privadas: nem o admin lê (só agregados futuros via RPC).
create policy "attempts: dona lê" on public.assessment_attempts
  for select to authenticated using (user_id = (select auth.uid()));

create policy "answers: dona lê" on public.assessment_answers
  for select to authenticated using (user_id = (select auth.uid()));
create policy "answers: dona responde tentativa aberta" on public.assessment_answers
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.assessment_attempts t
                where t.id = attempt_id and t.user_id = (select auth.uid()) and t.completed_at is null)
  );
create policy "answers: dona corrige tentativa aberta" on public.assessment_answers
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.assessment_attempts t
                where t.id = attempt_id and t.user_id = (select auth.uid()) and t.completed_at is null)
  );

-- Jornada -----------------------------------------------------------------------
create policy "enrollments: dona lê" on public.track_enrollments
  for select to authenticated using (user_id = (select auth.uid()));

-- Sem INSERT/UPDATE para clientes: progresso só muda via RPC.
create policy "progress: dona lê" on public.user_day_progress
  for select to authenticated using (user_id = (select auth.uid()));

-- Diário: isolamento estrito, SEM exceção para admin.
create policy "journal: dona lê" on public.journal_entries
  for select to authenticated using (user_id = (select auth.uid()));
create policy "journal: dona cria" on public.journal_entries
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "journal: dona edita" on public.journal_entries
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "journal: dona apaga" on public.journal_entries
  for delete to authenticated using (user_id = (select auth.uid()) and kind <> 'reflection_answer');

create policy "confidence: dona lê" on public.confidence_checkins
  for select to authenticated using (user_id = (select auth.uid()));
create policy "confidence: dona registra" on public.confidence_checkins
  for insert to authenticated with check (user_id = (select auth.uid()) and source = 'checkin');

create policy "active_dates: dona lê" on public.user_active_dates
  for select to authenticated using (user_id = (select auth.uid()));
create policy "stats: dona lê" on public.user_stats
  for select to authenticated using (user_id = (select auth.uid()));

-- Assinatura --------------------------------------------------------------------
create policy "plans: ativos visíveis" on public.plans
  for select to anon, authenticated using (is_active or private.is_admin());
create policy "plans: admin escreve" on public.plans
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "billing_customers: dona ou admin lê" on public.billing_customers
  for select to authenticated using (user_id = (select auth.uid()) or private.is_admin());
create policy "subscriptions: dona ou admin lê" on public.subscriptions
  for select to authenticated using (user_id = (select auth.uid()) or private.is_admin());
create policy "payments: dona ou admin lê" on public.payments
  for select to authenticated using (user_id = (select auth.uid()) or private.is_admin());
-- billing_events: sem políticas → acessível apenas pela service_role.

create policy "invites: admin gerencia" on public.invite_codes
  for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "grants: dona ou admin lê" on public.access_grants
  for select to authenticated using (user_id = (select auth.uid()) or private.is_admin());
create policy "grants: admin concede cortesia" on public.access_grants
  for insert to authenticated with check (private.is_admin() and source = 'admin');

-- Notificações ------------------------------------------------------------------
create policy "notif_prefs: dona lê" on public.notification_preferences
  for select to authenticated using (user_id = (select auth.uid()));
create policy "notif_prefs: dona altera" on public.notification_preferences
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "push: dona gerencia" on public.push_subscriptions
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- notification_log: sem políticas → apenas service_role.

-- =============================================================================
-- 14. Privilégios
-- =============================================================================

-- Perfil: a usuária só altera nome e fuso; o resto muda via RPC.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (display_name, timezone) on public.profiles to authenticated;

-- Consentimento é append-only.
revoke update, delete on public.consents from anon, authenticated;

-- Funções internas: ninguém chama diretamente, exceto as usadas em RLS/views.
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_admin()                      to authenticated;
grant execute on function private.has_role(uuid, public.app_role) to authenticated;
grant execute on function private.day_is_live(uuid)               to authenticated;
grant execute on function private.can_access_day(uuid, uuid)      to authenticated;
grant execute on function private.can_access_audio(text)          to authenticated;
grant execute on function private.local_date(uuid, timestamptz)   to authenticated;
grant execute on all functions in schema private                  to service_role;

-- RPCs: só usuárias autenticadas.
revoke all on function public.get_entitlement()                          from public, anon;
revoke all on function public.get_today()                                from public, anon;
revoke all on function public.record_audio_progress(uuid, integer)       from public, anon;
revoke all on function public.mark_activity_done(uuid)                   from public, anon;
revoke all on function public.start_assessment()                         from public, anon;
revoke all on function public.finish_assessment(uuid, integer)          from public, anon;
revoke all on function public.start_track(uuid)                          from public, anon;
revoke all on function public.redeem_invite(text)                        from public, anon;
revoke all on function public.request_account_deletion()                 from public, anon;
revoke all on function public.cancel_account_deletion()                  from public, anon;
grant execute on function public.get_entitlement()                       to authenticated;
grant execute on function public.get_today()                             to authenticated;
grant execute on function public.record_audio_progress(uuid, integer)    to authenticated;
grant execute on function public.mark_activity_done(uuid)                to authenticated;
grant execute on function public.start_assessment()                      to authenticated;
grant execute on function public.finish_assessment(uuid, integer)       to authenticated;
grant execute on function public.start_track(uuid)                       to authenticated;
grant execute on function public.redeem_invite(text)                     to authenticated;
grant execute on function public.request_account_deletion()              to authenticated;
grant execute on function public.cancel_account_deletion()               to authenticated;

-- =============================================================================
-- 15. Storage
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('audios', 'audios', false, 26214400, array['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/webm']),
  ('covers', 'covers', true,  5242880,  array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

-- Áudios: privados. URL assinada só é emitida se a usuária pode acessar o dia.
create policy "audios: leitura com acesso ao dia" on storage.objects
  for select to authenticated
  using (bucket_id = 'audios' and (private.is_admin() or private.can_access_audio(name)));
create policy "audios: admin envia" on storage.objects
  for insert to authenticated with check (bucket_id = 'audios' and private.is_admin());
create policy "audios: admin substitui" on storage.objects
  for update to authenticated using (bucket_id = 'audios' and private.is_admin())
  with check (bucket_id = 'audios' and private.is_admin());
create policy "audios: admin remove" on storage.objects
  for delete to authenticated using (bucket_id = 'audios' and private.is_admin());

-- Capas: leitura pública via URL; escrita só admin.
create policy "covers: admin envia" on storage.objects
  for insert to authenticated with check (bucket_id = 'covers' and private.is_admin());
create policy "covers: admin substitui" on storage.objects
  for update to authenticated using (bucket_id = 'covers' and private.is_admin())
  with check (bucket_id = 'covers' and private.is_admin());
create policy "covers: admin remove" on storage.objects
  for delete to authenticated using (bucket_id = 'covers' and private.is_admin());

-- =============================================================================
-- 16. Dados iniciais
-- =============================================================================

insert into public.app_settings default values;

insert into public.tracks (stage, position, title, subtitle, planned_days, is_published) values
  ('reconhecer',    1, 'Reconhecer',          'Enxergar com clareza onde você está',  21, true),
  ('romper',        2, 'Romper',              'Soltar o que já não cabe em você',     21, true),
  ('mudar_relacao', 3, 'Mudar a Relação',     'Uma nova relação consigo e com o outro', 21, true),
  ('partir_acao',   4, 'Partir para a Ação',  'Transformar consciência em movimento', 21, true);

insert into public.plans (code, name, interval, price_cents, is_active) values
  ('mensal', 'Plano Mensal', 'monthly', null, false);   -- preço a definir

-- Primeira administradora (executar manualmente no SQL Editor após o cadastro):
--   insert into public.user_roles (user_id, role) values ('<uuid-da-usuaria>', 'admin');
