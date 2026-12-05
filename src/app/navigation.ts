/** Rotas em que a barra inferior some (DS §4.6): conta, onboarding, documentos, admin e dev. */
const HIDDEN_PREFIXES = [
  '/entrar',
  '/cadastro',
  '/recuperar-senha',
  '/nova-senha',
  '/consentimento',
  '/termos',
  '/privacidade',
  '/onboarding',
  '/admin',
  '/dev',
] as const;

export function isNavVisible(pathname: string): boolean {
  return !HIDDEN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
