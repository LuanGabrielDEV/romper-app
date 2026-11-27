# ARCHITECTURE — Romper por Dentro

> Etapa 2: arquitetura, schema SQL + RLS e diagramas.
> Regras de negócio: `SPECS.md` (as referências RN-xx apontam para lá).
> Schema: `supabase/migrations/20261127000000_initial_schema.sql`, validado por `supabase/tests/run_local.sh` (41 verificações).

---

## 1. Visão de containers

```mermaid
flowchart LR
  subgraph client["Dispositivo da usuária"]
    PWA["PWA React + Vite<br/>(Tailwind)"]
    SW["Service Worker<br/>(Workbox / vite-plugin-pwa)"]
    IDB[("IndexedDB<br/>fila offline do diário")]
  end

  subgraph supa["Supabase"]
    AUTH["Auth (JWT)"]
    API["PostgREST<br/>tabelas + RPC"]
    DB[("PostgreSQL<br/>RLS em todas as tabelas")]
    ST[("Storage<br/>audios: privado · covers: público")]
    EF["Edge Functions<br/>checkout · webhook · cron"]
    CRON["pg_cron + pg_net"]
  end

  ASAAS["Asaas<br/>assinatura PIX/cartão"]
  PUSH["Web Push<br/>(APNs / FCM / Mozilla)"]

  PWA -- "login / refresh token" --> AUTH
  PWA -- "select + rpc (JWT)" --> API
  API -- "SQL com RLS" --> DB
  PWA -- "URL assinada do áudio" --> ST
  SW -- "cache dos áudios e do app" --> PWA
  PWA -- "rascunhos offline" --> IDB
  PWA -- "POST create-subscription (JWT)" --> EF
  EF -- "cria cliente e assinatura" --> ASAAS
  ASAAS -- "webhook PAYMENT_* / SUBSCRIPTION_*" --> EF
  EF -- "service_role: grava assinatura" --> DB
  CRON -- "agenda (HTTP)" --> EF
  EF -- "VAPID push" --> PUSH
  PUSH -- "notificação" --> SW
```

**Fronteiras:**
- O **PWA** só fala com o Supabase usando o JWT da usuária. Tudo que ele lê ou escreve passa pela RLS.
- **Regras críticas ficam no banco** (`private.*` + RPCs `SECURITY DEFINER`): liberação de dias, dias grátis, conclusão e consistência. O cliente não consegue falsificar progresso (testes T18–T20).
- As **Edge Functions** são o único lugar com a `service_role` e com os segredos do Asaas/VAPID. Elas recebem webhooks e rodam as rotinas agendadas.
- O schema `private` **não é exposto** na API (Dashboard → Settings → API → Exposed schemas: só `public`).

---

## 2. Modelo de dados

### 2.1 Conteúdo e jornada

```mermaid
erDiagram
  TRACKS ||--o{ TRACK_DAYS : "contém (day_number)"
  TRACK_DAYS ||--|| DAY_CONTENTS : "conteúdo protegido"
  ASSESSMENT_QUESTIONS ||--o{ ASSESSMENT_ANSWERS : "respondida em"
  ASSESSMENT_ATTEMPTS ||--o{ ASSESSMENT_ANSWERS : "agrupa"
  PROFILES ||--o{ ASSESSMENT_ATTEMPTS : "faz"
  PROFILES ||--o{ TRACK_ENROLLMENTS : "matricula"
  TRACKS ||--o{ TRACK_ENROLLMENTS : "recebe"
  PROFILES ||--o{ USER_DAY_PROGRESS : "avança"
  TRACK_DAYS ||--o{ USER_DAY_PROGRESS : "liberado como"
  PROFILES ||--o{ JOURNAL_ENTRIES : "escreve (privado)"
  TRACK_DAYS |o--o{ JOURNAL_ENTRIES : "resposta do dia"
  PROFILES ||--|| USER_STATS : "agregados"
  PROFILES ||--o{ USER_ACTIVE_DATES : "dias ativos"
  PROFILES ||--o{ CONFIDENCE_CHECKINS : "confiança 0-10"

  TRACKS {
    uuid id PK
    romper_stage stage UK
    smallint position UK "1..4"
    smallint planned_days "21"
    boolean is_published
  }
  TRACK_DAYS {
    uuid id PK
    uuid track_id FK
    smallint day_number "UK com track_id"
    access_tier access_tier "free | paid"
    boolean is_published
    timestamptz publish_at "agendamento"
  }
  DAY_CONTENTS {
    uuid track_day_id PK
    text audio_path UK "bucket audios"
    int audio_duration_seconds
    text reflection_question
    text activity_instructions
  }
  USER_DAY_PROGRESS {
    uuid user_id PK
    uuid track_day_id PK
    timestamptz available_from
    boolean granted_free "congelado"
    timestamptz audio_completed_at
    timestamptz question_answered_at
    timestamptz activity_done_at
    timestamptz completed_at
    date local_completed_date
  }
  JOURNAL_ENTRIES {
    uuid id PK
    uuid user_id FK
    uuid client_id "UK com user_id (offline)"
    journal_kind kind "free | reflection_answer | victory | action"
    uuid track_day_id FK
    text body
  }
  USER_STATS {
    uuid user_id PK
    int total_days_completed
    int current_streak
    int longest_streak
    date last_active_date
  }
```

### 2.2 Identidade, assinatura e notificações

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "trigger on_auth_user_created"
  AUTH_USERS ||--o{ USER_ROLES : "user | admin"
  AUTH_USERS ||--o{ CONSENTS : "append-only"
  AUTH_USERS |o--o| BILLING_CUSTOMERS : "cliente Asaas"
  PLANS ||--o{ SUBSCRIPTIONS : "precifica"
  AUTH_USERS |o--o{ SUBSCRIPTIONS : "SET NULL ao excluir"
  SUBSCRIPTIONS |o--o{ PAYMENTS : "cobranças"
  INVITE_CODES |o--o{ ACCESS_GRANTS : "resgate"
  AUTH_USERS ||--o{ ACCESS_GRANTS : "cortesia/convite"
  AUTH_USERS ||--|| NOTIFICATION_PREFERENCES : "opt-in"
  AUTH_USERS ||--o{ PUSH_SUBSCRIPTIONS : "dispositivos"
  AUTH_USERS ||--o{ NOTIFICATION_LOG : "1 por tipo/dia"

  SUBSCRIPTIONS {
    uuid id PK
    uuid user_id FK "nullable"
    text provider_subscription_id UK
    subscription_status status "pending|active|past_due|canceled|expired"
    timestamptz current_period_end
    boolean cancel_at_period_end
  }
  PAYMENTS {
    uuid id PK
    text provider_payment_id UK
    payment_status status
    int value_cents
    date due_date
  }
  BILLING_EVENTS {
    bigint id PK
    text provider_event_id "UK idempotência"
    text event_type
    jsonb payload
    timestamptz processed_at
  }
  ACCESS_GRANTS {
    uuid id PK
    uuid user_id FK
    access_grant_source source "invite | admin"
    timestamptz ends_at
  }
```

`billing_events` não tem relação com usuárias: é a caixa de entrada dos webhooks, acessível só pela `service_role`. `account_deletion_requests` não tem FK de propósito, para sobreviver à exclusão como prova de atendimento (RN-12).

---

## 3. Motor de liberação e acesso

### 3.1 Quem pode acessar um dia (`private.can_access_day`)

```mermaid
flowchart TD
  A["Pedido do dia X<br/>(RLS de day_contents ou do áudio no Storage)"] --> B{"admin?"}
  B -- sim --> OK["Acesso liberado"]
  B -- não --> C{"existe progresso<br/>da usuária para X?"}
  C -- não --> NO["Bloqueado"]
  C -- sim --> D{"available_from <= agora?"}
  D -- "não (política com calendário)" --> NO
  D -- sim --> E{"dia publicado e<br/>publish_at <= agora?"}
  E -- não --> NO
  E -- sim --> F{"granted_free<br/>ou access_tier = free<br/>ou has_paid_access?"}
  F -- sim --> OK
  F -- não --> PW["Paywall"]
```

`has_paid_access` = assinatura `active`/`past_due` até `current_period_end + 3 dias` · **ou** `canceled` até `current_period_end` · **ou** cortesia/convite vigente.

### 3.2 Ciclo diário (máquina de estados de um dia)

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Liberado: grant_day (conclusão do anterior ou início da trilha)
  Liberado --> Aguardando: available_from no futuro ou dia não publicado
  Aguardando --> Liberado: virada do dia ou publicação pelo admin
  Liberado --> Paywall: sem dia grátis e sem acesso pago
  Paywall --> Liberado: assinatura confirmada ou convite
  Liberado --> EmAndamento: 1ª etapa registrada
  EmAndamento --> EmAndamento: áudio 80% / resposta no diário / atividade feita
  EmAndamento --> Concluido: as 3 etapas cumpridas (try_complete_day)
  Concluido --> [*]: trigger on_day_completed (consistência + libera o próximo)
```

### 3.3 Sequência de um dia na prática

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuária
  participant App as PWA
  participant SW as Service Worker
  participant DB as Supabase (RPC + RLS)
  participant ST as Storage (audios)

  U->>App: abre "Hoje"
  App->>DB: rpc get_today()
  DB->>DB: ensure_frontier (libera o próximo dia se faltar)
  DB-->>App: status, track_day_id, etapas, pace_hint
  App->>DB: select day_contents (RLS: can_access_day)
  App->>ST: createSignedUrl(audio_path) (RLS: can_access_audio)
  App->>SW: precache do áudio (chave sem o token)
  U->>App: ouve o áudio
  App->>DB: rpc record_audio_progress (a cada 15s e no fim)
  U->>App: responde a pergunta
  App->>DB: insert journal_entries (reflection_answer, client_id)
  Note over DB: trigger on_reflection_answer marca a etapa
  U->>App: marca a atividade
  App->>DB: rpc mark_activity_done
  Note over DB: try_complete_day → on_day_completed<br/>register_activity (streak) + unlock_next_day
  DB-->>App: day_completed = true + novo get_today()
  App-->>U: celebração + aviso "recomendamos um dia por vez"
```

**Consistência (trigger):** cada conclusão grava o **dia local** (fuso do perfil, virada às 04h) em `user_active_dates`. O streak sobe 1 se o último dia ativo foi ontem, volta para 1 se houve intervalo e não muda se ela já concluiu algo hoje. A view `v_evolution_summary` mostra streak 0 quando ela passou de ontem sem atividade.

---

## 4. Assinatura e webhook (Asaas)

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuária
  participant App as PWA
  participant EF as Edge Function
  participant AS as Asaas
  participant DB as Postgres

  U->>App: "Assinar" (no paywall)
  App->>EF: POST create-subscription {plan_code, cpf} + JWT
  EF->>DB: busca billing_customer da usuária
  alt ainda não é cliente
    EF->>AS: POST /customers {name, email, cpfCnpj}
    EF->>DB: insert billing_customers (sem CPF)
  end
  EF->>AS: POST /subscriptions {customer, value, cycle MONTHLY}
  Note over AS: oferece Pix Automático por padrão + cartão
  EF->>DB: insert subscriptions (status pending)
  EF-->>App: invoiceUrl (checkout hospedado)
  App->>AS: redireciona para pagamento
  AS-->>EF: webhook PAYMENT_CONFIRMED / PAYMENT_RECEIVED
  EF->>EF: valida header asaas-access-token
  EF->>DB: insert billing_events (on conflict do nothing)
  alt evento novo
    EF->>DB: upsert payments + subscriptions (active, current_period_end)
    EF->>DB: billing_events.processed_at = now()
  else já processado
    Note over EF: devolve 200 sem fazer nada (idempotente)
  end
  EF-->>AS: 200 OK
  App->>DB: rpc get_entitlement() (Realtime ou ao voltar ao app)
  DB-->>App: has_paid_access = true
```

**Eventos do webhook (os nomes serão conferidos no sandbox na sprint de pagamentos):**

| Evento Asaas | Efeito |
|--------------|--------|
| `PAYMENT_CREATED` | `payments` pending (base dos lembretes de pagamento) |
| `PAYMENT_CONFIRMED` (cartão), `PAYMENT_RECEIVED` (PIX) | pagamento confirmado/recebido · assinatura `active` · `current_period_end` = próximo vencimento |
| `PAYMENT_OVERDUE` | pagamento `overdue` · assinatura `past_due` (tolerância de 3 dias) |
| `PAYMENT_REFUNDED`, `PAYMENT_CHARGEBACK_*` | pagamento `refunded` · revisar `current_period_end` |
| `SUBSCRIPTION_DELETED` / `SUBSCRIPTION_INACTIVATED` | assinatura `canceled`, mantendo `current_period_end` (acesso até o fim do período) |

**Cancelamento pelo app:** a Edge Function `cancel-subscription` faz DELETE da assinatura no Asaas e marca `cancel_at_period_end = true` no banco. O status final chega pelo webhook.

**Falhas:** um evento com erro fica em `billing_events` com `error` preenchido e `processed_at` nulo. Uma rotina agendada reprocessa esses eventos. O Asaas também reenvia quando recebe uma resposta diferente de 2xx.

---

## 5. Matriz de RLS

| Tabela | Usuária (dona) | Outra usuária | Admin | service_role |
|--------|----------------|---------------|-------|--------------|
| `profiles` | lê; altera só `display_name`, `timezone` | — | lê | tudo |
| `user_roles` | lê os próprios | — | gerencia | tudo |
| `tracks`, `track_days` | lê os publicados | lê os publicados | escreve | tudo |
| `day_contents`, áudios no Storage | lê **só com acesso ao dia** | — | escreve | tudo |
| `assessment_questions` | lê as ativas | lê as ativas | escreve | tudo |
| `assessment_attempts` / `_answers` | lê; responde só tentativa aberta | — | **não lê** | tudo |
| `user_day_progress`, `track_enrollments` | lê (escrita só via RPC) | — | — | tudo |
| `journal_entries` | lê, cria, edita, apaga (exceto respostas) | — | **não lê** | tudo |
| `confidence_checkins` | lê, registra | — | — | tudo |
| `user_stats`, `user_active_dates` | lê | — | — | tudo |
| `consents` | lê, registra (append-only) | — | — | tudo |
| `plans` | lê os ativos (anon também) | idem | escreve | tudo |
| `subscriptions`, `payments`, `billing_customers` | lê | — | lê | **escreve** |
| `billing_events`, `notification_log` | — | — | — | **exclusivo** |
| `invite_codes` | — (resgate via RPC) | — | gerencia | tudo |
| `access_grants` | lê | — | lê, concede cortesia | tudo |
| `notification_preferences`, `push_subscriptions` | gerencia | — | — | tudo |
| `app_settings` | lê | lê | altera | tudo |

Padrões aplicados: `(select auth.uid())` nas políticas (avaliado uma vez por consulta), helpers `SECURITY DEFINER` com `search_path = ''`, `revoke` de execução das funções internas e RPCs negadas ao `anon`.

---

## 6. RPCs expostas (contrato do frontend)

| RPC | Retorno | Uso |
|-----|---------|-----|
| `get_today()` | `{status, track_day_id, day_number, title, available_from, publish_at, granted_free, audio_completed, question_answered, activity_done, completed_today, pace_hint}` | Tela "Hoje". `status`: `needs_assessment` · `available` · `waiting_calendar` · `waiting_content` · `paywall` · `journey_completed` |
| `record_audio_progress(day, position_s)` | `{day_completed} + get_today()` | Player (a cada ~15 s e ao terminar) |
| `mark_activity_done(day)` | `{day_completed} + get_today()` | Botão "Fiz a atividade" |
| `start_assessment()` | `uuid` | Abre ou retoma uma tentativa |
| `finish_assessment(attempt, confidence)` | `{recommended_stage, recommended_track_id, stage_scores}` | Resultado da avaliação |
| `start_track(track)` | `get_today()` | Começar a recomendada ou revisitar uma anterior |
| `get_entitlement()` | `{has_paid_access, free_days_total, free_days_granted, subscription_status, current_period_end, cancel_at_period_end, grant_ends_at}` | Paywall e perfil |
| `redeem_invite(code)` | `{grant_ends_at}` | Convite do evento |
| `request_account_deletion()` / `cancel_account_deletion()` | data agendada / void | LGPD |

Views (`security_invoker`): `v_evolution_summary` (consistência, vitórias, ações, confiança inicial e atual) e `v_weekly_activity` (dias concluídos por semana).

---

## 7. Edge Functions e rotinas agendadas

| Função | Gatilho | Responsabilidade |
|--------|---------|------------------|
| `create-subscription` | HTTP (JWT) | Cria cliente e assinatura no Asaas, devolve `invoiceUrl` |
| `cancel-subscription` | HTTP (JWT) | Cancela no Asaas, marca `cancel_at_period_end` |
| `asaas-webhook` | HTTP (token Asaas) | Idempotência, mapeamento de eventos, atualização da assinatura |
| `billing-retry` | pg_cron a cada 10 min | Reprocessa `billing_events` com erro |
| `payment-reminders` | pg_cron diário, ~10h BRT | Lembretes D-2 e no atraso (RN-09) |
| `daily-reminders` | pg_cron a cada 15 min | Lembrete no horário local escolhido (RN-11, regras a definir) |
| `process-account-deletions` | pg_cron diário, ~03h BRT | Exclusões vencidas: cancela no Asaas → `auth.admin.deleteUser` → marca `completed_at` |
| `purge-billing-payloads` | pg_cron semanal | Zera o `payload` de `billing_events` com mais de 90 dias (minimização de dados) |

---

## 8. Estratégia offline (PWA)

| Recurso | Estratégia Workbox | Observação |
|---------|-------------------|------------|
| Shell do app (JS/CSS/fontes/ícones) | precache | atualização com aviso "nova versão" |
| `get_today`, trilhas, evolução | NetworkFirst (timeout 3 s) → cache | só leitura offline |
| Áudio do dia (+ o próximo) | CacheFirst + `RangeRequestsPlugin`, até 3 entradas | chave do cache = caminho **sem** o `?token=` da URL assinada |
| Diário / resposta da pergunta | fila no IndexedDB → `upsert` por `(user_id, client_id)` | Background Sync onde houver; senão, ao voltar a conexão |
| Avaliação, pagamento, admin | NetworkOnly | mensagem "precisa de internet" |

Player: Media Session API (metadados, play/pause, ±15 s, `setPositionState`). O progresso é enviado ao reconectar se o áudio foi ouvido offline.

---

## 9. Decisões registradas

| # | Decisão | Motivo |
|---|---------|--------|
| D1 | Regras de liberação no banco (RPC + trigger), não no frontend | Impede burlar o paywall e o progresso. É uma única fonte de verdade para web e futuro app nativo |
| D2 | `granted_free` congelado na liberação | Mudar o número de dias grátis não tira nada de quem já recebeu e não exige recálculo |
| D3 | Conteúdo dividido em `track_days` (metadados) e `day_contents` (protegido) | O mapa da trilha é público para usuárias logadas, e a pergunta, a atividade e o áudio só aparecem com acesso |
| D4 | Resposta da pergunta como entrada do diário | Ela vê tudo num só lugar, e a fila offline do diário cobre as respostas |
| D5 | Papéis em `user_roles` + `private.is_admin()` | A usuária não consegue se promover (T20). Padrão recomendado pelo Supabase |
| D6 | `planned_days` por trilha | O conteúdo ainda está sendo produzido, então a trilha não "termina" por falta de cadastro |
| D7 | Parâmetros em `app_settings` | O produto ajusta regras (dias grátis, política, tolerância) sem deploy |
