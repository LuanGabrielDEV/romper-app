import { beforeEach, describe, expect, it, vi } from 'vitest';

interface ClientOptions {
  auth: Record<string, unknown>;
  db?: Record<string, unknown>;
}
const createClient = vi.fn((_url: string, _key: string, _options: ClientOptions) => ({
  marker: 'cliente',
}));
vi.mock('@supabase/supabase-js', () => ({ createClient }));
vi.mock('./env', () => ({
  getEnv: () => ({
    supabaseUrl: 'https://sxktmakrfooipiccdadi.supabase.co',
    supabaseAnonKey: 'sb_publishable_exemplo_0123456789abcdef',
  }),
}));

describe('getSupabase', () => {
  beforeEach(() => {
    vi.resetModules();
    createClient.mockClear();
  });

  it('cria um único cliente com a URL e a chave pública do ambiente', async () => {
    const { getSupabase } = await import('./supabase');
    const first = getSupabase();
    const second = getSupabase();
    expect(first).toBe(second);
    expect(createClient).toHaveBeenCalledTimes(1);
    const [url, key, options] = createClient.mock.calls[0] ?? [];
    expect(url).toBe('https://sxktmakrfooipiccdadi.supabase.co');
    expect(key).toBe('sb_publishable_exemplo_0123456789abcdef');
    expect(options?.auth).toMatchObject({
      persistSession: true,
      autoRefreshToken: true,
      flowType: 'pkce',
    });
  });

  it('desliga a repetição automática do PostgREST: quem repete é o TanStack Query', async () => {
    // Duas camadas de repetição se multiplicam e, sem internet, seguravam a tela vários segundos
    const { getSupabase } = await import('./supabase');
    getSupabase();
    expect(createClient.mock.calls[0]?.[2].db).toEqual({ retry: false });
  });

  it('não cria o cliente só por importar o módulo (o app abre mesmo offline e sem configuração)', async () => {
    await import('./supabase');
    expect(createClient).not.toHaveBeenCalled();
  });
});
