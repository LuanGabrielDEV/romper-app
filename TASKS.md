# TASKS — Romper por Dentro

> **Etapa 4**: plano de execução de 27/11 a 31/12/2026.
> Fontes: `PRD.md` (marcos, épicos E1–E8) · `SPECS.md` (RN, P, D) · `ARCHITECTURE.md` (§ citados) · `DESIGN_SYSTEM.md` (DS §) · regras de sessão em `CLAUDE.md`.

---

## 0. Estado atual (atualize ao fim de cada sessão)

| Campo | Valor |
|---|---|
| **Sprint** | S1 · Base (27/11 → 03/12) |
| **Concluído** | Planejamento (Etapas 1–4 + Revisão 1 do design) · **S1-01** scaffold · **S1-02** CI · **S1-03** Tailwind/fontes/tokens · **S1-04** PWA · **S1-05** schema no Supabase (5 migrations, 60 cenários SQL) · **S1-07** cliente Supabase + env (Zod) · **S1-08** domínio + erros · **S1-09** rotas + barra inferior · **S1-10** componentes base · **S1-11** conta + consentimento · **S1-12** dados + cache por usuária · **S1-13** tela Hoje v0 + prova offline/logout no navegador · **S2-01** avaliação inicial e escolha da trilha (05/12) · **S1-14** `vercel.json` com CSP testada + deploy no Vercel (06/12) |
| **Em andamento** | **S1-06** seed: verificado localmente (S01–S09); falta `npm run db:seed` no Supabase · **migration `20261205000000`** (visitante lê versões legais, para o cadastro) aplicada só localmente: falta `npm run db:push` |
| **Próxima tarefa** | **S2-02** player de áudio: núcleo (TDD). A **S1-14** foi publicada (projeto Vercel `romper-por-dentro`, `docs/ops/deploy.md`): falta a checagem manual nos celulares e o securityheaders.com |
| **Bloqueios ativos** | Token do Supabase: revogar o colado no chat e salvar um novo como *Network secret* de `api.supabase.com` no ambiente `romper-app` (`docs/ops/supabase.md`) · Região do projeto de produção (`sa-east-1` recomendada) · P6 (confirmar beta) até 05/12 |
| **Decisões recentes** | D-08, D-10, D-11 (SPECS §4) · React 19 / TS 6 / ESLint 9 / Tailwind 4.3.5 (CLAUDE.md) |
| **Última sessão** | 06/12/2026 · resumo para a cliente + S1-14 publicada na branch `claude/romper-por-dentro-setup-2c2kat` |
---

## 1. Como executar cada tarefa (loop GSD)

1. **Ler** a tarefa e os § citados. Confirmar `Depende de` concluído.
2. **Teste primeiro (RED):**
   - regra de banco → cenário novo em `supabase/tests/scenarios.sql`;
   - lógica TS → `*.test.ts` (Vitest);
   - fluxo de usuária → `tests/e2e/*.spec.ts` (Playwright).
   - Ver o teste falhar pelo motivo certo.
3. **Implementar o mínimo (GREEN)**, depois **refatorar** com tudo verde.
4. **Verificar:** rodar exatamente os comandos do **Aceite**. Não seguir com nada vermelho. Bug → protocolo `13-systematic-debugging` (reproduzir → hipótese → instrumentar → corrigir na causa + teste de regressão).
5. **Revisar:** checklist `14-code-review-and-security` (§6) + Definição de pronto (§5).
6. **Commit atômico em pt-BR:** `feat(s1-01): cria scaffold Vite + React + TS estrito` (tipos: feat, fix, test, refactor, chore, docs).
7. **Atualizar** o §0 e marcar `[x]` na tarefa.

Convenções: 1 tarefa = 1 commit (ou poucos commits pequenos) · branch por sprint · uma tarefa nunca termina com teste pulado ou `any`.

---

## 2. Sprints

Legenda: **Arquivos** · **Fazer** · **Aceite** (verificável) · **Depende de**. Testes SQL = `npm run db:test` (`supabase/tests/run_local.sh`).

### S1 · Base — 27/11 → 03/12

**Meta:** app instalável com tokens aplicados, login com consentimento LGPD e tela "Hoje" funcionando ponta a ponta com conteúdo fictício.

#### [x] S1-01 · Scaffold Vite + React + TypeScript estrito
- **Arquivos:** `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `src/main.tsx`, `src/app/App.tsx`, `eslint.config.js`, `.prettierrc`, `.gitignore`, `.nvmrc`
- **Fazer:**
  - Vite + React 18 + TS com `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`;
  - ESLint com `@typescript-eslint/no-explicit-any: error`, `react-hooks`, `jsx-a11y`;
  - `lang="pt-BR"`; viewport sem `maximum-scale`;
  - scripts `dev`, `build`, `preview`, `typecheck`, `lint`, `test`, `test:e2e`, `db:test`, `db:types`.
- **Aceite:** `npm run typecheck && npm run lint && npm run build` passam; um arquivo com `any` faz o `lint` falhar.
- **Depende de:** —

#### [x] S1-02 · CI no GitHub Actions
- **Arquivos:** `.github/workflows/ci.yml`
- **Fazer:** jobs `lint`, `typecheck`, `test` (Vitest), `build` e `db` (serviço `postgres:16` + roles + `supabase/tests/run_local.sh`), com cache de npm.
- **Aceite:** PR da branch da sprint com todos os jobs verdes; `db` acusa falha ao quebrar um cenário de propósito (testar uma vez e reverter).
- **Depende de:** S1-01

#### [x] S1-03 · Tailwind v4 + fontes + tokens
- **Arquivos:** `vite.config.ts`, `src/main.tsx`, `src/styles/*` (já existem)
- **Fazer:**
  - `tailwindcss@4.3.5` + `@tailwindcss/vite` (verificações da Etapa 3 refeitas nesta versão);
  - `@fontsource/libre-caslon-text` (400, 400-italic, 700) + `@fontsource-variable/figtree`;
  - `lucide-react`;
  - rota de desenvolvimento `/dev/ui` (só com `import.meta.env.DEV`) reproduzindo `docs/design/amostra-etapa3.png`.
- **Aceite:**
  - Playwright `tests/e2e/design-tokens.spec.ts`: o fundo do `body` computa `rgb(246, 241, 234)` (canvas da Revisão 1), o `h1` usa "Libre Caslon Text" e `document.fonts` tem Figtree carregada;
  - o mesmo spec lê o CSS do `dist`: sem `bg-red-500`/`shadow-lg`/`font-sans` e sem `--x: var(--x)`;
  - a galeria não entra no build de produção.
- **Depende de:** S1-01

#### [x] S1-04 · PWA com `injectManifest`
- **Arquivos:** `vite.config.ts`, `src/sw/service-worker.ts`, `public/icons/*`, `public/manifest` (via plugin)
- **Fazer:**
  - `vite-plugin-pwa` com `strategies: 'injectManifest'`;
  - precache do shell;
  - manifest com `background_color`/`theme_color` `#FBF8F3`, `display: standalone`, ícones 192/512 + maskable + `apple-touch-icon`;
  - aviso de nova versão ("Uma versão nova está pronta · Atualizar").
- **Aceite:**
  - Playwright sobre `npm run preview`: `navigator.serviceWorker.ready` resolve;
  - o manifest tem `name`, `short_name`, `start_url`, `display`, ícones 192 e 512;
  - recarregar offline exibe o shell.
- **Depende de:** S1-03

#### [x] S1-05 · Projetos Supabase e migrations aplicadas
- **Arquivos:** `supabase/config.toml`, `.env.example`, `docs/ops/supabase.md`
- **Fazer:**
  - `supabase init` + `link` com o projeto **dev** (e **prod** criado, sem dados);
  - `supabase db push` das 2 migrations;
  - em Settings → API, expor **só** `public`;
  - extensões `pg_cron` e `pg_net` habilitadas (usadas na S3).
- **Aceite:**
  - `supabase migration list` mostra as 2 aplicadas no dev;
  - `curl` com a anon key em `/rest/v1/rpc/get_today` sem JWT devolve erro de permissão;
  - `npm run db:test` verde.
- **Depende de:** S1-01 · **Externo:** E-1

#### [~] S1-06 · `seed.sql` e áudios fictícios (local verificado; falta rodar `npm run db:seed` no Supabase, que depende do token como Network secret)
- **Arquivos:** `supabase/seed.sql`, `scripts/seed-audio.ts`, `supabase/seed-assets/*.mp3`
- **Fazer:**
  - 4 trilhas publicadas;
  - Reconhecer com 10 dias (dias 1–2 `free`, dia 10 agendado no futuro);
  - Romper com 3 dias;
  - 12 perguntas de avaliação (3 por etapa, 1 invertida);
  - plano `mensal` inativo;
  - convite `DEV-2026` (30 dias);
  - usuárias de teste (`ana@teste.local` comum, `admin@teste.local` admin);
  - 3 áudios curtos (silêncio + tom, 20–40 s) enviados ao bucket `audios` pelo script (idempotente).
- **Aceite:**
  - `supabase db reset` (local) ou script no dev roda 2× sem erro nem duplicata;
  - `npm run db:test` continua verde;
  - `select count(*) from track_days` = 13.
- **Depende de:** S1-05

#### [x] S1-07 · Tipos gerados, cliente Supabase e variáveis de ambiente
- **Arquivos:** `src/domain/database.types.ts` (gerado), `src/lib/supabase.ts`, `src/lib/env.ts`
- **Fazer:**
  - `npm run db:types` (`supabase gen types typescript --linked > src/domain/database.types.ts`);
  - cliente único tipado;
  - `env.ts` valida `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com Zod e falha com mensagem clara.
- **Aceite:**
  - `npm run typecheck` verde;
  - teste Vitest `env.test.ts`: variável ausente gera um erro com o nome da variável;
  - nenhum segredo de servidor no bundle (`grep -r service_role dist` vazio).
- **Depende de:** S1-05

#### [x] S1-08 · Domínio: `TodayStatus` e erros de domínio (TDD)
- **Arquivos:** `src/domain/today.ts`, `src/domain/entitlement.ts`, `src/lib/errors.ts` + `*.test.ts`
- **Fazer:**
  - union discriminada `TodayStatus` (6 status de ARCHITECTURE §5.2) com parser Zod da resposta de `get_today`;
  - `parseEntitlement`;
  - `toDomainError()` que mapeia `not_authenticated`, `day_locked`, `day_not_unlocked`, `track_locked`, `assessment_required`, `assessment_incomplete`, `invite_invalid`, `invite_already_used`, `invalid_timezone`, `immutable_journal_fields` e o erro genérico para `DomainError` com `code` + mensagem pt-BR sem culpa (DS §2.8).
- **Aceite:**
  - `npm test`: 1 teste por status (inclusive JSON inválido gerando erro tipado);
  - 1 teste por código de erro;
  - um código desconhecido gera a mensagem genérica acolhedora.
- **Depende de:** S1-07

#### [x] S1-09 · Shell do app, rotas e BottomNav
- **Arquivos:** `src/app/router.tsx`, `src/app/AppShell.tsx`, `src/app/BottomNav.tsx`, `src/features/*/index.tsx` (placeholders)
- **Fazer:**
  - rotas `/hoje` (padrão), `/trilhas`, `/diario`, `/evolucao`, `/entrar`, `/admin/*` (lazy, placeholder);
  - BottomNav conforme DS §4.6 (glass, 4 itens, pílula ativa, `aria-current`, escondida nas rotas da lista);
  - `pt-safe`/`pb-nav`.
- **Aceite:** Playwright `navigation.spec.ts` em 390×844:
  - navegação por Tab/Enter;
  - `aria-current="page"` correto;
  - cada item com caixa ≥ 44×44;
  - a nav some em `/entrar`;
  - screenshot anexado.
- **Depende de:** S1-03

#### [x] S1-10 · Componentes base (os que S1/S2 usam)
- **Arquivos:** `src/ui/{Button,IconButton,Card,Eyebrow,ProgressRing,ProgressBar,StreakDots,BarChart,StatTile,Fab,ArchFrame,Banner,Field,TextArea,Sheet,Dialog,Skeleton,EmptyState}.tsx` + `*.test.tsx`, `src/features/dev/UiGallery.tsx`, `tests/e2e/contrast.spec.ts`
- **Fazer:** implementar conforme DS §3, com variantes por prop tipada (`<Card tone="olive">`, sem `className` arbitrário para cor) e todos os estados (padrão, hover, foco, pressionado, desabilitado, carregando). Teste de contraste computado (texto × fundo real, inclusive extremos de gradiente) rodando na galeria.
- **Aceite:**
  - Vitest + Testing Library + `vitest-axe`: 0 violações em cada componente;
  - `Button` com `loading` tem `aria-busy` e mantém o rótulo;
  - `Sheet` prende o foco e fecha com Esc;
  - a galeria `/dev/ui` renderiza todos;
  - `contrast.spec.ts` sem reprovação na galeria.
- **Depende de:** S1-03

#### [x] S1-11 · Auth (e-mail e senha) + consentimento LGPD
- **Arquivos:** `src/features/auth/{SignUp,SignIn,ConsentGate,ResetPassword}.tsx`, `src/features/auth/useSession.ts`
- **Fazer:**
  - cadastro com nome, e-mail, senha e **2 checkboxes** de termos e privacidade, não pré-marcados, enviando `terms_version`/`privacy_version` de `app_settings` nos metadados;
  - login, logout e recuperação de senha;
  - `ConsentGate`: se a última versão aceita ≠ `current_*_version`, pede o aceite de novo (insert em `consents`);
  - mensagens de erro em pt-BR.
- **Aceite:** Playwright `auth.spec.ts`:
  - cadastro → linhas em `profiles` e em `consents` (verificadas por SQL com service role no teste);
  - senha errada mostra "E-mail ou senha não conferem";
  - trocar `current_terms_version` força o novo aceite.
- **Depende de:** S1-07, S1-10 · **Externo:** P4 (versão provisória basta)

#### [x] S1-12 · Dados: TanStack Query + persistência (testes de navegador do offline/logout na S1-13)
- **Arquivos:** `src/app/providers.tsx`, `src/lib/query.ts`, `src/features/today/useToday.ts`
- **Fazer:**
  - QueryClient com persistência em IndexedDB (`@tanstack/query-async-storage-persister` + `idb-keyval`), chaves centralizadas;
  - `useToday` chama `rpc('get_today')` e passa a resposta por `parseToday`;
  - logout limpa o cache persistido.
- **Aceite:**
  - Vitest: `useToday` com o cliente mockado na fronteira da rede devolve `TodayStatus` tipado;
  - Playwright: com a rede desligada após carregar, a tela Hoje reabre com os últimos dados;
  - após logout, o IndexedDB fica sem queries.
- **Depende de:** S1-08, S1-11

#### [x] S1-13 · Tela Hoje v0 (ponta a ponta, sem player avançado)
- **Arquivos:** `src/features/today/{TodayScreen,DayHeader,QuestionCard,ActivityCard,PaceHint}.tsx`
- **Fazer:**
  - layout DS §4.1 (saudação, card de progresso com anel, card do áudio `tone-olive`, pergunta `tone-sand`, atividade `tone-clay`) com `<audio>` nativo provisório que chama `record_audio_progress` a cada 15 s e no fim;
  - resposta via insert em `journal_entries` (`reflection_answer`, `client_id`);
  - `mark_activity_done`;
  - as 3 etapas independentes (D-08);
  - `pace_hint` sem bloquear;
  - estado `paywall` com placeholder.
- **Aceite:** Playwright `today.spec.ts` com a usuária do seed:
  - conclui o dia 1 pela interface → aparece o dia 2 com `pace_hint`;
  - responder **não** marca a atividade;
  - screenshot em 390×844.
- **Feito (05/12):** `today.spec.ts` roda com o Supabase **simulado na rede** (o CI nunca fala com o banco real); o mesmo fluxo contra o banco de verdade está nos cenários T11–T13 e **T58** (upsert da resposta com `client_id`, como o app faz). Prints e contraste AA da tela real em `today.spec.ts` (dia, pergunta, celebração, aguardando). Rodar com a usuária do seed no dev fica para depois do `db:seed` remoto.
- **Depende de:** S1-06, S1-12, S1-10

#### [~] S1-14 · Deploy de preview (publicado em 06/12; falta a checagem manual de instalação no iPhone/Android e a nota do securityheaders.com)
- **Arquivos:** `vercel.json` (headers, rewrites SPA), `docs/ops/deploy.md`
- **Fazer:**
  - deploy da branch no Vercel com as variáveis do dev;
  - headers de segurança: CSP com `connect-src` para o Supabase, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`;
  - `Cache-Control` correto para o `sw.js`.
- **Aceite:**
  - URL de preview instala como app no iPhone (Safari → Adicionar à Tela de Início) e no Android (checagem manual registrada no PR);
  - securityheaders.com nota ≥ A.
- **Depende de:** S1-04, S1-13 · **Externo:** E-2

> **Portão S1 (03/12):** todos os aceites verdes no CI · demo gravada do fluxo cadastro → Hoje → dia concluído · §0 atualizado.

---

### S2 · Jornada completa — 04/12 → 10/12

**Meta:** a jornada inteira funcionando, inclusive offline, pronta para o beta.

#### [x] S2-01 · Avaliação inicial e escolha da trilha
- **Arquivos:** `src/features/onboarding/{Welcome,AssessmentFlow,LikertScale,ConfidenceScale,AssessmentResult}.tsx`, `useAssessment.ts`
- **Fazer:**
  - DS §4.8: 1 pergunta por tela, escala 1–5, "3 de 12", voltar;
  - respostas via upsert em `assessment_answers`;
  - `finish_assessment` com a confiança 0–10;
  - resultado com `start_track`; opção "começar por outra" (só trilhas anteriores);
  - retomar uma tentativa aberta.
- **Aceite:**
  - Playwright `assessment.spec.ts`: respostas do seed geram a recomendação "Reconhecer"; a opção de trilha posterior não aparece;
  - Vitest: `LikertScale` e `ConfidenceScale` funcionam pelas setas do teclado (radiogroup);
  - SQL T05–T08 verdes.
- **Feito (05/12):** `OnboardingPage` + `Welcome`, `AssessmentFlow` (pergunta e confiança), `AssessmentResult`; escala comum `src/ui/RadioScale.tsx`. `assessment.spec.ts` roda com o Supabase simulado, que repete o cálculo de `finish_assessment` (T06/S06 provam o cálculo real). Também: 360×800 sem rolagem lateral. **Textos do "porquê" de cada trilha são provisórios**: revisar com a cliente.
- **Depende de:** S1-13

#### [ ] S2-02 · Player de áudio: núcleo (TDD)
- **Arquivos:** `src/features/today/player/{usePlayer.ts,playerMachine.ts,AudioCard.tsx,ImmersivePlayer.tsx,Waveform.tsx}` + testes
- **Fazer:**
  - máquina de estados `idle | loading | ready | playing | paused | ended | error`;
  - ±15 s;
  - `Waveform` como barra de busca (`role="slider"`, setas ±5 s, `aria-valuetext` por extenso);
  - URL assinada (`createSignedUrl`, 1 h) renovada ao expirar;
  - AudioCard `tone-olive` + **player imersivo** `tone-cocoa` com anéis e monograma, aberto com transição de expansão (`06-transitions-dev`) e fechado arrastando para baixo (DS §3, §4.1).
- **Aceite:**
  - Vitest: transições da máquina, inclusive erro de rede → `error` com "Tentar de novo";
  - ±15 s respeita 0 e a duração;
  - `vitest-axe` com 0 violações.
- **Depende de:** S1-13

#### [ ] S2-03 · Media Session e envio de progresso
- **Arquivos:** `src/features/today/player/mediaSession.ts`, `progressReporter.ts`
- **Fazer:**
  - metadados (título, "Romper por Dentro", trilha, capa);
  - handlers play, pause, seekbackward/seekforward (15 s), seekto;
  - `setPositionState` com throttle de 1 s;
  - progresso a cada 15 s, ao pausar e no fim, via outbox (S2-05);
  - anúncio "Áudio concluído" ao chegar a 80%.
- **Aceite:**
  - Vitest com `navigator.mediaSession` simulado: handlers registrados e removidos ao desmontar;
  - o reporter não envia mais de 1 vez a cada 15 s;
  - checagem manual registrada no PR: controles na tela de bloqueio do iPhone e do Android.
- **Depende de:** S2-02, S2-05

#### [ ] S2-04 · Cache de áudio no Service Worker (LRU 3)
- **Arquivos:** `src/sw/service-worker.ts`, `src/offline/audio-cache.ts` + teste
- **Fazer:**
  - rota Workbox para o bucket `audios`: `CacheFirst` + `RangeRequestsPlugin`, `cacheKeyWillBeUsed` sem o `token`, `ExpirationPlugin({ maxEntries: 3 })`;
  - pré-carregar o dia atual e o próximo liberado;
  - limpar no logout e na exclusão de conta.
- **Aceite:**
  - Vitest: normalização da chave (duas URLs assinadas diferentes geram a mesma chave);
  - Playwright `offline-audio.spec.ts` (build de preview): áudio do dia toca com `context.setOffline(true)`;
  - após 4 áudios, o mais antigo sai do cache;
  - após logout, `caches.keys()` sem o cache de áudio.
- **Depende de:** S2-02, S1-04

#### [ ] S2-05 · Outbox offline (TDD)
- **Arquivos:** `src/offline/{outbox.ts,sync.ts,types.ts}` + testes
- **Fazer:**
  - fila no IndexedDB com operações `journal_upsert` (`onConflict: user_id,client_id`), `audio_progress`, `activity_done`;
  - FIFO por dia; backoff de 1 s a 5 min;
  - erro 4xx de regra não entra em loop;
  - `day_locked`/`day_not_unlocked` numa resposta do dia → regrava como `free` com título "Resposta do dia N" (ARCHITECTURE §7.1);
  - replay em `online`, `visibilitychange` e Background Sync quando houver.
- **Aceite:** Vitest com `fake-indexeddb`:
  - ordem preservada;
  - reenvio idempotente (2 replays = 1 linha);
  - backoff correto;
  - o fallback do `day_locked` preserva o texto.
- **Depende de:** S1-12

#### [ ] S2-06 · Hoje completo: etapas pela outbox, celebração e estados
- **Arquivos:** `src/features/today/*`, `src/features/today/Celebration.tsx`
- **Fazer:**
  - trocar o `<audio>` provisório pelo AudioCard;
  - pergunta e atividade passam pela outbox;
  - sheet de celebração;
  - estados `waiting_calendar`, `waiting_content`, `needs_assessment`, `journey_completed` (tabela DS §4.1);
  - indicador de sincronização.
- **Aceite:** Playwright `today-offline.spec.ts`:
  - offline: ouvir (cache) + responder + marcar atividade;
  - online: o dia fica concluído e o dia seguinte aparece;
  - cada status renderiza com o seed ajustado;
  - screenshots dos 5 estados.
- **Depende de:** S2-03, S2-04, S2-05

#### [ ] S2-07 · Diário privado
- **Arquivos:** `src/features/journal/{JournalScreen,JournalList,JournalEditor,PrivacyBand,SyncStatus}.tsx`, `useJournal.ts`
- **Fazer:**
  - DS §4.3: chips de filtro;
  - lista com `divide-hairline` e paginação por cursor (`created_at`);
  - editor de tela cheia com salvamento automático (debounce) via outbox;
  - excluir só tipos permitidos, com diálogo;
  - faixa de privacidade;
  - estado vazio.
- **Aceite:**
  - Playwright `journal.spec.ts`: criar offline → aparece com "Sem internet…" → online → "Salvo";
  - resposta do dia sem botão de excluir;
  - SQL T22/T26 verdes (isolamento e admin sem acesso).
- **Depende de:** S2-05

#### [ ] S2-08 · Trilhas: mapa e linha do tempo
- **Arquivos:** `src/features/tracks/{TracksScreen,TrackCard,TrackTimeline,DayNode}.tsx`
- **Fazer:**
  - 4 cards (DS §4.2);
  - linha do tempo com os 6 estados de dia, a partir de `user_day_progress` + `track_days` (RLS já filtra);
  - "Revisitar" só para trilhas anteriores ou iguais à recomendada (`start_track`).
- **Aceite:**
  - Playwright `tracks.spec.ts`: estados concluído, hoje, bloqueado e em breve corretos para a usuária do seed;
  - tocar em trilha futura não navega e mostra "Abre ao concluir…";
  - cada nó tem ≥ 44 px.
- **Depende de:** S1-13

#### [ ] S2-09 · Convite do evento + direito de acesso
- **Arquivos:** `src/features/paywall/{RedeemInviteSheet,useEntitlement}.ts(x)`
- **Fazer:**
  - sheet "Tenho um código do evento" (maiúsculas automáticas, `redeem_invite`, sucesso em banda oliva, erros `invite_invalid`/`invite_already_used`);
  - `useEntitlement` com `get_entitlement`;
  - acesso também nas Configurações e no cadastro, pelo link do convite `?convite=CODIGO`.
- **Aceite:**
  - Playwright: o link com `?convite=DEV-2026` resgata após o cadastro e libera o dia pago;
  - um código esgotado mostra a mensagem acolhedora;
  - SQL T37–T38 verdes.
- **Depende de:** S1-11, S1-12

#### [ ] S2-10 · Importador de conteúdo para o beta (mitiga o admin só na S4)
- **Arquivos:** `scripts/import-content.ts`, `content/README.md`, `content/exemplo.json`
- **Fazer:**
  - CLI com service role (rodado só na máquina da equipe) que lê JSON/CSV (trilha, dia, título, pergunta, atividade, minutos, gratuito, `publish_at`, arquivo de áudio);
  - valida com Zod, sobe o áudio, lê a duração e faz upsert por `(track_id, day_number)`;
  - `--dry-run` mostra o que mudaria.
- **Aceite:**
  - importar `exemplo.json` 2× não gera duplicatas;
  - `--dry-run` não grava nada;
  - um erro de validação aponta linha e campo.
- **Depende de:** S1-06 · **Externo:** P2, P5

#### [ ] S2-11 · Prontidão para o beta
- **Arquivos:** `src/features/settings/SettingsScreen.tsx` (mínima), `docs/ops/beta.md`
- **Fazer:**
  - Configurações mínimas: nome, fuso, versão do app, "Enviar feedback" (WhatsApp/form), links legais, sair;
  - captura de erro global (Error Boundary com tela acolhedora + log **sem PII**);
  - procedimento manual de exclusão de conta para o beta (até a S4-08).
- **Aceite:**
  - Playwright: um erro forçado mostra a tela "Algo saiu do lugar…" com "Tentar de novo";
  - `docs/ops/beta.md` com convite, contas, roteiro de teste e canal de feedback.
- **Depende de:** S2-06

> **Portão S2 (10/12):** jornada completa no CI (avaliação → 2 dias → diário offline → trilhas) · revisão `14` da sprint sem `[CRITICAL]` aberto.

### ★ Marco · Beta fechado — 15/12

#### [ ] B-01 · Ambiente de produção pronto para o beta
- **Fazer:**
  - migrations no **prod**;
  - SMTP próprio no Supabase Auth (P3);
  - templates de e-mail em pt-BR;
  - deploy de produção;
  - textos legais provisórios publicados (P4) e `current_*_version` atualizados.
- **Aceite:** cadastro real em produção recebe o e-mail de confirmação em < 1 min; `npm run db:test` verde contra o schema de prod (dump).

#### [ ] B-02 · Conteúdo e convites do beta
- **Fazer:**
  - ≥ 10 dias reais de Reconhecer importados (S2-10);
  - convite `ROMPER-BETA` com `max_uses = 25` e `grant_days` definido pelo produto.
- **Aceite:** consulta de conferência (`docs/ops/beta.md`) mostra ≥ 10 dias publicados com áudio e duração; o convite resgata em produção com uma conta da equipe.

#### [ ] B-03 · Teste em aparelhos reais e convite enviado
- **Aceite:**
  - roteiro do `beta.md` executado em 1 iPhone (iOS ≥ 16.4) e 1 Android, com evidências no PR;
  - convites enviados a ~20 participantes em 15/12.
- **Depende de:** B-01, B-02 · **Externo:** P6

---

### S3 · Monetização — 11/12 → 17/12

**Meta:** assinar, pagar e ter o acesso liberado sozinho pelo webhook. Um pagamento real validado.

#### [ ] S3-01 · Base das Edge Functions
- **Arquivos:** `supabase/functions/_shared/{cors.ts,admin-client.ts,auth.ts,asaas.ts,schemas.ts,http.ts}` + `*_test.ts`
- **Fazer:**
  - cliente Asaas tipado (base URL sandbox/produção por env, timeout, retry só em GET);
  - schemas Zod de cliente, assinatura e eventos;
  - `auth.ts` extrai a usuária do JWT;
  - respostas de erro padronizadas;
  - segredos só via `Deno.env`.
- **Aceite:** `deno test supabase/functions` verde, com `fetch` mockado na fronteira (erro do Asaas vira erro de domínio, timeout tratado).
- **Depende de:** S1-05 · **Externo:** P9 (conta sandbox)

#### [ ] S3-02 · `create-subscription`
- **Arquivos:** `supabase/functions/create-subscription/index.ts` + teste
- **Fazer:**
  - JWT obrigatório;
  - valida o CPF (dígitos verificadores) **sem gravar** no nosso banco;
  - busca ou cria o cliente no Asaas e grava `billing_customers`;
  - reaproveita assinatura `pending` existente;
  - cria a assinatura (Pix Automático + cartão, ciclo do plano ativo), grava `subscriptions` pending e devolve `invoiceUrl`.
- **Aceite:**
  - `deno test`: CPF inválido → 422 com mensagem pt-BR;
  - 2 chamadas seguidas = 1 assinatura;
  - o log não contém CPF (asserção no teste).
- **Depende de:** S3-01 · **Externo:** P1 (preço no plano)

#### [ ] S3-03 · `asaas-webhook`
- **Arquivos:** `supabase/functions/asaas-webhook/index.ts` + teste
- **Fazer:**
  - token `asaas-access-token` comparado em tempo constante;
  - Zod no corpo;
  - `rpc('ingest_billing_event')`;
  - 200 para processed/ignored/duplicate/failed; 401 para token inválido; 5xx só se o banco cair.
- **Aceite:**
  - `deno test`: token errado → 401 sem tocar no banco;
  - o mesmo evento 2× → 200 e `duplicate`;
  - SQL T41–T48 verdes.
- **Depende de:** S3-01

#### [ ] S3-04 · `cancel-subscription` e rotinas agendadas de cobrança
- **Arquivos:** `supabase/functions/{cancel-subscription,billing-retry}/index.ts`, `supabase/migrations/2026121*_cron_billing.sql`
- **Fazer:**
  - cancelar (DELETE no Asaas + `cancel_at_period_end`);
  - `pg_cron` a cada 10 min chamando `billing-retry` (pg_net + segredo no Vault);
  - expurgo semanal (`purge_billing_payloads`).
- **Aceite:**
  - `select jobname, schedule from cron.job` lista os 2 jobs;
  - teste: cancelar 2× é idempotente;
  - cenário SQL novo para o job de expurgo.
- **Depende de:** S3-03

#### [ ] S3-05 · Paywall, CPF e retorno do checkout
- **Arquivos:** `src/features/paywall/{PaywallScreen,CpfSheet,CheckoutReturn,BillingBanner}.tsx`
- **Fazer:**
  - DS §4.5 completo: o arco + o que ela já fez + o plano + a ação principal;
  - sheet de CPF com máscara e validação local;
  - redireciona para a `invoiceUrl`;
  - tela "Confirmando seu pagamento…" consultando `get_entitlement` por até 60 s;
  - faixas de `past_due` e de cancelada.
- **Aceite:**
  - Playwright `paywall.spec.ts` com a Edge Function mockada: 8º dia → paywall → CPF inválido bloqueia → válido redireciona;
  - o retorno com acesso liberado mostra a celebração;
  - o microcopy confere com DS §2.8.
- **Depende de:** S3-02, S2-09

#### [ ] S3-06 · Ponta a ponta no sandbox do Asaas
- **Arquivos:** `docs/ops/asaas.md`, nova migration se o mapeamento divergir
- **Fazer:**
  - webhook do sandbox apontando para a função do dev;
  - fluxos PIX (Pix Automático) e cartão: criar → pagar → liberar; vencer → `past_due`; cancelar; estornar;
  - comparar os nomes reais de eventos e status com `private.asaas_payment_status`.
- **Aceite:**
  - checklist do `asaas.md` com evidências (ids dos eventos);
  - divergência → migration nova + cenário SQL;
  - `billing_events` sem `error` pendente.
- **Depende de:** S3-04, S3-05

#### [ ] S3-07 · Um pagamento real em produção
- **Fazer:**
  - webhook de produção configurado;
  - plano ativo com preço;
  - 1 assinatura real (equipe) → acesso liberado → cancelamento → estorno no painel do Asaas.
- **Aceite:** `subscriptions`/`payments` de prod refletem cada passo; `billing_events` processados; registro no `asaas.md`.
- **Depende de:** S3-06 · **Externo:** P1, P9

#### [ ] S3-08 · Correções do beta (reserva da sprint)
- **Fazer:** triagem diária do feedback (bug → `13-systematic-debugging` + teste de regressão). Até 1 dia de trabalho.
- **Aceite:** nenhum bug `[CRITICAL]` do beta aberto ao fim da S3.

> **Portão S3 (17/12):** pagamento real confirmado · revisão `14` focada em pagamentos e webhook (segredos, CPF, idempotência) sem achados críticos.

---

### S4 · Autonomia e retenção — 18/12 → 24/12

**Meta:** a administradora opera sozinha; evolução, lembretes e exclusão de conta no ar.

#### [ ] S4-01 · Admin: shell e proteção
- **Arquivos:** `src/features/admin/{AdminLayout,AdminGuard,AdminNav}.tsx`
- **Fazer:** rota lazy; guard por `user_roles` (servidor continua sendo a barreira via RLS); layout DS §4.7 (`max-w-admin`, barra lateral); rodapé de privacidade.
- **Aceite:**
  - Playwright: usuária comum em `/admin` → redireciona para `/hoje`;
  - o bundle principal não inclui o código do admin (checar o chunk);
  - a admin vê o menu.
- **Depende de:** S1-09

#### [ ] S4-02 · Admin: trilhas e dias, publicação e agendamento
- **Arquivos:** `src/features/admin/content/{TracksAdmin,DaysTable,DayEditor,DayPreview}.tsx`
- **Fazer:**
  - CRUD de trilhas (planned_days, publicação) e de dias (gratuito/pago, chips de status);
  - `publish_at` sempre em horário de Brasília com texto explícito;
  - prévia "como ela vê" usando os componentes reais da tela Hoje;
  - despublicar com contagem de impacto.
- **Aceite:** Playwright `admin-content.spec.ts`:
  - criar dia agendado → a usuária vê "Em breve" → passar a data no banco → a usuária vê o dia;
  - 22/12 às 04h00 BRT salvo = `2026-12-22T07:00:00Z` (teste unitário da conversão).
- **Depende de:** S4-01

#### [ ] S4-03 · Admin: upload de áudio
- **Arquivos:** `src/features/admin/content/AudioUpload.tsx`
- **Fazer:**
  - arrastar e soltar;
  - tipos permitidos pelo bucket;
  - duração lida no navegador antes de salvar;
  - barra de envio;
  - player de conferência;
  - aviso (não bloqueante) se passar de 4 min.
- **Aceite:**
  - Playwright: enviar mp3 → `day_contents.audio_path` e `audio_duration_seconds` preenchidos;
  - um arquivo não-áudio é recusado com mensagem clara.
- **Depende de:** S4-02

#### [ ] S4-04 · Admin: avaliação, regras, convites e planos
- **Arquivos:** `src/features/admin/{AssessmentAdmin,SettingsAdmin,InvitesAdmin,PlansAdmin}.tsx`
- **Fazer:**
  - CRUD de perguntas (etapa, ordem, peso, invertida, ativa);
  - formulário do `app_settings` com explicação por campo + RN + confirmação;
  - convites (código, dias, limite, validade, usos);
  - planos (preço; ativar sem preço mostra o erro do banco traduzido).
- **Aceite:**
  - Playwright: mudar `free_journey_days` reflete no `get_entitlement` de uma nova usuária;
  - a admin **não** encontra diário nem respostas em nenhuma tela (SQL T26–T27 verdes).
- **Depende de:** S4-01

#### [ ] S4-05 · Evolução
- **Arquivos:** `src/features/evolution/{EvolutionScreen,StreakHero,WeeklyBars,WinsActions,ConfidenceCard,ConfidenceSheet}.tsx`
- **Fazer:**
  - DS §4.4 com `v_evolution_summary` e `v_weekly_activity`;
  - sequência 0 → total de dias como número principal;
  - barras com `<table class="sr-only">`;
  - check-in 0–10 (insert em `confidence_checkins`).
- **Aceite:**
  - Vitest: `StreakHero` nunca mostra "0" grande;
  - Playwright: check-in 7 → "Hoje: 7" e a sparkline atualizada;
  - `vitest-axe` com 0 violações.
- **Depende de:** S2-06

#### [ ] S4-06 · Notificações push e lembretes
- **Arquivos:** `src/features/settings/NotificationSettings.tsx`, `src/sw/service-worker.ts` (push/notificationclick), `supabase/functions/daily-reminders/index.ts`, migration do cron, `src/features/onboarding/InstallGuideIOS.tsx`
- **Fazer:**
  - chaves VAPID nos segredos;
  - pedido de permissão só depois do 1º dia concluído;
  - grava `push_subscriptions` + `consents(push_notifications)`;
  - horário local escolhido;
  - função a cada 15 min com dedupe em `notification_log`, removendo endpoints 404/410;
  - guia de instalação no iOS;
  - textos acolhedores.
- **Aceite:**
  - `deno test`: 2 execuções na mesma janela = 1 envio;
  - endpoint 410 é removido;
  - checagem manual: notificação recebida no Android e no iPhone instalado.
- **Depende de:** S1-04 · **Externo:** P3

#### [ ] S4-07 · Lembretes de pagamento
- **Arquivos:** `supabase/functions/payment-reminders/index.ts`, migration do cron
- **Fazer:** D-2 do vencimento e no atraso, pelo canal definido em P3; respeita `payment_reminders_enabled`; dedupe por `notification_log`.
- **Aceite:** `deno test` com faturas simuladas: D-2 e atraso disparam 1× cada; a preferência desligada não dispara.
- **Depende de:** S4-06, S3-06

#### [ ] S4-08 · Exclusão de conta (carência de 7 dias)
- **Arquivos:** `src/features/settings/DeleteAccount.tsx`, `supabase/functions/process-account-deletions/index.ts`, migration do cron
- **Fazer:**
  - fluxo DS §2.8: explica o que acontece e o prazo;
  - `request_account_deletion` + `cancel-subscription` na hora (D-10);
  - faixa "exclusão agendada" + "Manter minha conta";
  - função diária: `prepare` → cancelar no Asaas → `auth.admin.deleteUser` → `complete`;
  - limpar caches locais.
- **Aceite:**
  - Playwright: pedir → faixa → desistir → faixa some;
  - `deno test`: falha no `deleteUser` → a próxima execução conclui (idempotente);
  - SQL T49–T53 verdes.
- **Depende de:** S3-04

#### [ ] S4-09 · Configurações completas
- **Arquivos:** `src/features/settings/*`
- **Fazer:** nome, fuso (lista `America/*`, validada no banco), notificações, assinatura (status, fatura, cancelar), convite, termos/privacidade, sair, excluir conta.
- **Aceite:** Playwright `settings.spec.ts` cobre cada item; um fuso inválido mostra a mensagem de `invalid_timezone` traduzida.
- **Depende de:** S4-06, S4-08

> **Portão S4 (24/12):** a administradora cadastra 1 dia completo sozinha (sessão observada) · revisão `14` de admin + push + exclusão.

---

### S5 · Polimento e lançamento — 26/12 → 31/12 (25/12 feriado)

**Meta:** lançar com conteúdo, textos legais, acessibilidade, segurança e operação conferidos.

#### [ ] S5-01 · Correções pós-beta (time-box: 2 dias)
- **Aceite:** lista do beta triada em `docs/ops/beta.md`; todo bug corrigido tem teste de regressão; nada `[CRITICAL]`/`[BUG]` aberto.

#### [ ] S5-02 · Textos legais definitivos e novo aceite
- **Fazer:** publicar termos e política finais (P4); atualizar `current_terms_version`/`current_privacy_version`.
- **Aceite:** Playwright: conta antiga é levada ao `ConsentGate` e aceita a nova versão; `consents` registra a versão nova.
- **Externo:** P4

#### [ ] S5-03 · Conferência do conteúdo mínimo
- **Fazer:** `scripts/check-content.sql` lista dias publicados com áudio e duração.
- **Aceite:** ≥ 28 dias publicados (7 grátis + 21), sem `audio_path` nulo onde há áudio previsto; as 4 trilhas com títulos e subtítulos finais.
- **Externo:** P2, P5

#### [ ] S5-04 · Acessibilidade e performance
- **Aceite:**
  - `@axe-core/playwright` em todas as rotas com 0 violações sérias/críticas;
  - roteiro manual com VoiceOver (iOS) e TalkBack registrado;
  - zoom de 200% sem cortes;
  - Lighthouse mobile em `/hoje`: LCP ≤ 2,5 s e JS inicial ≤ 200 KB gzip (PRD §8).

#### [ ] S5-05 · Revisão de segurança final (`14-code-review-and-security`)
- **Aceite:** relatório em `docs/ops/security-review.md` com cada item OK ou corrigido:
  - RLS em 27/27 tabelas (consulta em `pg_class`/`pg_policies`);
  - schema `private` fora da API;
  - nenhum segredo no bundle;
  - CSP e headers;
  - `npm audit` sem alto/crítico;
  - logs sem PII;
  - webhook com token;
  - CORS restrito ao domínio.

#### [ ] S5-06 · Checklist de produção
- **Aceite:** `docs/ops/go-live.md` marcado:
  - backups/PITR ativos;
  - jobs de cron listados;
  - webhook de produção do Asaas;
  - SMTP;
  - domínio + HTTPS;
  - plano ativo com preço;
  - monitoramento de erros;
  - plano de rollback (deploy anterior + migrations só aditivas);
  - contato de suporte.

#### [ ] S5-07 · Lançamento
- **Aceite:**
  - tag `v1.0.0`;
  - deploy de produção em **30/12** (31/12 fica de reserva);
  - teste de fumaça pós-deploy (cadastro → avaliação → dia 1 → paywall) em produção;
  - §0 atualizado com "Lançado".

---

## 3. Bloqueios e pendências externas

| # | Pendência (SPECS §4) | Bloqueia | **Precisa estar resolvida até** |
|---|---|---|---|
| ~~**E-1**~~ | ~~Projetos Supabase dev e prod criados~~ **Resolvida em 27/11** (confirmar se há 2 projetos, dev e prod, e o plano com backups) | S1-05 | ✓ |
| **E-2** | Hospedagem (Vercel) e domínio do app | S1-14, B-01 | **02/12** (domínio final até 12/12) |
| **P6** | Confirmar o beta fechado (~20 participantes, data 15/12) | B-03 | **05/12** |
| **P2** | Total definitivo de dias por trilha | S2-10, S5-03 | **08/12** (21 assumido até lá) |
| **P3** | Provedor de e-mail (SMTP) | B-01 (confirmação de conta no beta) | **⚠ 12/12** |
| **P3** | Login com Google? Regras de push e lembretes | S4-06, S4-07 | **17/12** |
| **P4** | Termos e política provisórios para o beta | S1-11 (versão), B-01 | **⚠ 12/12** |
| **P4** | Termos e política definitivos + encarregado de dados | S5-02 | **26/12** |
| **P5** | Conteúdo gravado: ≥ 10 dias para o beta | B-02 | **13/12** |
| **P5** | Conteúdo gravado: ≥ 28 dias para o lançamento | S5-03 | **27/12** |
| **P9** | Conta Asaas **sandbox** | S3-01 | **10/12** |
| **P9** | CNPJ + conta Asaas **produção** + nota fiscal | S3-07 | **15/12** |
| **P1** | Preço do plano mensal | S3-02, S3-07 | **11/12** |
| **P7** | Teto diário de dias (ativar ou não `max_days_per_local_day`) | — (configurável) | **22/12**, com dados do beta |

**Resolvidas:** P8 → D-08 · P10 → D-10 · P11 → D-11.

⚠ **Atenção:** P3 (e-mail) e P4 (texto provisório) foram **adiantadas** em relação ao PRD. Sem elas, as participantes do beta não recebem o e-mail de confirmação e não há texto para consentir no cadastro.

---

## 4. Caminho crítico e reservas

```
S1-01 → S1-05 → S1-07 → S1-08 → S1-12 → S1-13 → S2-05 → S2-06 → B-01..03 (15/12)
                                              └→ S3-01 → S3-02/03 → S3-05 → S3-06 → S3-07 (17/12)
```

- **Paralelizável:** S1-02/03/04, S1-09/10, S2-07/08/09/10 e S4-05 com S4-02.
- **Reservas:** S3-08 (beta), S5-01 (2 dias) e 31/12.
- **Se atrasar, cortar nesta ordem (Should/Could do PRD §6):**
  1. sparkline da confiança;
  2. lembretes de pagamento por push (manter e-mail);
  3. prévia "como ela vê" no admin;
  4. guia de instalação do iOS animado (manter texto).
- **Nunca cortar:** RLS, testes do caminho crítico, consentimento, exclusão de conta.

---

## 5. Definição de pronto (toda tarefa)

- [ ] Aceite verificado com os comandos da tarefa; CI verde (`lint`, `typecheck`, `test`, `build`, `db`).
- [ ] Teste novo cobrindo o comportamento (regra no banco → cenário SQL; lógica → Vitest; fluxo → Playwright).
- [ ] Sem `any`, sem `@ts-ignore`, sem teste pulado, sem `console.log` de dados pessoais.
- [ ] UI: só tokens; 1 ação terracota; checklist DS §2.6; microcopy DS §2.8; screenshot 390×844 no PR.
- [ ] Docs atualizados quando a tarefa muda uma regra (SPECS), um contrato (ARCHITECTURE) ou um padrão visual (DESIGN_SYSTEM).

## 6. Revisão por PR (`14-code-review-and-security`)

Em ordem de severidade, com `arquivo:linha` + risco + correção:

1. **[CRITICAL / SECURITY]**
   - autorização no servidor (RLS/RPC), nunca só na interface;
   - entradas validadas (Zod na borda, CHECK no banco);
   - segredos e PII (CPF, diário) fora de logs e do bundle;
   - nenhum `dangerouslySetInnerHTML` com conteúdo de usuária.
2. **[BUG / LOGIC]**
   - fuso e virada às 04h só no banco;
   - idempotência (outbox, webhook, cron);
   - promessas sem tratamento;
   - estados de carregamento, vazio e erro.
3. **[PERFORMANCE]**
   - listas paginadas;
   - índice para cada filtro novo;
   - lazy do admin;
   - orçamento de JS.
4. **[SUGGESTION]**
   - duplicação;
   - nomes;
   - testes faltando.
