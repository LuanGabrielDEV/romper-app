/** Para onde voltar depois de entrar: a tela que pediu login, ou o Hoje. Só caminhos internos. */
export function returnPath(state: unknown): string {
  if (
    typeof state === 'object' &&
    state !== null &&
    'from' in state &&
    typeof state.from === 'string'
  ) {
    const from = state.from;
    if (from.startsWith('/') && !from.startsWith('//')) return from;
  }
  return '/hoje';
}
