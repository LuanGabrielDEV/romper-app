/** Rotas em que a barra inferior some (DS §4.6): entrada, onboarding, admin e ferramentas de dev. */
const HIDDEN_PREFIXES = ['/entrar', '/onboarding', '/admin', '/dev'] as const;

export function isNavVisible(pathname: string): boolean {
  return !HIDDEN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
