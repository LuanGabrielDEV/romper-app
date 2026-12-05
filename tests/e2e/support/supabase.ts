import type { Page, Request, Route } from '@playwright/test';

/**
 * Supabase simulado na rede para os testes de navegador. O build de teste aponta para
 * https://e2e.supabase.test (playwright.config.ts): uma chamada sem simulação falha de verdade.
 * Formatos conferidos no código do @supabase/auth-js (sessão: access_token + refresh_token +
 * expires_in; erro: error_code + msg).
 */
export const STORAGE_KEY = 'sb-e2e-auth-token';
export const VERSIONS = { terms: 'v1-provisoria', privacy: 'v1-provisoria' } as const;

export interface ConsentRow {
  kind: string;
  version: string;
  granted: boolean;
  created_at: string;
}

export interface MockOptions {
  password?: string;
  /** true = cadastro exige confirmar o e-mail (sem sessão na resposta). */
  confirmEmail?: boolean;
  consents?: ConsentRow[];
  versions?: { terms: string; privacy: string };
}

export interface MockState {
  signups: Record<string, unknown>[];
  consentInserts: Record<string, unknown>[];
  resets: string[];
  logouts: number;
}

const USER = {
  id: '00000000-0000-4000-8000-00000000a0a0',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'ana@teste.local',
  email_confirmed_at: '2026-12-01T10:00:00Z',
  app_metadata: { provider: 'email' },
  user_metadata: { display_name: 'Ana' },
  identities: [{ id: 'i-1', provider: 'email' }],
  created_at: '2026-12-01T10:00:00Z',
};

function base64url(value: string): string {
  return Buffer.from(value).toString('base64url');
}

export function session() {
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const token = [
    base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' })),
    base64url(
      JSON.stringify({
        sub: USER.id,
        email: USER.email,
        role: 'authenticated',
        aud: 'authenticated',
        exp: expiresAt,
      }),
    ),
    'assinatura-de-teste',
  ].join('.');
  return {
    access_token: token,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: expiresAt,
    refresh_token: 'refresh-de-teste',
    user: USER,
  };
}

const json = (route: Route, status: number, body: unknown) =>
  route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

function wantsObject(request: Request): boolean {
  return (request.headers().accept ?? '').includes('vnd.pgrst.object');
}

/** Lê um campo de texto do corpo JSON da requisição, sem converter valores desconhecidos. */
function text(body: Record<string, unknown> | null | undefined, field: string): string {
  const value = body?.[field];
  return typeof value === 'string' ? value : '';
}

export async function mockSupabase(page: Page, options: MockOptions = {}): Promise<MockState> {
  const state: MockState = { signups: [], consentInserts: [], resets: [], logouts: 0 };
  const consents: ConsentRow[] = [...(options.consents ?? acceptedConsents())];
  const versions = options.versions ?? VERSIONS;
  const password = options.password ?? 'senha-correta-123';

  await page.route('https://e2e.supabase.test/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const body = request.postDataJSON() as Record<string, unknown> | null;

    if (path === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') {
      return text(body, 'password') === password
        ? json(route, 200, session())
        : json(route, 400, {
            code: 400,
            error_code: 'invalid_credentials',
            msg: 'Invalid login credentials',
          });
    }
    if (path === '/auth/v1/signup') {
      state.signups.push(body ?? {});
      return json(
        route,
        200,
        options.confirmEmail ? { ...USER, email_confirmed_at: null } : session(),
      );
    }
    if (path === '/auth/v1/logout') {
      state.logouts += 1;
      return route.fulfill({ status: 204 });
    }
    if (path === '/auth/v1/recover') {
      state.resets.push(text(body, 'email'));
      return json(route, 200, {});
    }
    if (path === '/auth/v1/user') return json(route, 200, USER);

    if (path === '/rest/v1/app_settings') {
      const row = {
        current_terms_version: versions.terms,
        current_privacy_version: versions.privacy,
      };
      return json(route, 200, wantsObject(request) ? row : [row]);
    }
    if (path === '/rest/v1/consents') {
      if (request.method() === 'POST') {
        const rows = Array.isArray(request.postDataJSON())
          ? (request.postDataJSON() as Record<string, unknown>[])
          : [];
        for (const row of rows) {
          state.consentInserts.push(row);
          consents.unshift({
            kind: text(row, 'kind'),
            version: text(row, 'version'),
            granted: row.granted === true,
            created_at: new Date().toISOString(),
          });
        }
        return route.fulfill({ status: 201 });
      }
      return json(route, 200, consents);
    }
    return json(route, 404, { message: `sem simulação para ${request.method()} ${path}` });
  });
  return state;
}

export function acceptedConsents(
  versions: { terms: string; privacy: string } = VERSIONS,
): ConsentRow[] {
  return [
    { kind: 'terms', version: versions.terms, granted: true, created_at: '2026-12-01T10:00:00Z' },
    {
      kind: 'privacy',
      version: versions.privacy,
      granted: true,
      created_at: '2026-12-01T10:00:00Z',
    },
  ];
}

/** Abre a página já com uma sessão válida salva (como quem entrou ontem). */
export async function signedIn(page: Page, options: MockOptions = {}): Promise<MockState> {
  const state = await mockSupabase(page, options);
  // Semeia a sessão UMA vez por aba: init scripts rodam a cada carregamento, e regravar a sessão
  // depois de "sair" esconderia um logout quebrado.
  await page.addInitScript(
    ([key, value]) => {
      if (window.sessionStorage.getItem('e2e-sessao-semeada')) return;
      window.sessionStorage.setItem('e2e-sessao-semeada', '1');
      window.localStorage.setItem(key, value);
    },
    [STORAGE_KEY, JSON.stringify(session())] as const,
  );
  return state;
}
