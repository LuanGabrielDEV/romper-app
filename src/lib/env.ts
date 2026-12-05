import { z } from 'zod';

/**
 * Configuração pública do app (vai no bundle). Validada com Zod na borda (CLAUDE.md, regra 6).
 * Só a chave *publishable/anon* pode existir aqui: a chave secreta nunca entra no frontend.
 */
export class EnvError extends Error {
  override readonly name = 'EnvError';
}

const schema = z.object({
  VITE_SUPABASE_URL: z
    .string({ error: 'ausente' })
    .trim()
    .pipe(z.url({ protocol: /^https$/, error: 'precisa ser uma URL https' })),
  VITE_SUPABASE_ANON_KEY: z
    .string({ error: 'ausente' })
    .trim()
    .min(1, { error: 'ausente' })
    .refine((key) => !key.startsWith('sb_secret_'), {
      error: 'é a chave secreta; use a chave publishable (a secreta nunca vai para o app)',
    }),
});

export interface AppEnv {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export function parseEnv(raw: Record<string, unknown>): AppEnv {
  const result = schema.safeParse(raw);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new EnvError(`Configuração inválida (veja .env.example): ${problems}`);
  }
  return {
    supabaseUrl: result.data.VITE_SUPABASE_URL.replace(/\/+$/, ''),
    supabaseAnonKey: result.data.VITE_SUPABASE_ANON_KEY,
  };
}

let cached: AppEnv | undefined;

/** Lê e valida import.meta.env uma única vez. */
export function getEnv(): AppEnv {
  cached ??= parseEnv(import.meta.env);
  return cached;
}
