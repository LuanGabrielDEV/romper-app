# CLAUDE.md — Romper por Dentro

PWA de evolução pessoal (Método ROMPER: Reconhecer → Romper → Mudar a Relação → Partir para a Ação).
Meta: pronto para vendas em **31/12/2026**. Idioma do produto, da documentação e dos commits: **pt-BR**.

## Documentos (ler antes de mudar regra ou schema)
- `PRD.md`: por que e para quem; épicos E1–E8; métricas; marcos.
- `SPECS.md`: **regras de negócio RN-01…RN-12** e pendências P-xx. É a fonte de verdade das regras.
- `ARCHITECTURE.md`: camadas, pastas, DER, fluxos, RLS, contrato das RPCs, offline, exclusão de conta.
- `DESIGN_SYSTEM.md`: linguagem visual (base: site do evento), tokens, componentes e regras por tela.
- `TASKS.md`: sprints (Etapa 4, ainda não criado).

## Stack
React + Vite + Tailwind + vite-plugin-pwa (`injectManifest`) · Supabase (Postgres + RLS, Auth, Storage, Edge Functions em Deno) · Asaas (assinatura PIX Automático + cartão).

## Diretórios
- `supabase/migrations/`: schema; **nunca editar uma migration já aplicada em produção**, crie outra.
- `supabase/tests/`: cenários SQL (`scenarios.sql`) + stubs de auth/storage.
- `supabase/functions/`: Edge Functions (a criar; ver ARCHITECTURE §12).
- `src/styles/`: `design-tokens.css` (primitivos → semânticos → componentes) e `tailwind.css` (Tailwind v4, `@theme inline`, sem tailwind.config.ts).
- `src/`: resto do frontend a criar (estrutura em ARCHITECTURE §3).

## Comandos
```bash
# Validar schema + regras (Postgres 16 local, sem Docker). Pré-requisito: roles anon, authenticated, service_role (bypassrls).
PGHOST=/tmp PGPORT=5432 PGUSER=postgres ./supabase/tests/run_local.sh
```
Frontend (lint, test, build): a definir na Sprint 1. Registrar aqui quando existir.

## Regras inegociáveis
1. **Regra de negócio mora no banco.** Liberação, dias grátis, conclusão, streak e estado da assinatura ficam em `private.*` / RPCs. O frontend não decide acesso.
2. **RLS em toda tabela nova**, com política explícita. Diário (`journal_entries`) e respostas da avaliação **não podem ter exceção para admin**.
3. O cliente **nunca escreve** em `user_day_progress`, `subscriptions`, `payments`, `billing_events`, `user_roles`. Só via RPC ou `service_role`.
4. Funções `SECURITY DEFINER` sempre com `set search_path = ''` e nomes qualificados (`public.x`, `private.y`).
5. RPC nova: `revoke ... from public, anon` + `grant` explícito. As RPCs de serviço são só para `service_role`.
6. Mudou regra → atualize `SPECS.md` (RN) e adicione um cenário em `supabase/tests/scenarios.sql`. Os cenários imprimem `Txx descrição: true`.
7. Escritas offline precisam ser idempotentes (`client_id`, `coalesce`, `greatest`).
8. Datas de negócio (dia local, virada às 04h) só são calculadas no banco (`private.local_date`).
9. Segredos (service_role, Asaas, VAPID) só nas Edge Functions. CPF não é guardado no nosso banco.
10. **UI só com tokens:** nenhum hex, px solto ou sombra fora de `design-tokens.css`. Espaço só nos degraus 1·2·3·4·5·6·8·10·12·16·20·24.
11. **Uma ação terracota por tela**, no máximo um arco (`rounded-arch`) e um itálico de destaque (`.accent`). Microcopy sem culpa (DESIGN_SYSTEM §2.8).

## Armadilhas conhecidas
- **Snapshot em testes SQL:** subconsultas no mesmo comando de uma função que escreve não veem o efeito dela. Separe ação e verificação (`\gset`).
- **Mermaid em diagramas de sequência:** `;` quebra a mensagem. Use vírgula.
- RPCs `VOLATILE` (ex.: `get_today`) são `POST` no PostgREST e **não** entram no Cache API do Service Worker. Persista com TanStack Query/IndexedDB.
- `app_settings` é uma linha única (`id = true`). Sem ela, as regras retornam NULL.
- **Tailwind v4:** nunca dê a um token o mesmo nome de uma variável do tema (`--text-*`, `--radius-*`, `--shadow-*`...). O tema gera `--x: var(--x)`. Por isso os tokens usam `--font-size-*`, `--corner-*`, `--elevation-*`, `--easing-*`.
- O namespace de cor do Tailwind é único para bg/text/border: cada nome é um papel (`canvas`, `ink`, `highlight`, `today`...). O estado "dia atual" é `today` (`current` é palavra reservada).
- Dentro de `bg-aurora`, `kicker` e `.accent` escurecem sozinhos (contraste no fim do gradiente). Não force a cor.
- Nomes de eventos e status do Asaas estão mapeados em `private.asaas_payment_status`; confirmar no sandbox antes de produção.

## Estado atual
- Etapas 1 (regras), 2 (arquitetura + schema/RLS + PRD) e 3 (design system) concluídas em 27/11/2026.
- Próxima: **Etapa 4**, `TASKS.md` com as sprints semanais até 31/12.
