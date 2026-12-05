-- =============================================================================
-- Cadastro (S1-11): a visitante ainda sem conta precisa ver e aceitar a versão
-- vigente dos termos de uso e da política de privacidade (RN-12).
-- Menor privilégio: o anon lê SÓ as duas colunas de versão de app_settings
-- (concessão por coluna). Os demais parâmetros de negócio seguem fechados. Cenário T57.
-- =============================================================================
grant select (current_terms_version, current_privacy_version) on public.app_settings to anon;

create policy "settings: visitante lê as versões legais" on public.app_settings
  for select to anon using (true);
