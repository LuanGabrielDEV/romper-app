# SPECS — Romper por Dentro

> PWA de evolução pessoal contínua para mulheres, pós-evento ROMPER.
> Meta: versão PWA **pronta para vendas até 31/12/2026**.
> Status: **Etapa 1 (regras) validada e Etapa 2 (arquitetura + schema/RLS) entregue em 27/11/2026.** Este documento é a fonte de verdade das regras. O *porquê* do produto está em `PRD.md`, o *como* em `ARCHITECTURE.md` e o schema em `supabase/migrations/`.

---

## 1. Produto em uma frase

Uma jornada diária guiada pelo **Método ROMPER**, com 4 trilhas progressivas:

| # | Trilha | Enum (`romper_stage`) |
|---|--------|-----------------------|
| 1 | Reconhecer | `reconhecer` |
| 2 | Romper | `romper` |
| 3 | Mudar a Relação | `mudar_relacao` |
| 4 | Partir para a Ação | `partir_acao` |

**Dia da jornada:** áudio de reflexão (2–4 min) → 1 pergunta de autoconhecimento → 1 atividade prática (5–10 min) → registro no diário → atualização do painel de evolução.

Stack fechada: React + Vite + Tailwind + vite-plugin-pwa · Supabase (Postgres + RLS, Auth, Storage, Edge Functions) · Asaas (assinatura PIX + cartão).

---

## 2. Regras de negócio confirmadas

### RN-01 · Acesso gratuito
- Os **7 primeiros dias da jornada** são gratuitos, **sem cartão**.
- A contagem é por **dia de conteúdo liberado**, não por dia de calendário: quem pausa não perde os dias grátis.
- O direito ao dia grátis é **decidido e congelado no momento em que o dia é liberado** (`user_day_progress.granted_free`). Mudar a configuração depois não tira dias já concedidos.
- Dias marcados como `free` pelo admin (`track_days.access_tier`) são gratuitos para todas, sempre.
- "Gratuito" dispensa pagamento, **não a ordem da jornada**: um dia `free` só abre quando ela chega nele (ARCHITECTURE §5.1). *(Confirmado em 27/11/2026, D-11.)*

### RN-02 · Fim do período grátis, cancelamento e inadimplência
- Sem acesso pago, os **dias pagos ficam bloqueados**, inclusive para ouvir de novo. Os dias grátis continuam acessíveis.
- **Diário, histórico de respostas e painel de evolução ficam sempre acessíveis**, porque são dados dela.
- **Cancelamento:** o acesso continua até o fim do período já pago (`current_period_end`).
- **Inadimplência:** 3 dias de tolerância depois do vencimento (`past_due_grace_days`), e então o conteúdo pago é bloqueado.

### RN-03 · Convite do evento ROMPER
- Código de convite (ex.: `ROMPER2026`) usado depois do cadastro, que concede **N dias de acesso pago por calendário** (ex.: 30).
- Cada usuária usa no máximo 1 convite. O código tem limite de usos e data de validade opcionais.
- O admin também pode conceder cortesia avulsa (`access_grants.source = 'admin'`).

### RN-04 · Dia concluído
O dia só é concluído com as **três etapas**:
1. **Áudio ouvido até pelo menos 80%** (`audio_completion_ratio`). Um dia sem áudio cadastrado conta essa etapa como cumprida.
2. **Pergunta respondida.** A resposta fica gravada no diário (`journal_entries.kind = 'reflection_answer'`), uma por dia, e pode ser editada depois.
3. **Atividade marcada como feita.**

> ✅ As três etapas são **independentes**: responder a pergunta **não** marca a atividade como feita. A atividade sempre tem confirmação própria. *(Confirmado em 27/11/2026, D-08.)*

### RN-05 · Liberação dos dias (regra mista)
- Ao concluir um dia, **o próximo é liberado na hora**, então ela pode fazer mais de um dia por dia.
- O app **recomenda um dia por vez**: depois do 1º dia concluído no dia, `get_today()` devolve `pace_hint = true` e a interface mostra um aviso acolhedor, **sem bloquear**.
- O "dia" segue o horário local dela (fuso do perfil, padrão `America/Sao_Paulo`), com **virada às 04h**. Concluir às 01h conta para o dia anterior.
- Alternativas configuráveis sem código (`app_settings`):
  - `unlock_policy = 'completion_and_calendar'`: libera ao concluir, mas só a partir da próxima virada do dia.
  - `max_days_per_local_day`: teto opcional de dias concluídos por dia local (padrão: sem teto).
- Não existe "atraso": se ela some por 5 dias, volta de onde parou.

### RN-06 · Agendamento de conteúdo (admin)
- O admin publica (`is_published`) e agenda (`publish_at`) cada dia. Essa é uma **trava geral**: um dia liberado para ela, mas ainda não publicado, aparece como "em breve" (`waiting_content`).
- Quando o próximo dia ainda não foi cadastrado, a jornada espera. Ao cadastrar, ele é liberado na próxima abertura do app (`ensure_frontier`).

### RN-07 · Trilhas
- **21 dias por trilha** por enquanto (`tracks.planned_days`, editável por trilha).
- As trilhas são **sequenciais**. Uma trilha só conta como concluída ao terminar o dia `planned_days`, mesmo que o conteúdo ainda esteja sendo cadastrado. Ao concluir, a próxima trilha é liberada automaticamente.
- Ela pode **começar por uma trilha anterior à recomendada**, mas nunca por uma posterior, a menos que já tenha chegado lá pela progressão. As trilhas anteriores ficam abertas para revisitar.

### RN-08 · Avaliação inicial
- As **perguntas são cadastradas pela administradora** no painel admin (texto, etapa, ordem, peso, nota invertida).
- Escala de 1 a 5 (1 = discordo totalmente, 5 = concordo totalmente). Com `reverse_scored = true`, 5 significa etapa pouco desenvolvida.
- Nota por etapa: `Σ(nota × peso) / Σ(5 × peso)`.
- **Recomendação:** a primeira etapa, na ordem do método, com nota **abaixo de 60%** (`assessment_threshold`). Se todas passarem, a recomendação é "Partir para a Ação".
- Todas as perguntas ativas são obrigatórias. A avaliação também registra a **confiança para agir (0 a 10)** como ponto de partida do painel.
- Ela pode refazer a avaliação, e cada tentativa fica guardada.

### RN-09 · Pagamento e assinatura
- **Gateway: Asaas.** Assinaturas criadas pela API oferecem **Pix Automático** por padrão, além de cartão ([Asaas: Pix Automático em assinaturas](https://docs.asaas.com/docs/oferta-automática-de-pix-automático-em-assinaturas-via-api)).
- **Checkout hospedado** pelo Asaas (fatura/link): nenhum dado de cartão passa pelo app.
- **O CPF é pedido no checkout e enviado só ao Asaas**, que exige esse dado. Não é guardado no nosso banco (minimização de dados, LGPD).
- **Lembretes de pagamento** por notificação e e-mail antes do vencimento e no atraso (o canal é definido na RN-11).
- **Valores:** ainda em definição. O plano `mensal` foi criado inativo e sem preço, e o banco impede ativar um plano sem preço.
- **Plano anual:** fica para depois do lançamento. ⚠️ O Asaas recusa assinatura **com desconto** quando o Pix Automático está ativo, então o anual "com desconto" deve ser um **preço próprio**, não um desconto ([Asaas: diferença entre Pix Automático e Assinaturas](https://docs.asaas.com/docs/diferença-entre-pix-automático-e-assinaturas)).
- Webhooks são **idempotentes** (`billing_events` com id único do evento) e autenticados pelo token do Asaas.

### RN-10 · Uso offline e proteção dos áudios
- A **tela "Hoje" funciona offline**: o áudio do dia (e o do próximo, se já liberado) é baixado quando ela abre o app. O app guarda no máximo **3 áudios**.
- O **diário pode ser escrito offline** e sincroniza quando a conexão volta. Cada entrada tem `client_id`, então reenviar não duplica. As respostas da pergunta também sincronizam assim.
- As telas de trilhas e evolução mostram a última versão salva, só para leitura. Pagamento, avaliação e admin exigem internet.
- **Os áudios ficam numa área privada de armazenamento**, com links temporários que só saem para quem tem acesso ao dia. **Risco de cópia aceito** até existir o app nativo.

### RN-11 · Login, notificações e e-mail — *a definir*
- A configuração fica para depois, por decisão do produto. O schema já está pronto: `push_subscriptions`, `notification_preferences` (opt-in, horário local), `notification_log` (no máximo 1 envio por tipo por dia) e `consents` para push.
- Para lembrar antes de entrar em produção: o login do Supabase precisa de um **serviço próprio de envio de e-mail** (SMTP), e o Web Push no iPhone só funciona com o PWA instalado na tela inicial (iOS 16.4 ou mais recente).

### RN-12 · LGPD e privacidade
- **Ninguém além dela lê o diário, nem o admin.** O bloqueio no banco (RLS) não tem exceção para admin. O mesmo vale para as respostas da avaliação. A equipe vê só métricas agregadas.
- O **consentimento é versionado** e só pode ser acrescentado, nunca alterado (`consents`). A versão vigente dos termos e da política fica em `app_settings`.
- **Exclusão de conta:**
  - Ela pede a exclusão e tem **7 dias para desistir**. A cobrança recorrente é **cancelada no momento do pedido** (nada é cobrado na carência, e o acesso pago segue até o fim do período). Se ela desistir, assina de novo. *(Confirmado em 27/11/2026, D-10.)*
  - Depois da carência, uma rotina agendada anonimiza os dados do gateway (nome, e-mail e CPF guardados no payload dos webhooks) e exclui a usuária do Auth.
  - Todos os dados pessoais são apagados em cascata.
  - Ficam guardados só os **registros fiscais** (assinaturas e pagamentos), anonimizados com `user_id = NULL`, por obrigação legal.
- A política de privacidade e os termos de uso **estão sendo escritos** e serão publicados antes das vendas.

---

## 3. Parâmetros editáveis sem código (`public.app_settings`)

| Parâmetro | Padrão | Regra |
|-----------|--------|-------|
| `free_journey_days` | 7 | RN-01 |
| `unlock_policy` | `completion` | RN-05 |
| `max_days_per_local_day` | `NULL` (sem teto) | RN-05 |
| `day_rollover_hour` | 4 | RN-05 |
| `audio_completion_ratio` | 0.80 | RN-04 |
| `assessment_threshold` | 0.60 | RN-08 |
| `past_due_grace_days` | 3 | RN-02 |
| `account_deletion_grace_days` | 7 | RN-12 |
| `default_planned_days` | 21 | RN-07 |
| `current_terms_version` / `current_privacy_version` | `pendente` | RN-12 |

---

## 4. Pendências (não bloqueiam o desenvolvimento)

| # | Pendência | Quem decide | Prazo (ver TASKS §3) |
|---|-----------|-------------|----------------|
| P1 | Preço do plano mensal | Produto | **11/12** (S3-02) |
| P2 | Total definitivo de dias por trilha | Conteúdo | **08/12** (S2-10) |
| P3 | Provedor de e-mail (SMTP) · depois: login com Google?, regras de push | Produto | **SMTP 12/12** (beta) · resto 17/12 |
| P4 | Textos de termos, privacidade e encarregado de dados (LGPD) | Jurídico/Produto | **provisório 12/12** · final 26/12 |
| P5 | Volume de conteúdo gravado (mínimo: 7 grátis + 21) | Conteúdo | **≥ 10 dias 13/12** · ≥ 28 dias 27/12 |
| P6 | Beta fechado com participantes do ROMPER (~15/12) | Produto | confirmar até 05/12 |
| P7 | Teto diário de dias: sem teto, ela pode concluir vários dias por dia e cancelar depois. Monitorar e, se preciso, ativar `max_days_per_local_day` | Produto | 22/12, com dados do beta |
| P9 | CNPJ e conta Asaas (produção + sandbox) e emissão de nota fiscal | Financeiro | **sandbox 10/12** · produção 15/12 |

---

### Decisões resolvidas

| # | Pergunta | Decisão | Data |
|---|----------|---------|------|
| D-08 (era P8) | Responder a pergunta marca a atividade como feita? | **Não.** Áudio, pergunta e atividade são etapas independentes (RN-04) | 27/11/2026 |
| D-10 (era P10) | Quando cancelar a cobrança de quem pede exclusão? | **Na hora do pedido**; o acesso pago segue até o fim do período (RN-12) | 27/11/2026 |
| D-11 (era P11) | Dias `free` abertos a qualquer momento? | **Não.** Seguem a ordem da jornada; "gratuito" só dispensa pagamento (RN-01) | 27/11/2026 |

---

## 5. Fora do escopo da v1 (31/12)

App nativo e DRM de áudio · plano anual · exportação dos dados (portabilidade) · gráficos avançados de evolução · comunidade/social · login por WhatsApp/SMS · testes A/B de paywall.

---

## 6. Critérios de aceite das regras (automatizados)

`supabase/tests/scenarios.sql` cobre as regras acima com **57 cenários** contra as migrations reais, num PostgreSQL 16 local. Para rodar: `supabase/tests/run_local.sh` (falha se algum cenário der falso, der erro ou sumir da saída).

| Testes | Regra |
|--------|-------|
| T01, T39–T40 | Criação automática de perfil e consentimento; exclusão com cascata e retenção fiscal (RN-12) |
| T05–T08 | Avaliação → recomendação → trilha permitida (RN-07, RN-08) |
| T09–T10, T24 | Conteúdo e áudios só para quem tem acesso ao dia (RN-10) |
| T11–T14 | Etapas do dia independentes (D-08), 80% do áudio, liberação imediata, aviso de ritmo, consistência (RN-04, RN-05) |
| T15–T17 | 7 dias grátis e paywall (RN-01) |
| T18–T21, T25 | O cliente não grava progresso, papel nem trilha atual direto |
| T22–T23, T26–T27 | Diário e avaliação privados, inclusive para o admin (RN-12) |
| T29–T35 | Assinatura, tolerância, cancelamento até o fim do período, histórico sempre acessível (RN-02) |
| T30, T36 | Agendamento do admin e política com calendário (RN-05, RN-06) |
| T37–T38 | Convite do evento (RN-03) |
| T41–T47 | Webhook idempotente: reentrega, evento fora de ordem, retry, cancelamento, estorno (RN-09) |
| T48–T49 | Usuária não chama as RPCs de serviço nem lê `billing_events` |
| T50–T53 | Exclusão: carência respeitada, anonimização do gateway, retenção fiscal, expurgo em 90 dias (RN-12) |
