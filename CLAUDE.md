# CLAUDE.md — Romper por Dentro

PWA de evolução pessoal para mulheres (Método ROMPER: Reconhecer → Romper → Mudar a Relação → Partir para a Ação).
Pronto para vendas em **31/12/2026**. Produto, docs, microcopy e commits em **pt-BR**.

## Comece toda sessão por aqui
1. `TASKS.md §0`: sprint atual e **próxima tarefa**. Execute **uma** tarefa por vez, seguindo o loop do `TASKS.md §1`.
2. Leia só os § que a tarefa cita:
   - `SPECS.md`: regras RN-xx, pendências P-xx, decisões D-xx;
   - `ARCHITECTURE.md`: contratos e fluxos;
   - `DESIGN_SYSTEM.md`: UI;
   - `PRD.md`: o porquê.
3. Regra, contrato ou padrão visual mudou? Atualize o documento dono no mesmo PR.

## Stack
React 19 + Vite 8 + TypeScript 6 estrito + Tailwind v4 (`@theme inline`, sem `tailwind.config.ts`) + vite-plugin-pwa (`injectManifest`) + TanStack Query (persistido em IndexedDB) · Supabase (Postgres + RLS, Auth, Storage, Edge Functions em Deno) · Asaas (Pix Automático + cartão).

## Mapa do repositório
- `supabase/migrations/`: schema. **Nunca edite uma migration já aplicada**: crie outra (só aditiva).
- `supabase/tests/`: `scenarios.sql` (cenários `Txx … : true`) + stubs + `run_local.sh`.
- `supabase/functions/`: Edge Functions (`_shared/` com cliente Asaas, Zod, auth).
- `src/styles/`: `design-tokens.css` (primitivos → semânticos → componentes) + `tailwind.css`.
- `src/domain/`: tipos gerados + unions de domínio (`today.ts`). `src/lib/errors.ts`: erros de domínio.
- `src/features/<tela>/`, `src/ui/` (componentes base), `src/offline/` (outbox, cache de áudio), `src/sw/`.

## Comandos (scripts criados na S1-01)
```bash
npm run dev            # Vite em http://localhost:5173
npm run typecheck      # tsc --noEmit
npm run lint           # ESLint (no-explicit-any = error, jsx-a11y)
npm test               # Vitest (unit + componentes + vitest-axe)
npm run test:e2e       # Playwright (Chromium já instalado no ambiente cloud; não rode "playwright install")
npm run build && npm run preview   # testar PWA / Service Worker
npm run db:test        # = PGHOST=/tmp PGPORT=5432 PGUSER=postgres ./supabase/tests/run_local.sh
npm run db:push        # aplica migrations pendentes no Supabase (transação + histórico); --dry-run lista
npm run db:types       # regenera src/domain/database.types.ts pela Management API
SEED_TEST_PASSWORD='…' npm run db:seed   # semeia SÓ o projeto de desenvolvimento (conteúdo, áudios, usuárias de teste)
deno test supabase/functions
node scripts/generate-icons.mjs   # regera os ícones do PWA a partir dos tokens
npm run verify         # formatação + tipos + lint + testes + build, parando no 1º erro
npm run check:secrets  # antes de TODO commit: bloqueia token/chave real no diff em stage
```
`db:test` exige Postgres 16 com as roles `anon`, `authenticated` e `service_role` (bypassrls).

## Regras invioláveis: arquitetura
1. **O banco é a fonte da verdade.** Liberação, dias grátis, conclusão, streak, assinatura e datas de negócio (dia local, virada às 04h) só em `private.*`/RPCs. O frontend exibe; não decide acesso.
2. **RLS em toda tabela nova**, com política explícita. `journal_entries` e `assessment_*` **sem exceção para admin**, nunca.
3. O cliente **nunca escreve** em `user_day_progress`, `subscriptions`, `payments`, `billing_events`, `user_roles`: só via RPC ou `service_role`.
4. `SECURITY DEFINER` sempre com `set search_path = ''` e nomes qualificados. RPC nova: `revoke … from public, anon` + `grant` explícito; RPC de serviço só para `service_role`.
5. **Regra de negócio nova ou alterada** → cenário em `supabase/tests/scenarios.sql` + RN no `SPECS.md`.
6. **TypeScript sem `any`** (nem `as any`, nem `@ts-ignore`). Dados externos (RPC, Asaas, IndexedDB, env) passam por **Zod** na borda.
7. **Erros de domínio só via `src/lib/errors.ts`** (`toDomainError`): código do banco → `DomainError` com mensagem pt-BR acolhedora. Nunca mostrar o erro cru.
8. Escritas offline idempotentes (`client_id`, `coalesce`, `greatest`). Webhooks e cron também.
9. Segredos (service_role, Asaas, VAPID) só nas Edge Functions. **CPF nunca é gravado nem logado.** Diário nunca em log.

## Regras invioláveis: UI e design system
1. **Só tokens/classes da marca.** Nenhum hex, px solto, `shadow-*` ou cor fora de `design-tokens.css`. Espaço só nos degraus `1·2·3·4·5·6·8·10·12·16·20·24` (nada de `p-7`).
2. **Blocos tonais com papel fixo** (DS §1): `tone-olive` ouvir/avançar · `tone-sand` refletir · `tone-clay` agir · `tone-card` informação · `tone-cocoa` player. **Uma ação principal por tela** (pílula terracota, play ou FAB oliva). Oliva = progresso. Arco e `.accent` só em boas-vindas, paywall e celebração.
3. **Microcopy sem culpa** (DS §2.8): nada de "atrasada", "perdeu", "bloqueado" seco; botão diz o resultado ("Salvar minha resposta").
4. **WCAG 2.2 AA** (DS §2.6): alvo ≥ 44 px, foco visível, cor nunca sozinha, contraste da tabela DS §2.2, `prefers-reduced-motion`, safe areas, zoom de 200%.
5. Todo componente cobre padrão, hover, foco, pressionado, desabilitado, carregando, vazio e erro.

## Ordem das skills durante a implementação
1. **Início da tarefa:** `16-context-and-memory-manager` (explorar só o necessário; ler os § citados).
2. **Lógica, regra ou fluxo:** `12-test-driven-development` **antes e junto** do código (cenário SQL / Vitest / Playwright vermelho → verde → refatorar).
3. **Telas:** `01-ui-ux-frontend-design` + `03-designlang` (tokens) → `02-impeccable` no polimento.
4. **Interações:**
   - `06-transitions-dev`: sheets, troca de estado, navegação;
   - `04-react-bits`: microinterações pontuais;
   - `05-gsap-skills`: só celebração e jornada concluída;
   - sempre respeitando `prefers-reduced-motion`.
5. **Bug ou teste vermelho inesperado:** `13-systematic-debugging` (reproduzir → hipótese → instrumentar → corrigir na causa + teste de regressão). Nada de correção por tentativa.
6. **Fechar a tarefa ou PR:** `14-code-review-and-security` (checklist `TASKS.md §6`) + `15-playwright-cli` para screenshot 390×844.
7. **Fim da sessão:** `16-context-and-memory-manager`. Atualize `TASKS.md §0` (Concluído / Em andamento / Próximos passos) e esta lista de armadilhas se descobrir uma nova.

## Armadilhas conhecidas
- **Testes SQL:** a subconsulta no mesmo comando de uma função que escreve não vê o efeito dela. Separe ação e verificação (`\gset`).
- **Mermaid (sequência):** `;` quebra a mensagem. Use vírgula.
- **RPC `VOLATILE`** (`get_today`) é `POST` e não entra no Cache API do Service Worker. Persista via TanStack Query.
- `app_settings` é uma linha única (`id = true`). Sem ela, as regras retornam NULL.
- **Supabase atual não concede privilégios de tabela** nem para `service_role`: toda tabela nova precisa de `GRANT` explícito + RLS (ver `docs/ops/supabase.md`). Política para `anon` nunca chama `private.*`.
- Token do Supabase só como Network secret do ambiente `romper-app`; os scripts `db:push`/`db:types` funcionam sem variável.
- **Status e eventos do Asaas** estão mapeados em `private.asaas_payment_status`. Valide no sandbox (S3-06) antes da produção.
- **Tailwind v4:**
  - nenhum token pode ter o nome de uma variável do tema (`--text-*`, `--radius-*`, `--shadow-*`…), porque o tema gera `--x: var(--x)`. Por isso os tokens usam `--font-size-*`, `--corner-*`, `--elevation-*`, `--easing-*`;
  - o namespace de cor é único para bg/text/border: o estado "dia atual" é `today` (`current` é reservado);
  - `rounded-full` existe fixo no Tailwind; prefira `rounded-pill`.
- `tone-*` e `bg-aurora` **redefinem tokens de texto por escopo** (ex.: `text-ink` vira creme em `tone-olive`, `text-muted` sobe para o tom de leitura em `tone-clay`). Não force cor dentro deles e nunca use creme com transparência sobre cor.
- O envio de e-mail padrão do Supabase só entrega para a equipe. O beta exige SMTP próprio (P3, até 12/12).
- O `publish_at` do admin é sempre digitado em horário de Brasília. Converta e teste (22/12 04h BRT = 07h UTC).
- **Versões fixadas de propósito** (`--save-exact`):
  - TypeScript **6.0.x**, não 7: o `typescript-eslint` só aceita < 6.1;
  - ESLint **9**, não 10: o `eslint-plugin-jsx-a11y` não suporta o 10;
  - `@playwright/test` **1.63.0**: a mesma versão do Chromium pré-instalado;
  - Tailwind **4.3.5** (validado: sem auto-referência, paleta padrão zerada).
  - Antes de subir qualquer um deles, confira as peer dependencies.
- Testes do Playwright têm `tsconfig.e2e.json` próprio (Node + DOM), porque `page.evaluate` roda no navegador.
- Regra `react-hooks` (React Compiler): nada de mutar variável dentro do render; extraia para uma função pura.
- `/dev/ui` (galeria) só existe em `npm run dev`; em produção o código some do build.
- **Componentes:** use `src/ui` (Button, Card `tone=`, Field, Sheet, Dialog…) antes de escrever markup novo. Acessibilidade nos testes de componente com `axeViolations()` (`src/test/axe.ts`); contraste e `<dialog>` real só no navegador (`ui-gallery`/`contrast` no projeto `galeria` do Playwright, servidor de dev).
- **Sheet/Dialog** usam `<dialog>` nativo: montar = abrir. Ao fechar, `useModalDialog` devolve o foco a quem abriu. No Chromium o Tab passa pela interface do navegador (`body`) antes de voltar ao diálogo: é o comportamento nativo, não vazamento.
- Animações padrão do Tailwind estão zeradas: use `animate-spin`, `animate-breathe` e `animate-rise` (definidas em `tailwind.css`).
- **Conta:** sessão só via `AuthProvider` (onAuthStateChange) + `useAuth()`. Telas da usuária ficam sob `RequireSession` → `RequireConsent` (aceite da versão vigente; sem internet não bloqueia). Operações em `features/auth/api.ts`, sempre lançando `DomainError`. Redirecionamento só para caminho interno (`returnPath`).
- **Testes de navegador com Supabase simulado:** `tests/e2e/support/supabase.ts` (`mockSupabase`, `signedIn`). O build de teste aponta para `https://e2e.supabase.test`: chamada sem simulação falha. `signedIn` semeia a sessão uma vez por aba (não mascara logout).
- **Dados:** TanStack Query (`createQueryClient`, `queryKeys` com o id da usuária). Cache persistido no IndexedDB **por usuária** (`createPersister(userId)`); sair/trocar de conta limpa memória e apaga o cache anterior (`AppProviders`). O cache guarda a resposta **crua** do banco e o parser roda em `select` (datas sobrevivem ao JSON). Valide antes de guardar (`queryFn` chama o parser).
- **Rotas:** `react-router` 8 (`src/app/routes.tsx`). Telas da usuária dentro do `AppShell` (barra inferior conforme `isNavVisible`); `/admin` fica fora do shell e é `lazy` (não entra no pacote principal). Cada tela chama `useDocumentTitle`.
- **Supabase no frontend:** sempre `getSupabase()` (`src/lib/supabase.ts`), criado sob demanda; configuração só por `getEnv()` (Zod). O CI usa valores de mentira e nunca fala com o Supabase real; testes de navegador interceptam a rede.
- **Commit só depois de verificar, encadeado com `&&`** (nunca `;`): `npm run verify && npm run test:e2e && npm run db:test && npm run check:secrets && git commit`. Um `;` deixou passar um commit quebrado em 05/12. Pipe também engana: `npm run verify | tail` devolve o código do `tail`; use `set -o pipefail` ou não filtre a saída.
- Testes em `src/` rodam com tipos de navegador (sem Node): para ler arquivo de exemplo, use `import x from './arquivo?raw'`, não `node:fs`.
- **Contrato com o banco:** respostas de RPC passam por `parseToday`/`parseEntitlement`/`parseContract` (Zod). Mudou uma RPC? Recapture `src/domain/__fixtures__/rpc-respostas-reais.jsonl` (psql no banco local com seed) e rode `contract.real.test.ts`. Timestamps do Postgres têm frações de segundo variáveis.
- Versões novas: prefira releases com ≥ 2 semanas. Após `npm install`, rode `npm audit` e investigue qualquer alta/crítica antes de seguir.
- **Deploy (Vercel, projeto `romper-por-dentro`):** cada push nesta branch publica sozinho (ela é a branch padrão do GitHub, então vira "Production" no Vercel). Headers e CSP ficam no `vercel.json`; o `vite preview` não os aplica, por isso `security-headers.spec.ts` os injeta. A CSP cita o host do Supabase de dev: **troque ao apontar para produção**. Nada de `eval`/`new Function`: o Zod roda em `jitless` (`src/lib/zod-config.ts`, primeiro import do `main.tsx`).
- **Service Worker:** tsconfig próprio (`tsconfig.sw.json`, lib WebWorker). Precache só `js, css, html, woff2` + ícones do manifest (sem `.woff`, `.map`, `latin-ext`); conferir a lista em `dist/service-worker.js` (formato `"url":"…"`).
- `npm audit`: 4 vulnerabilidades **moderadas** em `glob`/`minimatch` via `workbox-build`, que só roda no build. Aceitas até o workbox atualizar (o critério da S5-05 é nenhuma alta ou crítica).
- **Repetição de requisições:** só o TanStack Query repete (`shouldRetry`, pausa offline). O cliente Supabase usa `db: { retry: false }`: a repetição embutida do PostgREST se somava e, sem internet, segurava a tela por segundos.
- **Tela Hoje:** cada etapa devolve o estado do banco (`{ day_completed } + get_today()`), gravado direto no cache (`setQueryData`); as mutações das etapas rodam em fila única (`scope`). A resposta do dia é `upsert` em `journal_entries` (`onConflict: 'user_id,client_id'`), e o `client_id` nasce com o sheet.
- **Testes de navegador da tela Hoje:** a jornada simulada fica em `mockSupabase(..., { journey })`; `state.offline = true` derruba toda chamada ao Supabase. O áudio simulado responde com `Range` (206), senão o Chromium não busca e toca o arquivo inteiro. O persister grava com intervalo de 1 s: espere o **conteúdo** estar no IndexedDB antes de ficar offline.
- Contraste AA de qualquer tela no navegador: `contrastFailures(page)` (`tests/e2e/support/contrast.ts`). Ele espera as transições terminarem; nos prints use `animations: 'disabled'` (logo após um clique, a cor ainda está no meio da transição).
- **Foco em fluxo de etapas:** `useFocusOnMount` leva o foco ao `<h1 tabIndex={-1}>` da nova etapa. O anel global (`:focus-visible` em `design-tokens.css`, fora das camadas do Tailwind) vence utilitários como `focus:outline-none`; títulos focados por código já têm exceção lá. Rádios com `tabIndex={-1}` mantêm o anel.
- No `tsconfig.app.json`, `noPropertyAccessFromIndexSignature` exige `obj['chave']`; nos configs de Node (`tsconfig.node.json`) vale a notação com ponto. O lint segue o tsconfig de cada arquivo.
