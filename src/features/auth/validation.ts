/** Validações locais do formulário (o Supabase valida de novo no servidor). Mensagens sem culpa. */
export const MIN_PASSWORD = 8;

export function emailProblem(email: string): string | undefined {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? undefined : 'Confira o e-mail digitado.';
}

export function passwordProblem(password: string): string | undefined {
  return password.length >= MIN_PASSWORD
    ? undefined
    : `Use pelo menos ${String(MIN_PASSWORD)} caracteres.`;
}
