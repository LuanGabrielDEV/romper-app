import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import './zod-config';

describe('configuração do Zod', () => {
  it('valida sem gerar código (compatível com a CSP sem eval)', () => {
    expect(z.config().jitless).toBe(true);
    expect(z.object({ a: z.string() }).parse({ a: 'ok' })).toEqual({ a: 'ok' });
  });
});
