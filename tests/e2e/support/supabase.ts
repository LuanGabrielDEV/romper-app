import { readFileSync } from 'node:fs';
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
  /** Jornada simulada da tela Hoje (padrão: dia 1 disponível, nada feito). */
  journey?: Partial<JourneyState>;
}

/** Dias da trilha simulada. Áudio de 20 s (arquivo real do seed): ouvido a partir de 16 s (80%). */
export const TRACK = {
  id: '11111111-1111-4111-8111-111111111111',
  title: 'Reconhecer',
  plannedDays: 21,
};
export const DAYS = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    number: 1,
    title: 'O primeiro olhar',
    question: 'O que você percebeu em você hoje?',
    activityTitle: 'Carta para você',
    instructions: 'Escreva três linhas para a mulher que você está se tornando.',
    minutes: 8,
    audioSeconds: 20,
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    number: 2,
    title: 'O que pesa',
    question: 'O que você carrega que não é seu?',
    activityTitle: 'A mochila',
    instructions: 'Liste três pesos que você aceita soltar esta semana.',
    minutes: 10,
    audioSeconds: 20,
  },
] as const;

export interface JourneyState {
  /** Índice em DAYS do dia atual (>= DAYS.length = aguardando conteúdo). */
  current: number;
  steps: { audio: boolean; question: boolean; activity: boolean };
  completedToday: number;
}

export interface MockState {
  signups: Record<string, unknown>[];
  consentInserts: Record<string, unknown>[];
  resets: string[];
  logouts: number;
  journey: JourneyState;
  audioReports: number[];
  activityCalls: number;
  answers: Record<string, unknown>[];
  /** true = toda chamada ao Supabase falha como sem internet (o app depende do cache). */
  offline: boolean;
}

const AUDIO_FILE = readFileSync(
  new URL('../../../supabase/seed-assets/audio-ficticio-01.mp3', import.meta.url),
);

function todayRow(journey: JourneyState) {
  const day = DAYS[journey.current];
  if (!day) {
    return {
      status: 'waiting_content',
      track_id: TRACK.id,
      completed_today: journey.completedToday,
    };
  }
  return {
    status: 'available',
    track_id: TRACK.id,
    track_day_id: day.id,
    day_number: day.number,
    title: day.title,
    available_from: '2026-12-05T07:00:00.000+00:00',
    publish_at: null,
    granted_free: true,
    audio_completed: journey.steps.audio,
    question_answered: journey.steps.question,
    activity_done: journey.steps.activity,
    completed_today: journey.completedToday,
    pace_hint: journey.completedToday >= 1,
  };
}

/** Espelho de private.try_complete_day: as 3 etapas feitas concluem o dia e abrem o próximo. */
function tryComplete(journey: JourneyState): boolean {
  const { audio, question, activity } = journey.steps;
  if (!(audio && question && activity)) return false;
  journey.current += 1;
  journey.completedToday += 1;
  journey.steps = { audio: false, question: false, activity: false };
  return true;
}

/** Arquivo de áudio com suporte a Range (206), como o Storage real: sem isso não dá para buscar. */
function serveAudio(route: Route, request: Request) {
  const total = AUDIO_FILE.length;
  const match = /bytes=(\d+)-(\d*)/.exec(request.headers().range ?? '');
  if (!match) {
    return route.fulfill({
      status: 200,
      headers: { 'content-type': 'audio/mpeg', 'accept-ranges': 'bytes' },
      body: AUDIO_FILE,
    });
  }
  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
  return route.fulfill({
    status: 206,
    headers: {
      'content-type': 'audio/mpeg',
      'accept-ranges': 'bytes',
      'content-range': `bytes ${String(start)}-${String(end)}/${String(total)}`,
    },
    body: AUDIO_FILE.subarray(start, end + 1),
  });
}

function eqParam(url: URL, column: string): string | null {
  const value = url.searchParams.get(column);
  return value?.startsWith('eq.') ? value.slice(3) : null;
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
  const state: MockState = {
    signups: [],
    consentInserts: [],
    resets: [],
    logouts: 0,
    journey: {
      current: 0,
      steps: { audio: false, question: false, activity: false },
      completedToday: 0,
      ...options.journey,
    },
    audioReports: [],
    activityCalls: 0,
    answers: [],
    offline: false,
  };
  const consents: ConsentRow[] = [...(options.consents ?? acceptedConsents())];
  const versions = options.versions ?? VERSIONS;
  const password = options.password ?? 'senha-correta-123';

  await page.route('https://e2e.supabase.test/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (state.offline) return route.abort('internetdisconnected');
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

    // Tela Hoje
    const journey = state.journey;
    if (path === '/rest/v1/rpc/get_today') return json(route, 200, todayRow(journey));
    if (path === '/rest/v1/rpc/record_audio_progress') {
      const position = Number(body?.p_position_seconds);
      state.audioReports.push(position);
      const day = DAYS[journey.current];
      if (day && position >= Math.ceil(day.audioSeconds * 0.8)) journey.steps.audio = true;
      const done = tryComplete(journey);
      return json(route, 200, { day_completed: done, ...todayRow(journey) });
    }
    if (path === '/rest/v1/rpc/mark_activity_done') {
      state.activityCalls += 1;
      journey.steps.activity = true;
      const done = tryComplete(journey);
      return json(route, 200, { day_completed: done, ...todayRow(journey) });
    }
    if (path === '/rest/v1/tracks') {
      const row = { title: TRACK.title, planned_days: TRACK.plannedDays };
      return json(route, 200, wantsObject(request) ? row : [row]);
    }
    if (path === '/rest/v1/day_contents') {
      const day = DAYS.find((d) => d.id === eqParam(url, 'track_day_id'));
      if (!day) return json(route, 406, { code: 'PGRST116', message: 'no rows' });
      const row = {
        audio_path: `seed/reconhecer-dia-0${String(day.number)}.mp3`,
        audio_duration_seconds: day.audioSeconds,
        reflection_question: day.question,
        activity_title: day.activityTitle,
        activity_instructions: day.instructions,
        activity_minutes: day.minutes,
      };
      return json(route, 200, wantsObject(request) ? row : [row]);
    }
    if (path === '/rest/v1/journal_entries') {
      if (request.method() === 'POST') {
        const row = body ?? {};
        state.answers.push(row);
        if (row.kind === 'reflection_answer') {
          journey.steps.question = true;
          tryComplete(journey);
        }
        return route.fulfill({ status: 201 });
      }
      const dayId = eqParam(url, 'track_day_id');
      const rows = state.answers
        .filter((a) => a.track_day_id === dayId)
        .map((a) => ({ client_id: a.client_id, body: a.body }));
      if (wantsObject(request)) {
        const [row] = rows;
        return row
          ? json(route, 200, row)
          : json(route, 406, { code: 'PGRST116', message: 'no rows' });
      }
      return json(route, 200, rows);
    }
    if (path.startsWith('/storage/v1/object/sign/audios/')) {
      if (request.method() === 'POST') {
        const object = path.slice('/storage/v1/object/sign/audios/'.length);
        return json(route, 200, { signedURL: `/object/sign/audios/${object}?token=e2e` });
      }
      return serveAudio(route, request);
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
