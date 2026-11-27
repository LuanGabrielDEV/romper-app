-- =============================================================================
-- Correção: visitante (anon) não conseguia ler os planos ativos.
-- A política única "plans: ativos visíveis" valia para anon e authenticated com
-- `is_active or private.is_admin()`; o anon não tem EXECUTE em private.is_admin()
-- e a consulta falhava ("permission denied for function is_admin").
-- Regra: política para anon nunca chama funções de private.*. Cenário T56.
-- =============================================================================
drop policy if exists "plans: ativos visíveis" on public.plans;

create policy "plans: visitante vê os ativos" on public.plans
  for select to anon using (is_active);

create policy "plans: usuária vê os ativos, admin vê todos" on public.plans
  for select to authenticated using (is_active or private.is_admin());
