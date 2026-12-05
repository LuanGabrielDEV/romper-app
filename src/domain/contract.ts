import type { z } from 'zod';

/** Resposta do banco fora do contrato esperado: bug ou versões desencontradas (app × migrations). */
export class ContractError extends Error {
  override readonly name = 'ContractError';
}

export function parseContract<T extends z.ZodType>(
  schema: T,
  raw: unknown,
  source: string,
): z.output<T> {
  const result = schema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.') || '(raiz)'}: ${issue.message}`)
      .join('; ');
    throw new ContractError(`Resposta inesperada de ${source}: ${issues}`);
  }
  return result.data;
}
