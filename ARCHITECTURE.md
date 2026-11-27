# ARCHITECTURE — Romper por Dentro

> **Etapa 2** · arquitetura, schema SQL + RLS e diagramas.
> Produto: `PRD.md` · Regras de negócio: `SPECS.md` (referências **RN-xx**) · Convenções para quem programa: `CLAUDE.md`.
> Schema: `supabase/migrations/` · Validação: `supabase/tests/run_local.sh` (**57 cenários** contra PostgreSQL 16).

---

## 1. Princípios

1. **O banco é a fonte da verdade das regras.** Liberação de dias, dias grátis, conclusão, consistência e estado da assinatura são calculados no Postgres (RPCs `SECURITY DEFINER` + triggers). O frontend só exibe. Assim não é possível burlar o paywall pelo cliente, e o futuro app nativo reaproveita tudo.
2. **RLS em 100% das tabelas**, sem exceção para admin no diário e nas respostas da avaliação.
3. **Funções idempotentes em tudo o que pode repetir:** fila offline (`client_id`), progresso (`coalesce`/`greatest`), webhooks (`billing_events`), rotinas agendadas (`notification_log`).
4. **Estado derivado em vez de estado acumulado:** a assinatura é recalculada a partir dos pagamentos a cada evento, o que torna seguro receber eventos fora de ordem.
5. **Segredos só nas Edge Functions** (`service_role`, chave do Asaas, VAPID). O PWA só carrega a `anon key` + o JWT da usuária.

---

## 2. Arquitetura em camadas

```mermaid
flowchart TD
  subgraph L1["1 · Apresentação (PWA)"]
    UI["Telas React<br/>Hoje · Trilhas · Diário · Evolução · Admin"]
    DS["Design system<br/>design-tokens.css + Tailwind"]
  end

  subgraph L2["2 · Aplicação no cliente"]
    Q["TanStack Query<br/>cache persistido em IndexedDB"]
    OB["Outbox offline<br/>IndexedDB (client_id)"]
    SW["Service Worker<br/>precache · áudios · push"]
  end

  subgraph L3["3 · Plataforma Supabase"]
    AUTH["Auth (JWT)"]
    REST["PostgREST<br/>tabelas + RPC"]
    STO["Storage<br/>audios privado · covers público"]
    EF["Edge Functions (Deno)<br/>checkout · webhook · rotinas"]
  end

  subgraph L4["4 · Domínio no banco"]
    RPC["RPCs public.*<br/>get_today · mark_activity_done · ingest_billing_event"]
    PRIV["Regras private.*<br/>can_access_day · unlock_next_day · refresh_subscription"]
    TRG["Triggers<br/>perfil · consistência · resposta do dia"]
    RLS["Políticas RLS"]
  end

  subgraph L5["5 · Dados"]
    PG[("PostgreSQL<br/>27 tabelas · 2 views")]
  end

  subgraph EXT["Serviços externos"]
    ASAAS["Asaas<br/>PIX Automático + cartão"]
    PUSH["Web Push<br/>APNs · FCM · Mozilla"]
    MAIL["E-mail transacional<br/>(provedor a definir)"]
  end

  UI -- "hooks de dados" --> Q
  UI -- "escritas offline" --> OB
  Q -- "select + rpc com JWT" --> REST
  OB -- "replay ao reconectar" --> REST
  SW -- "URL assinada do áudio" --> STO
  UI -- "login" --> AUTH
  REST -- "SQL como authenticated" --> RLS
  RLS --> RPC
  RPC --> PRIV
  PRIV --> TRG
  TRG -- "lê/escreve" --> PG
  STO -- "RLS de storage.objects" --> PRIV
  EF -- "service_role" --> RPC
  EF -- "API REST" --> ASAAS
  ASAAS -- "webhooks" --> EF
  EF -- "VAPID" --> PUSH
  EF -.-> MAIL
```

| Camada | Pode depender de | Nunca faz |
|---|---|---|
| Apresentação | Aplicação no cliente | chamar o Supabase direto de um componente; calcular regras de acesso |
| Aplicação no cliente | Supabase JS (anon key + JWT) | guardar segredo; decidir se o dia está liberado |
| Edge Functions | Asaas, Web Push, RPCs de serviço | ter regra de negócio que já existe no banco |
| Domínio no banco | tabelas | chamar a rede (exceto `pg_net` nas rotinas) |

---

## 3. Estrutura de pastas

```text
romper-app/
├── PRD.md · SPECS.md · ARCHITECTURE.md · DESIGN_SYSTEM.md · TASKS.md · CLAUDE.md
├── docs/design/                     # amostra renderizada dos tokens
├── index.html · vite.config.ts · tailwind.config.ts · tsconfig.json · package.json
├── public/                          # ícones do PWA, apple-touch-icon, splash
├── src/
│   ├── main.tsx
│   ├── app/                         # router, providers, AppShell, BottomNav (Hoje/Trilhas/Diário/Evolução)
│   ├── styles/                      # design-tokens.css + tailwind.css (Etapa 3, ver DESIGN_SYSTEM.md)
│   ├── lib/
│   │   ├── supabase.ts              # client único (tipado com database.types.ts)
│   │   ├── env.ts                   # validação das variáveis com Zod
│   │   └── errors.ts                # códigos do banco (day_locked, track_locked...) → erros de domínio
│   ├── domain/
│   │   ├── database.types.ts        # gerado: supabase gen types typescript
│   │   ├── today.ts                 # TodayStatus como union discriminada (espelha get_today)
│   │   └── entitlement.ts
│   ├── features/
│   │   ├── auth/                    # cadastro, login, aceite de termos (consents)
│   │   ├── onboarding/              # avaliação inicial → recomendação → start_track
│   │   ├── today/                   # tela Hoje + player/ (Media Session) + pergunta + atividade
│   │   ├── tracks/                  # mapa das 4 trilhas, revisitar trilha anterior
│   │   ├── journal/                 # diário privado (livre, vitórias, ações, respostas)
│   │   ├── evolution/               # v_evolution_summary, v_weekly_activity, check-in de confiança
│   │   ├── paywall/                 # planos, CPF, create-subscription, convite
│   │   ├── settings/                # perfil, fuso, notificações, exclusão de conta (LGPD)
│   │   └── admin/                   # rota lazy: conteúdo, upload de áudio, avaliação, agenda, convites
│   ├── offline/
│   │   ├── outbox.ts                # fila no IndexedDB (journal_upsert, audio_progress, activity_done)
│   │   ├── sync.ts                  # replay em ordem, backoff, tratamento de day_locked
│   │   └── audio-cache.ts           # pré-carrega o dia atual e o próximo; LRU de 3
│   └── sw/
│       └── service-worker.ts        # vite-plugin-pwa (injectManifest): precache, áudio, push, sync
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   │   ├── 20261127000000_initial_schema.sql
│   │   └── 20261127010000_billing_ingest_and_account_lifecycle.sql
│   ├── seed.sql                     # conteúdo fictício para desenvolvimento (Sprint 1)
│   ├── functions/
│   │   ├── _shared/                 # cors.ts, admin-client.ts, asaas.ts (cliente HTTP), schemas.ts (Zod), auth.ts
│   │   ├── create-subscription/     # JWT → cliente e assinatura no Asaas → invoiceUrl
│   │   ├── cancel-subscription/
│   │   ├── asaas-webhook/           # valida token + formato → rpc ingest_billing_event
│   │   ├── billing-retry/           # cron → rpc retry_billing_events
│   │   ├── payment-reminders/
│   │   ├── daily-reminders/
│   │   ├── process-account-deletions/
│   │   └── purge-billing-payloads/
│   └── tests/
│       ├── supabase_stubs.sql       # auth/storage/roles mínimos para rodar sem Docker
│       ├── scenarios.sql            # 57 cenários de regras + RLS
│       └── run_local.sh
└── tests/e2e/                       # Playwright (fluxo Hoje, paywall, offline)
```

**Por que `injectManifest`:** o Service Worker precisa de código próprio (push, `notificationclick`, Background Sync e a chave de cache dos áudios sem o token), o que o `generateSW` não permite.

---

## 4. Modelo de dados (DER)

São 4 diagramas, um por domínio. As linhas `AUTH_USERS` e `PROFILES` aparecem em mais de um para mostrar as ligações.

### 4.1 Conteúdo, avaliação e configuração

```mermaid
erDiagram
  TRACKS ||--o{ TRACK_DAYS : "contém"
  TRACK_DAYS ||--|| DAY_CONTENTS : "conteúdo protegido"
  ASSESSMENT_QUESTIONS ||--o{ ASSESSMENT_ANSWERS : "respondida em"
  ASSESSMENT_ATTEMPTS ||--o{ ASSESSMENT_ANSWERS : "agrupa"
  PROFILES ||--o{ ASSESSMENT_ATTEMPTS : "faz"

  TRACKS {
    uuid id PK
    romper_stage stage UK "reconhecer|romper|mudar_relacao|partir_acao"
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
    text activity_title
    smallint activity_minutes
  }
  ASSESSMENT_QUESTIONS {
    uuid id PK
    romper_stage stage
    text prompt
    numeric weight
    boolean reverse_scored
    boolean is_active
  }
  ASSESSMENT_ATTEMPTS {
    uuid id PK
    uuid user_id FK
    jsonb stage_scores
    romper_stage recommended_stage
    smallint confidence_baseline "0..10"
  }
  ASSESSMENT_ANSWERS {
    uuid attempt_id PK
    uuid question_id PK
    smallint value "1..5"
  }
  APP_SETTINGS {
    boolean id PK "linha única"
    smallint free_journey_days "7"
    unlock_policy unlock_policy "completion"
    smallint day_rollover_hour "4"
    numeric audio_completion_ratio "0.80"
    numeric assessment_threshold "0.60"
    smallint past_due_grace_days "3"
    smallint account_deletion_grace_days "7"
  }
```

### 4.2 Jornada da usuária

```mermaid
erDiagram
  PROFILES ||--o{ TRACK_ENROLLMENTS : "matricula"
  TRACKS ||--o{ TRACK_ENROLLMENTS : "recebe"
  PROFILES ||--o{ USER_DAY_PROGRESS : "avança"
  TRACK_DAYS ||--o{ USER_DAY_PROGRESS : "liberado como"
  PROFILES ||--o{ JOURNAL_ENTRIES : "escreve (privado)"
  TRACK_DAYS |o--o{ JOURNAL_ENTRIES : "resposta do dia"
  PROFILES ||--|| USER_STATS : "agregados"
  PROFILES ||--o{ USER_ACTIVE_DATES : "dias ativos"
  PROFILES ||--o{ CONFIDENCE_CHECKINS : "confiança"

  PROFILES {
    uuid id PK "= auth.users.id"
    text display_name
    text timezone "America/Sao_Paulo"
    romper_stage recommended_stage
    uuid current_track_id FK
  }
  TRACK_ENROLLMENTS {
    uuid user_id PK
    uuid track_id PK
    enrollment_source source "assessment|manual|progression"
    timestamptz completed_at
  }
  USER_DAY_PROGRESS {
    uuid user_id PK
    uuid track_day_id PK
    timestamptz available_from
    boolean granted_free "congelado na liberação"
    timestamptz audio_completed_at
    timestamptz question_answered_at
    timestamptz activity_done_at
    timestamptz completed_at
    date local_completed_date "virada 04h"
  }
  JOURNAL_ENTRIES {
    uuid id PK
    uuid client_id "UK com user_id"
    journal_kind kind "free|reflection_answer|victory|action"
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
  USER_ACTIVE_DATES {
    uuid user_id PK
    date active_date PK
    smallint days_completed
  }
  CONFIDENCE_CHECKINS {
    bigint id PK
    smallint score "0..10"
    text source "assessment|checkin"
  }
```

### 4.3 Acesso e assinatura

```mermaid
erDiagram
  AUTH_USERS |o--o| BILLING_CUSTOMERS : "cliente Asaas (SET NULL)"
  PLANS ||--o{ SUBSCRIPTIONS : "precifica"
  AUTH_USERS |o--o{ SUBSCRIPTIONS : "SET NULL ao excluir"
  SUBSCRIPTIONS |o--o{ PAYMENTS : "cobranças"
  AUTH_USERS |o--o{ PAYMENTS : "SET NULL ao excluir"
  INVITE_CODES |o--o{ ACCESS_GRANTS : "resgate"
  AUTH_USERS ||--o{ ACCESS_GRANTS : "convite / cortesia"

  PLANS {
    uuid id PK
    text code UK
    plan_interval interval "monthly|yearly"
    int price_cents "NULL até definir"
    boolean is_active
  }
  BILLING_CUSTOMERS {
    uuid id PK
    uuid user_id UK "nullable"
    text provider_customer_id UK
  }
  SUBSCRIPTIONS {
    uuid id PK
    uuid user_id FK "nullable"
    text provider_subscription_id UK
    subscription_status status "pending|active|past_due|canceled|expired"
    billing_type billing_type "pix|credit_card"
    timestamptz current_period_end "derivado dos pagamentos"
    boolean cancel_at_period_end
  }
  PAYMENTS {
    uuid id PK
    text provider_payment_id UK
    payment_status status
    int value_cents
    date due_date
    timestamptz paid_at
  }
  BILLING_EVENTS {
    bigint id PK
    text provider_event_id "UK: idempotência"
    text event_type
    jsonb payload "expurgado após 90d"
    smallint attempts
    timestamptz processed_at
    text error
  }
  INVITE_CODES {
    text code PK
    smallint grant_days
    int max_uses
    int uses_count
    timestamptz expires_at
  }
  ACCESS_GRANTS {
    uuid id PK
    access_grant_source source "invite|admin"
    timestamptz starts_at
    timestamptz ends_at
  }
```

### 4.4 Identidade, LGPD e notificações

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "trigger on_auth_user_created"
  AUTH_USERS ||--o{ USER_ROLES : "user | admin"
  AUTH_USERS ||--o{ CONSENTS : "append-only"
  AUTH_USERS ||--|| NOTIFICATION_PREFERENCES : "criado no cadastro"
  AUTH_USERS ||--o{ PUSH_SUBSCRIPTIONS : "dispositivos"
  AUTH_USERS ||--o{ NOTIFICATION_LOG : "1 por tipo por dia"

  USER_ROLES {
    uuid user_id PK
    app_role role PK
  }
  CONSENTS {
    bigint id PK
    consent_kind kind "terms|privacy|push|email_marketing"
    text version
    boolean granted
    timestamptz created_at
  }
  ACCOUNT_DELETION_REQUESTS {
    uuid user_id PK "sem FK: sobrevive como prova"
    timestamptz scheduled_for "pedido + 7 dias"
    timestamptz canceled_at
    timestamptz completed_at
  }
  NOTIFICATION_PREFERENCES {
    uuid user_id PK
    boolean daily_reminder_enabled "opt-in"
    time reminder_local_time
    boolean reengagement_enabled
    boolean payment_reminders_enabled
  }
  PUSH_SUBSCRIPTIONS {
    uuid id PK
    text endpoint "UK com user_id"
    text p256dh
    text auth_key
    smallint failure_count
  }
  NOTIFICATION_LOG {
    bigint id PK
    notification_kind kind
    notification_channel channel
    date local_date "UK com user_id e kind"
  }
```

**Exclusão em cascata:** apagar um `auth.users` remove em cascata o perfil, papéis, consentimentos, progresso, diário, avaliação, estatísticas, convites usados e notificações. `subscriptions`, `payments` e `billing_customers` ficam com `user_id = NULL` (retenção fiscal anonimizada, §9).

---

## 5. Motor da jornada

### 5.1 Quem pode acessar um dia (`private.can_access_day`)

Usada pela RLS de `day_contents`, pela RLS do áudio em `storage.objects` e por todas as RPCs que gravam progresso.

```mermaid
flowchart TD
  A["Pedido do dia X"] --> B{"admin?"}
  B -- sim --> OK["Acesso liberado"]
  B -- não --> C{"existe progresso<br/>da usuária para X?"}
  C -- "não: ainda não chegou lá" --> NO["Bloqueado"]
  C -- sim --> D{"available_from <= agora?"}
  D -- "não: aguarda virada" --> NO
  D -- sim --> E{"trilha e dia publicados<br/>e publish_at <= agora?"}
  E -- "não: agendado" --> NO
  E -- sim --> F{"granted_free<br/>ou dia free<br/>ou has_paid_access?"}
  F -- sim --> OK
  F -- não --> PW["Paywall"]
```

- **"Item gratuito" dispensa pagamento, mas não a ordem da jornada** (decisão D-11): um dia `free` só abre quando ela chega nele, para não quebrar a progressão do método.
- `has_paid_access` vale em três casos:
  - assinatura `active` ou `past_due` até `current_period_end` + 3 dias;
  - assinatura `canceled` até `current_period_end`;
  - convite ou cortesia vigente.

### 5.2 Estratégia do `get_today()`

É a única chamada da tela "Hoje". Ela **escreve** quando precisa (via `ensure_frontier`), por isso é `VOLATILE` e o PostgREST exige `POST`.

| `status` | Quando | O que a tela mostra |
|---|---|---|
| `needs_assessment` | ainda sem trilha atual | CTA para a avaliação inicial |
| `available` | dia liberado, publicado e com direito de acesso | áudio → pergunta → atividade (com o estado de cada etapa) |
| `waiting_calendar` | `available_from` no futuro (política com calendário ou teto diário) | "Seu próximo passo abre às 04h" (horário local) |
| `waiting_content` | dia ainda não publicado ou não cadastrado | "Em breve", com `publish_at` se houver |
| `paywall` | sem dia grátis, dia `paid` e sem acesso pago | Paywall (planos + convite) |
| `journey_completed` | última trilha concluída | celebração + revisitar trilhas |

`pace_hint = true` quando ela já concluiu ao menos um dia hoje. A interface recomenda "um dia por vez", mas não bloqueia (RN-05).

**Quando chamar:** ao abrir o app, no `visibilitychange` para visível, depois de cada RPC de etapa (as RPCs já devolvem `get_today()` junto, então não precisa de uma segunda chamada) e depois do retorno do checkout.

**No frontend:** o retorno vira a union discriminada `TodayStatus` (`src/domain/today.ts`), de modo que cada tela trata exatamente os campos do seu estado. Por exemplo, `paywall` não tem `track_day_id` acessível sem checagem.

### 5.3 `ensure_frontier` (garantir o "dia aberto")

Roda dentro do `get_today()`. É idempotente e resolve 3 situações:

1. **Trilha recém-iniciada** (nenhum progresso nela): libera o primeiro dia cadastrado.
2. **Conteúdo cadastrado depois:** ela concluiu o dia 10, mas o dia 11 não existia. Ao abrir o app com o dia 11 já cadastrado, chama `unlock_next_day` de novo.
3. **Fim da trilha:** só avança para a próxima trilha se o dia concluído for `>= planned_days` (21). Caso contrário, espera o conteúdo (`waiting_content`).

Se já existe um dia aberto na trilha atual, não faz nada (custo: 1 consulta indexada em `user_day_progress_open_idx`).

### 5.4 Virada do dia às 04h no fuso do perfil

- **Data local** = `(instante no fuso do perfil − 4h)::date` → `private.local_date`. Uma conclusão às 01h30 de quarta conta como terça.
- **Próxima virada** = `(data local + 1) 04:00` no fuso do perfil → `private.next_rollover`, usada por `available_from` quando `unlock_policy = 'completion_and_calendar'` ou quando o teto diário é atingido.
- **Consistência:** `register_activity` grava a data local em `user_active_dates`.
  - O streak sobe 1 se o último dia ativo foi ontem.
  - Volta para 1 se houve intervalo.
  - Não muda se ela já concluiu algo hoje.
  - A view mostra 0 quando o último dia ativo é anterior a ontem.
- **O cliente nunca calcula a data de negócio.** Ele só exibe. Trocar o fuso no perfil vale a partir da próxima conclusão, sem reescrever o histórico.

### 5.5 Ciclo de vida de um dia

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Liberado: grant_day (fim do anterior ou início da trilha)
  Liberado --> Aguardando: available_from no futuro ou não publicado
  Aguardando --> Liberado: virada do dia ou publicação
  Liberado --> Paywall: sem dia grátis e sem acesso pago
  Paywall --> Liberado: assinatura confirmada ou convite
  Liberado --> EmAndamento: 1ª etapa registrada
  EmAndamento --> EmAndamento: áudio 80% · resposta · atividade
  EmAndamento --> Concluido: 3 etapas (try_complete_day)
  Concluido --> [*]: on_day_completed (consistência + libera o próximo)
```

---

## 6. Jornada diária + paywall + assinatura

### 6.1 Fluxo completo

```mermaid
flowchart TD
  A["Abre 'Hoje'"] -- "POST rpc/get_today" --> B{"status"}
  B -- needs_assessment --> C["Avaliação → finish_assessment → start_track"]
  C --> A
  B -- "waiting_calendar / waiting_content" --> D["Tela 'em breve'<br/>com horário de liberação"]
  B -- available --> E["Ouve o áudio<br/>rpc record_audio_progress"]
  E -- ">= 80%" --> F["Responde a pergunta<br/>insert journal_entries (client_id)"]
  F --> G["Marca a atividade<br/>rpc mark_activity_done"]
  G -- "3 etapas → trigger" --> H["Consistência + libera o próximo dia<br/>pace_hint: 'um dia por vez'"]
  B -- paywall --> P["Paywall: plano + CPF"]
  P -- "POST create-subscription (JWT)" --> Q["Checkout hospedado Asaas<br/>PIX Automático ou cartão"]
  Q -- "webhook PAYMENT_*" --> R["Edge asaas-webhook<br/>valida token + formato"]
  R -- "rpc ingest_billing_event" --> S{"evento já<br/>processado?"}
  S -- "sim: duplicate" --> T["200 OK, nada muda"]
  S -- não --> U["upsert payments +<br/>refresh_subscription"]
  U -- "assinatura active" --> A
```

### 6.2 Webhook idempotente (sequência)

```mermaid
sequenceDiagram
  autonumber
  participant AS as Asaas
  participant EF as Edge asaas-webhook
  participant DB as Postgres (service_role)
  participant CR as Cron billing-retry

  AS->>EF: POST evento {id, event, payment|subscription}
  EF->>EF: header asaas-access-token (comparação em tempo constante)
  EF->>EF: valida o formato com Zod
  EF->>DB: rpc ingest_billing_event(id, event, payload)
  DB->>DB: insert billing_events ON CONFLICT DO NOTHING
  alt evento novo ou falha anterior (sem processed_at)
    DB->>DB: process_billing_event (subtransação)
    alt sucesso
      DB->>DB: upsert payments (não rebaixa pagamento já confirmado)
      DB->>DB: refresh_subscription → status + current_period_end
      DB-->>EF: processed / ignored
    else erro (ex.: unknown_subscription)
      DB->>DB: grava error, attempts + 1 (efeitos desfeitos)
      DB-->>EF: failed
    end
  else já processado
    DB-->>EF: duplicate
  end
  EF-->>AS: 200 sempre que a RPC responde (5xx só se o banco cair)
  CR->>DB: a cada 10 min: rpc retry_billing_events()
  Note over CR,DB: até 20 tentativas em até 7 dias,<br/>FOR UPDATE SKIP LOCKED (sem processamento duplo)
```

**Mapeamento implementado** (`private.asaas_payment_status`, a validar no sandbox na sprint de pagamentos):

| Status do pagamento no Asaas | `payment_status` |
|---|---|
| `PENDING`, `AWAITING_RISK_ANALYSIS` | `pending` |
| `CONFIRMED` (cartão) | `confirmed` |
| `RECEIVED`, `RECEIVED_IN_CASH`, `DUNNING_RECEIVED` (PIX) | `received` |
| `OVERDUE`, `DUNNING_REQUESTED` | `overdue` |
| `REFUNDED`, `REFUND_*`, `CHARGEBACK_*` | `refunded` |
| evento `PAYMENT_DELETED` | `canceled` |
| evento `SUBSCRIPTION_DELETED` / `SUBSCRIPTION_INACTIVATED` | assinatura `canceled`, mantendo o período pago |

**Como `refresh_subscription` deriva o estado:**
- `current_period_end` = (vencimento do último pagamento confirmado + 1 ciclo do plano), em horário de Brasília.
- `past_due` se existe cobrança vencida mais nova que o último pagamento.
- `canceled` e `expired` são estados finais do nosso lado.
- Um estorno recalcula o período e pode zerá-lo (cenário T47).

---

## 7. Offline

### 7.1 Fila de escrita (outbox)

| Operação | Chamada no replay | Por que é idempotente |
|---|---|---|
| `journal_upsert` (entrada livre, vitória, ação, resposta do dia) | `upsert` em `journal_entries` com `onConflict: 'user_id,client_id'` | `client_id` é gerado no aparelho, então reenviar atualiza a mesma linha |
| `audio_progress` | `rpc record_audio_progress(day, max_position)` | `greatest()` + `coalesce()`: nunca regride |
| `activity_done` | `rpc mark_activity_done(day)` | `coalesce(activity_done_at, now())` |

- **Ordem:** FIFO por dia (áudio → resposta → atividade), então a conclusão acontece no último replay.
- **Quando sincroniza:** evento `online`, Background Sync (Chromium) e, no iOS (sem Background Sync), ao voltar o app para o primeiro plano.
- **Backoff exponencial** (1 s → 5 min). Um erro 4xx de regra **não** fica em loop.
- **`day_locked` / `day_not_unlocked` na resposta do dia** (o acesso venceu enquanto ela estava offline): o texto **não se perde**. Ele é regravado como entrada `free` com o título "Resposta do dia N" e um aviso discreto na interface.
- **Leitura offline:** o TanStack Query persiste no IndexedDB a última resposta de `get_today`, o conteúdo do dia e as consultas de trilhas e evolução. ⚠️ O Service Worker **não** guarda essas respostas, porque o Cache API só aceita `GET` e as RPCs são `POST`.

### 7.2 Cache de áudio (no máximo 3)

- **Chave:** o caminho do objeto **sem** o `?token=` da URL assinada. Assim, uma URL nova do mesmo áudio reaproveita o cache.
- **Estratégia:** `CacheFirst` + `RangeRequestsPlugin`, para o player conseguir avançar e voltar com o áudio em cache. LRU com `maxEntries: 3`.
- **Pré-carregamento:** o áudio do dia atual quando `status = available` e, se já estiver liberado, o do próximo dia.
- **Logout ou exclusão de conta:** limpa o cache de áudios e as consultas persistidas. Se houver itens não sincronizados, avisa antes de sair.
- **Player:** Media Session API (metadados, play/pause, ±15 s, `setPositionState`). O progresso de um áudio ouvido offline vai para a fila.

### 7.3 Outros recursos

| Recurso | Estratégia |
|---|---|
| Shell do app (JS/CSS/fontes/ícones) | precache com aviso "nova versão disponível" |
| Capas (bucket `covers`, público) | `StaleWhileRevalidate` |
| Avaliação, pagamento, admin | só online, com mensagem acolhedora |

---

## 8. Admin sem código

Rota `/admin` carregada sob demanda. A permissão vem de `user_roles` (`private.is_admin()` em todas as políticas de escrita de conteúdo).

| Tarefa | Tabela/recurso | Detalhe |
|---|---|---|
| Trilhas | `tracks` | título, descrição, capa, `planned_days`, publicação |
| Dias | `track_days` + `day_contents` | ordem, gratuito/pago, publicação e agendamento (`publish_at`) |
| Áudios | Storage `audios` | upload pelo SDK; a duração vai para `audio_duration_seconds` (lida pelo `<audio>` antes de salvar) |
| Avaliação | `assessment_questions` | texto, etapa, ordem, peso, nota invertida, ativa |
| Regras | `app_settings` | dias grátis, política de liberação, carência, limiar... |
| Convites e cortesias | `invite_codes`, `access_grants` | código do evento, validade, limite de usos |
| Planos | `plans` | preço (o banco não deixa ativar plano sem preço) |

O admin **não** lê diário, respostas da avaliação nem progresso individual. Métricas agregadas virão por RPC dedicada (pós-MVP).

---

## 9. Exclusão de conta (carência de 7 dias + retenção fiscal)

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuária
  participant App as PWA
  participant DB as Postgres
  participant EF as Edge process-account-deletions (cron diário)
  participant AS as Asaas
  participant AU as Supabase Auth Admin

  U->>App: Configurações → Excluir minha conta
  App->>DB: rpc request_account_deletion() → scheduled_for = agora + 7 dias
  App->>EF: POST cancel-subscription (sem novas cobranças, acesso até o fim do período)
  Note over U,App: Durante 7 dias: banner "exclusão agendada" + botão desistir<br/>(rpc cancel_account_deletion)
  EF->>DB: select pedidos vencidos, não cancelados, não concluídos
  loop para cada usuária
    EF->>DB: rpc prepare_account_deletion(user) → anonimiza os payloads em billing_events
    DB-->>EF: assinaturas ainda vivas a cancelar
    EF->>AS: DELETE /subscriptions/{id} (se houver)
    EF->>AU: auth.admin.deleteUser(user) → cascade no banco
    EF->>DB: rpc complete_account_deletion(user) → completed_at
  end
```

| Dado | Destino |
|---|---|
| Perfil, diário, respostas, avaliação, progresso, estatísticas, consentimentos, push, preferências | **apagados** (cascade) |
| `subscriptions`, `payments`, `billing_customers` | **mantidos com `user_id = NULL`** (obrigação fiscal; não identificam a pessoa no nosso banco) |
| Payload dos eventos do Asaas (nome, e-mail, CPF) | **anonimizado** na exclusão e, para todas, após 90 dias |
| `account_deletion_requests` | mantido (só o UUID e as datas) como prova do atendimento |

O passo é **seguro para repetir**: se o `deleteUser` falhar, a próxima execução repete o preparo (idempotente). `complete_account_deletion` recusa marcar como concluída enquanto a usuária ainda existir.

---

## 10. Matriz de RLS

| Tabela | Usuária (dona) | Outra usuária | Admin | service_role |
|---|---|---|---|---|
| `profiles` | lê; altera só `display_name`, `timezone` | — | lê | tudo |
| `user_roles` | lê os próprios | — | gerencia | tudo |
| `tracks`, `track_days` | lê os publicados | lê os publicados | escreve | tudo |
| `day_contents`, áudios (Storage) | lê **só com acesso ao dia** | — | escreve | tudo |
| `assessment_questions` | lê as ativas | lê as ativas | escreve | tudo |
| `assessment_attempts` / `_answers` | lê; responde só tentativa aberta | — | **não lê** | tudo |
| `user_day_progress`, `track_enrollments` | lê (escrita só via RPC) | — | — | tudo |
| `journal_entries` | lê, cria, edita, apaga (exceto respostas do dia) | — | **não lê** | tudo |
| `confidence_checkins` | lê, registra | — | — | tudo |
| `user_stats`, `user_active_dates` | lê | — | — | tudo |
| `consents` | lê, registra (append-only) | — | — | tudo |
| `account_deletion_requests` | lê (escrita via RPC) | — | — | tudo |
| `plans` | lê os ativos (anon também) | idem | escreve | tudo |
| `subscriptions`, `payments`, `billing_customers` | lê | — | lê | **escreve** |
| `billing_events`, `notification_log` | — | — | — | **exclusivo** |
| `invite_codes` | — (resgate via RPC) | — | gerencia | tudo |
| `access_grants` | lê | — | lê, concede cortesia | tudo |
| `notification_preferences`, `push_subscriptions` | gerencia | — | — | tudo |
| `app_settings` | lê | lê | altera | tudo |

**Padrões aplicados:**
- `(select auth.uid())` nas políticas, avaliado uma vez por consulta.
- Helpers `SECURITY DEFINER` com `search_path = ''`.
- Schema `private` fora da API.
- `revoke` da execução das funções internas.
- RPCs negadas ao `anon`.
- RPCs de serviço só para `service_role` (cenário T48).

---

## 11. Contrato das RPCs

**Usuária autenticada:**

| RPC | Retorno |
|---|---|
| `get_today()` | `{status, track_id, track_day_id, day_number, title, available_from, publish_at, granted_free, audio_completed, question_answered, activity_done, completed_today, pace_hint}` |
| `record_audio_progress(day, position_s)` | `{day_completed} + get_today()` |
| `mark_activity_done(day)` | `{day_completed} + get_today()` |
| `start_assessment()` | `uuid` da tentativa aberta (reaproveita se já existir) |
| `finish_assessment(attempt, confidence)` | `{recommended_stage, recommended_track_id, stage_scores}` |
| `start_track(track)` | `get_today()` |
| `get_entitlement()` | `{has_paid_access, free_days_total, free_days_granted, subscription_status, current_period_end, cancel_at_period_end, grant_ends_at}` |
| `redeem_invite(code)` | `{grant_ends_at}` |
| `request_account_deletion()` / `cancel_account_deletion()` | data agendada / void |

**Somente `service_role` (Edge Functions):** `ingest_billing_event`, `retry_billing_events`, `purge_billing_payloads`, `prepare_account_deletion`, `complete_account_deletion`.

**Views (`security_invoker`):** `v_evolution_summary` e `v_weekly_activity`.

**Erros de domínio** (o frontend traduz em `src/lib/errors.ts`):

| Erro | Origem |
|---|---|
| `not_authenticated` | sem JWT |
| `day_locked` | sem acesso ao dia |
| `day_not_unlocked` | dia ainda não liberado para ela |
| `track_locked` | trilha posterior à recomendada |
| `assessment_required` | trilha sem avaliação feita |
| `assessment_incomplete` | perguntas sem resposta |
| `invite_invalid` / `invite_already_used` | convite |
| `invalid_timezone` | fuso inválido no perfil |
| `immutable_journal_fields` | tentativa de mudar tipo/dono de uma entrada |

---

## 12. Edge Functions e rotinas agendadas

| Função | Gatilho | Responsabilidade |
|---|---|---|
| `create-subscription` | HTTP (JWT) | Cria cliente e assinatura no Asaas (CPF só lá), grava `subscriptions` pending, devolve `invoiceUrl` |
| `cancel-subscription` | HTTP (JWT) | Cancela no Asaas e marca `cancel_at_period_end`. O status final vem pelo webhook |
| `asaas-webhook` | HTTP (token Asaas) | Token + Zod → `ingest_billing_event` |
| `billing-retry` | pg_cron a cada 10 min | `retry_billing_events()` |
| `payment-reminders` | pg_cron diário ~10h BRT | Lembretes D-2 e no atraso (RN-09), registrados em `notification_log` |
| `daily-reminders` | pg_cron a cada 15 min | Lembrete no horário local escolhido (RN-11, regras a definir) |
| `process-account-deletions` | pg_cron diário ~03h BRT | §9 |
| `purge-billing-payloads` | pg_cron semanal | `purge_billing_payloads('90 days')` |

---

## 13. Decisões registradas

| # | Decisão | Motivo |
|---|---|---|
| D1 | Regras no banco (RPC + trigger), não no frontend | Impede burlar paywall e progresso; vale para web e app nativo |
| D2 | `granted_free` congelado na liberação | Mudar a quantidade de dias grátis não tira nada de ninguém e não exige recálculo |
| D3 | `track_days` (metadados) separado de `day_contents` (protegido) | O mapa da trilha é visível; pergunta, atividade e áudio só aparecem com acesso |
| D4 | Resposta da pergunta como entrada do diário | Ela vê tudo num lugar só, e a fila offline do diário cobre as respostas |
| D5 | Papéis em `user_roles` + `private.is_admin()` | A usuária não consegue se promover (T20) |
| D6 | `planned_days` por trilha | O conteúdo ainda está em produção, então a trilha não "termina" por falta de cadastro |
| D7 | Parâmetros em `app_settings` | O produto ajusta regras sem deploy |
| D8 | Assinatura derivada dos pagamentos (`refresh_subscription`) | Eventos fora de ordem e reentregas não corrompem o estado (T43–T47) |
| D9 | Processamento do webhook no banco, numa transação | Inserir o evento e aplicar o efeito é atômico; a lógica fica testável em SQL |
| D10 | Pedido de exclusão cancela a cobrança na hora (confirmado pelo produto, SPECS D-10) | Nenhuma cobrança durante a carência; se ela desistir, assina de novo |
| D11 | `vite-plugin-pwa` com `injectManifest` | Push, Background Sync e chave de cache própria exigem um SW customizado |
| D12 | Dados das RPCs persistidos pelo TanStack Query, não pelo SW | O Cache API não guarda `POST` |
