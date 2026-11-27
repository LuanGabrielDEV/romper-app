# Supabase — operação

| Item | Valor |
|---|---|
| Projeto | `romper-app` · ref `sxktmakrfooipiccdadi` |
| Uso | **desenvolvimento** (produção: projeto separado, a criar antes do beta, B-01) |
| Região | `us-west-2` (Oregon). Ver "Região" abaixo |
| Postgres | 17 (o CI usa `postgres:17`) |
| Schemas expostos na API | `public`, `graphql_public` (o `private` **não** fica exposto; verificado) |
| Extensões | `pg_cron` 1.6, `pg_net` 0.20 (migration `20261127030000`) |

## Acesso das sessões de desenvolvimento

- **Token:** token pessoal do Supabase salvo como **Network secret** de `api.supabase.com` no ambiente cloud `romper-app` (Edit → Network secrets). O proxy injeta o token, e os scripts funcionam sem a variável.
- Localmente: `export SUPABASE_ACCESS_TOKEN=…` (nunca no repositório, nunca no chat).
- **Chave do app:** a chave *publishable* vai em `.env.local` (`VITE_SUPABASE_ANON_KEY`). A chave *secret* só existe nas Edge Functions.

## Migrations

```bash
npm run db:test               # 1) sempre: cenários no Postgres local
npm run db:push -- --dry-run  # 2) lista o que está pendente no Supabase
npm run db:push               # 3) aplica cada pendente numa transação e registra no histórico
npm run db:types              # 4) regenera src/domain/database.types.ts
```

- O histórico fica em `supabase_migrations.schema_migrations`, o mesmo do Supabase CLI. Se um dia usarmos `supabase db push`, ele reconhece o que já foi aplicado.
- **Nunca edite uma migration aplicada**: crie outra (ex.: `20261127040000_fix_plans_anon_policy.sql`).

## Seed de desenvolvimento (S1-06)

```bash
node scripts/seed-dev.ts --dry-run                    # valida arquivos e alvo, não envia nada
SEED_TEST_PASSWORD='…' npm run db:seed                # aplica seed.sql, envia áudios, cria usuárias
```

- `supabase/seed.sql`: 13 dias (Reconhecer 1–10 com dias 1–2 gratuitos e dia 10 agendado; Romper 1–3), 12 perguntas da avaliação (3 por etapa, 1 invertida por etapa), convite `DEV-2026` (30 dias). Idempotente.
- Áudios: `supabase/seed-assets/audio-ficticio-0{1,2,3}.mp3` (tons de 20, 30 e 40 s gerados com ffmpeg), enviados como `audios/seed/<trilha>-dia-NN.mp3`.
- Usuárias de teste: `ana@teste.local` e `admin@teste.local` (papel admin). A senha vem de `SEED_TEST_PASSWORD`, nunca do repositório.
- Travas: o script só roda em refs da lista `DEV_PROJECT_REFS`; o `seed.sql` se recusa a rodar se houver pagamentos ou assinaturas ativas.
- Verificação local: `npm run db:test` roda o seed 2× num banco limpo e confere S01–S09 (inclusive a jornada com os dados semeados).

## Privilégios: diferença do Supabase atual (27/11/2026)

Tabelas criadas pelo `postgres` **não** recebem `SELECT/INSERT/UPDATE/DELETE` para `anon`, `authenticated` e **nem para `service_role`**. Sem concessão explícita, o app inteiro falha com `permission denied` mesmo com a RLS correta.

- Toda tabela nova precisa de `GRANT` explícito (padrão em `20261127020000_api_grants.sql`) **e** de política de RLS.
- Os stubs dos testes locais imitam esse padrão, e os cenários T54–T56 travam a regra.
- Política para `anon` **nunca** chama funções de `private.*` (o visitante não tem `EXECUTE`). Foi o bug corrigido em `20261127040000`.

## Verificações feitas na S1-05 (27/11/2026)

- 27/27 tabelas com RLS; 42 políticas em `public` + 4 no bucket `audios`; trigger `on_auth_user_created` ativo.
- Sem login (chave publishable): `get_today` → `permission denied`; `journal_entries` e `day_contents` → `permission denied`; `plans` → `[]`; schema `private` → `PGRST106 Invalid schema`.
- Sessão autenticada simulada numa transação desfeita: 4 trilhas, perfil e 2 consentimentos criados pelo trigger, `get_today` = `needs_assessment`, 7 dias grátis, evolução respondendo. Nenhum rastro após o rollback.

## Região (decisão pendente)

O projeto está em `us-west-2`. Para usuárias no Brasil, `sa-east-1` (São Paulo) reduz a latência de cada chamada e mantém os dados no país (simplifica a LGPD). A região não muda depois de criada. Recomendação: **criar o projeto de produção em `sa-east-1`** e, se quiser paridade, recriar o de desenvolvimento enquanto ele está vazio. Com `npm run db:push`, um projeto novo fica em dia em menos de 1 minuto.
