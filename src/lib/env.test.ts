import { describe, expect, it } from 'vitest';
import { EnvError, parseEnv } from './env';

const valid = {
  VITE_SUPABASE_URL: 'https://sxktmakrfooipiccdadi.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'sb_publishable_exemplo_0123456789abcdef',
};

describe('parseEnv', () => {
  it('aceita a configuração válida e devolve nomes de domínio', () => {
    expect(parseEnv(valid)).toEqual({
      supabaseUrl: 'https://sxktmakrfooipiccdadi.supabase.co',
      supabaseAnonKey: 'sb_publishable_exemplo_0123456789abcdef',
    });
  });

  it('remove a barra final da URL', () => {
    expect(
      parseEnv({ ...valid, VITE_SUPABASE_URL: `${valid.VITE_SUPABASE_URL}/` }).supabaseUrl,
    ).toBe(valid.VITE_SUPABASE_URL);
  });

  it('acusa a variável ausente pelo nome', () => {
    expect(() => parseEnv({ VITE_SUPABASE_URL: valid.VITE_SUPABASE_URL })).toThrow(EnvError);
    expect(() => parseEnv({ VITE_SUPABASE_URL: valid.VITE_SUPABASE_URL })).toThrow(
      /VITE_SUPABASE_ANON_KEY/,
    );
  });

  it('acusa as duas quando nada foi configurado', () => {
    expect(() => parseEnv({})).toThrow(/VITE_SUPABASE_URL.*VITE_SUPABASE_ANON_KEY/s);
  });

  it('recusa URL que não seja https', () => {
    expect(() =>
      parseEnv({ ...valid, VITE_SUPABASE_URL: 'http://sxktmakrfooipiccdadi.supabase.co' }),
    ).toThrow(/VITE_SUPABASE_URL/);
  });

  it('recusa chave vazia ou só com espaços', () => {
    expect(() => parseEnv({ ...valid, VITE_SUPABASE_ANON_KEY: '   ' })).toThrow(
      /VITE_SUPABASE_ANON_KEY/,
    );
  });

  it('recusa a chave secreta no frontend (ela nunca pode ir para o bundle)', () => {
    expect(() =>
      parseEnv({ ...valid, VITE_SUPABASE_ANON_KEY: 'sb_secret_0123456789abcdef0123' }),
    ).toThrow(/secreta/);
  });
});
