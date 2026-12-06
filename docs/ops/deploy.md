# Deploy no Vercel (S1-14)

## Projeto

- **Projeto Vercel:** `romper-por-dentro` (time `luangabrieldev's projects`), ligado ao repositório `LuanGabrielDEV/romper-app`.
- O projeto `coragem-para-romper` do mesmo time é **outro produto**: não mexer.
- **URL fixa:** https://romper-por-dentro-luangabrieldevs-projects.vercel.app (primeiro deploy em 06/12, commit `38eadd2`, conferido: headers, CSP, cache do service worker e rota de SPA).
- **Cada push gera um deploy automático.** A branch padrão do GitHub vira "Production" no Vercel; as demais, Preview.
- Build no Vercel: `npm ci` → `npm run build` → pasta `dist` (definido no `vercel.json`).

## Variáveis de ambiente (Settings → Environment Variables)

| Variável | Valor | Ambientes |
|---|---|---|
| `VITE_SUPABASE_URL` | URL do projeto de desenvolvimento (`.env.example`) | Production, Preview |
| `VITE_SUPABASE_ANON_KEY` | chave **publishable** do mesmo projeto | Production, Preview |

- As duas são públicas por definição (vão no bundle). **Nunca** cadastre a chave secret/service_role no Vercel: ela só existe nas Edge Functions.
- Trocar uma variável exige um novo deploy (o Vite embute os valores no build).

## Headers de segurança (`vercel.json`)

- **CSP** sem `unsafe-inline` nem `unsafe-eval`. `connect-src`/`media-src` liberam só o Supabase de desenvolvimento (`https://` e `wss://`).
  - **Ao criar o projeto de produção do Supabase (B-01), troque o host na CSP**, senão o app não fala com o banco. O teste `tests/e2e/security-headers.spec.ts` lê o host de lá.
  - O Zod 4 testa `new Function` para compilar validadores; com a CSP isso vira violação. Por isso `src/lib/zod-config.ts` liga o modo `jitless` antes de qualquer validação.
- `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` (câmera, microfone, localização, pagamento e USB desligados), `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy`, `Strict-Transport-Security`.
- **Cache:** `service-worker.js`, `manifest.webmanifest` e `index.html` com `no-cache` (atualização chega na hora); `/assets/*` (nomes com hash) imutável por 1 ano.
- O `vite preview` não aplica esses headers. O teste de navegador injeta os headers do `vercel.json` em cada resposta e falha se a CSP bloquear algo nos fluxos principais.

## Proteção dos previews

- Os deploys usam a proteção padrão do time (Vercel Authentication). Quem não tem acesso ao time vê uma tela de login do Vercel.
- Para mostrar a uma pessoa de fora: Settings → Deployment Protection → **Shareable Link**, ou desligue a proteção só para o domínio de produção. Decisão da dona do projeto.

## Checagem manual (aceite da S1-14)

1. Abrir a URL no **iPhone** (Safari) → Compartilhar → **Adicionar à Tela de Início** → abre sem a barra do Safari, com o ícone da marca.
2. Abrir no **Android** (Chrome) → menu → **Instalar app**.
3. Entrar com uma conta de teste, fechar o app, ativar o modo avião e reabrir: a tela Hoje aparece com os últimos dados.
4. https://securityheaders.com com a URL: nota **A** ou melhor.
5. Registrar o resultado (prints) no PR.
