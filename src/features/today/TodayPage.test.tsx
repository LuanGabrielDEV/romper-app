import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe';
import { AuthContext, type AuthState } from '../auth/AuthContext';
import { TodayPage } from './TodayPage';

/** Supabase simulado na fronteira da rede: RPCs, tabelas e Storage. */
const rpc = vi.fn();
const upsert = vi.fn<(table: string, row: unknown, options: unknown) => void>();
const tables: Record<string, unknown> = {};

function builder(table: string) {
  const query = {
    select: () => query,
    eq: () => query,
    single: () => Promise.resolve({ data: tables[table], error: null }),
    maybeSingle: () => Promise.resolve({ data: tables[table] ?? null, error: null }),
    upsert: (row: unknown, options: unknown) => {
      upsert(table, row, options);
      return Promise.resolve({ error: null });
    },
  };
  return query;
}

vi.mock('../../lib/supabase', () => ({
  getSupabase: () => ({
    rpc,
    from: builder,
    storage: {
      from: () => ({
        createSignedUrl: (path: string) =>
          Promise.resolve({ data: { signedUrl: `https://audio.test/${path}` }, error: null }),
      }),
    },
  }),
}));

const TRACK_ID = '11111111-1111-4111-8111-111111111111';
const DAY_1 = '22222222-2222-4222-8222-222222222201';
const DAY_2 = '22222222-2222-4222-8222-222222222202';

function day(overrides: Record<string, unknown> = {}) {
  return {
    status: 'available',
    track_id: TRACK_ID,
    track_day_id: DAY_1,
    day_number: 1,
    title: 'O primeiro olhar',
    available_from: '2026-12-05T07:00:00.123+00:00',
    publish_at: null,
    granted_free: true,
    audio_completed: false,
    question_answered: false,
    activity_done: false,
    completed_today: 0,
    pace_hint: false,
    ...overrides,
  };
}

const SIGNED_IN: AuthState = {
  status: 'signed_in',
  userId: 'u-1',
  email: 'mariana@teste.local',
  displayName: 'Mariana Souza',
};

function renderToday() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <AuthContext.Provider value={SIGNED_IN}>
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <TodayPage />
        </MemoryRouter>
      </QueryClientProvider>
    </AuthContext.Provider>,
  );
}

/** get_today devolve `estado`; as RPCs de etapa devolvem `{ day_completed } + get_today()`. */
function serve(estado: () => Record<string, unknown>, after?: Record<string, unknown>) {
  rpc.mockImplementation((name: string) => {
    if (name === 'get_today') return Promise.resolve({ data: estado(), error: null });
    return Promise.resolve({ data: { day_completed: false, ...after }, error: null });
  });
}

beforeEach(() => {
  rpc.mockReset();
  upsert.mockReset();
  tables['tracks'] = { title: 'Reconhecer', planned_days: 21 };
  tables['day_contents'] = {
    audio_path: 'seed/reconhecer-dia-01.mp3',
    audio_duration_seconds: 180,
    reflection_question: 'O que você percebeu em você hoje?',
    activity_title: 'Carta para você',
    activity_instructions: 'Escreva três linhas para a mulher que você está se tornando.',
    activity_minutes: 8,
  };
  delete tables['journal_entries'];
});

describe('TodayPage · dia disponível', () => {
  it('mostra saudação, progresso da trilha e as 3 etapas', async () => {
    serve(() => day());
    const { container } = renderToday();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/, Mariana$/);
    expect(await screen.findByText('Dia 1 de 21')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '0% da trilha Reconhecer' })).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'O primeiro olhar', level: 2 }),
    ).toBeInTheDocument();
    expect(screen.getByText('Áudio do dia · 3 min')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'O que você percebeu em você hoje?' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Atividade prática/ })).toHaveTextContent('8 min');
    expect(await screen.findByLabelText('Ouvir: O primeiro olhar')).toHaveAttribute(
      'src',
      'https://audio.test/seed/reconhecer-dia-01.mp3',
    );
    expect(screen.queryByLabelText('Sobre o seu ritmo')).not.toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('responder grava no diário com client_id e NÃO marca a atividade (D-08)', async () => {
    let estado = day();
    serve(() => estado);
    renderToday();
    fireEvent.click(await screen.findByRole('button', { name: /Responder/ }));
    const sheet = await screen.findByRole('dialog', { name: 'Pergunta do dia' });
    fireEvent.change(within(sheet).getByLabelText(/Sua resposta/), {
      target: { value: '  Percebi que me cobro demais.  ' },
    });
    estado = day({ question_answered: true });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Salvar minha resposta' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(upsert).toHaveBeenCalledTimes(1);
    const [table, row, options] = upsert.mock.calls[0] ?? [];
    expect(table).toBe('journal_entries');
    expect(row).toMatchObject({
      user_id: 'u-1',
      kind: 'reflection_answer',
      track_day_id: DAY_1,
      body: 'Percebi que me cobro demais.',
    });
    expect((row as { client_id: string }).client_id).toMatch(/^[0-9a-f-]{36}$/);
    expect(options).toEqual({ onConflict: 'user_id,client_id' });
    expect(rpc).not.toHaveBeenCalledWith('mark_activity_done', expect.anything());
    expect(await screen.findByText('Pergunta do dia · respondida')).toBeInTheDocument();
    expect(screen.getByText('Percebi que me cobro demais.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Atividade prática/ })).toHaveTextContent('8 min');
  });

  it('editar reaproveita o mesmo client_id (atualiza a mesma resposta)', async () => {
    tables['journal_entries'] = {
      client_id: '5b1c2f3e-4d5a-4b6c-8d7e-9f0a1b2c3d4e',
      body: 'Primeira versão.',
    };
    serve(() => day({ question_answered: true }));
    renderToday();
    fireEvent.click(await screen.findByRole('button', { name: /Editar minha resposta/ }));
    const sheet = await screen.findByRole('dialog', { name: 'Pergunta do dia' });
    const field = within(sheet).getByLabelText(/Sua resposta/);
    expect(field).toHaveValue('Primeira versão.');
    fireEvent.change(field, { target: { value: 'Segunda versão.' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Salvar minha resposta' }));
    await waitFor(() => {
      expect(upsert).toHaveBeenCalledTimes(1);
    });
    expect(upsert.mock.calls[0]?.[1]).toMatchObject({
      client_id: '5b1c2f3e-4d5a-4b6c-8d7e-9f0a1b2c3d4e',
      body: 'Segunda versão.',
    });
  });

  it('resposta vazia não é enviada', async () => {
    serve(() => day());
    renderToday();
    fireEvent.click(await screen.findByRole('button', { name: /Responder/ }));
    const sheet = await screen.findByRole('dialog', { name: 'Pergunta do dia' });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Salvar minha resposta' }));
    expect(
      await within(sheet).findByText('Escreva algumas palavras antes de salvar.'),
    ).toBeVisible();
    expect(upsert).not.toHaveBeenCalled();
  });

  it('a última etapa conclui o dia: celebração e o dia 2 com o aviso de ritmo', async () => {
    serve(() => day({ audio_completed: true, question_answered: true }), {
      ...day({
        track_day_id: DAY_2,
        day_number: 2,
        title: 'O que pesa',
        completed_today: 1,
        pace_hint: true,
      }),
      day_completed: true,
    });
    renderToday();
    fireEvent.click(await screen.findByRole('button', { name: /Atividade prática/ }));
    const sheet = await screen.findByRole('dialog', { name: 'Carta para você' });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Fiz a atividade' }));

    const celebration = await screen.findByRole('dialog', { name: 'Mais um passo seu.' });
    expect(within(celebration).getByText('Dia 1 concluído')).toBeInTheDocument();
    expect(rpc).toHaveBeenCalledWith('mark_activity_done', { p_track_day_id: DAY_1 });

    fireEvent.click(within(celebration).getByRole('button', { name: 'Voltar para o início' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByRole('heading', { name: 'O que pesa' })).toBeInTheDocument();
    expect(screen.getByText('Dia 2 de 21')).toBeInTheDocument();
    expect(screen.getByLabelText('Sobre o seu ritmo')).toBeInTheDocument();
    expect(screen.getByText('Seguir mesmo assim, se quiser.')).toBeInTheDocument();
  });

  it('envia o progresso do áudio a cada 15 s e ao pausar', async () => {
    serve(() => day());
    renderToday();
    const audio = await screen.findByLabelText<HTMLAudioElement>('Ouvir: O primeiro olhar');
    const at = (seconds: number) => {
      Object.defineProperty(audio, 'currentTime', { value: seconds, configurable: true });
    };
    at(14.5);
    fireEvent.timeUpdate(audio);
    at(15.3);
    fireEvent.timeUpdate(audio);
    at(22.9);
    fireEvent.pause(audio);
    await waitFor(() => {
      expect(rpc).toHaveBeenCalledWith('record_audio_progress', {
        p_track_day_id: DAY_1,
        p_position_seconds: 22,
      });
    });
    const posicoes = rpc.mock.calls
      .filter(([name]) => name === 'record_audio_progress')
      .map(([, args]) => (args as { p_position_seconds: number }).p_position_seconds);
    expect(posicoes).toEqual([15, 22]);
  });

  it('áudio já ouvido: rótulo muda e não envia mais progresso', async () => {
    serve(() => day({ audio_completed: true }));
    renderToday();
    expect(await screen.findByText('Áudio do dia · ouvido')).toBeInTheDocument();
    const audio = await screen.findByLabelText<HTMLAudioElement>('Ouvir: O primeiro olhar');
    Object.defineProperty(audio, 'currentTime', { value: 40, configurable: true });
    fireEvent.pause(audio);
    expect(rpc).not.toHaveBeenCalledWith('record_audio_progress', expect.anything());
  });
});

describe('TodayPage · outros estados', () => {
  it('needs_assessment convida para a avaliação', async () => {
    serve(() => ({ status: 'needs_assessment' }));
    renderToday();
    expect(await screen.findByRole('link', { name: 'Começar minha avaliação' })).toHaveAttribute(
      'href',
      '/onboarding',
    );
  });

  it('waiting_calendar diz quando abre e sugere o diário', async () => {
    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    amanha.setHours(4, 0, 0, 0);
    serve(() => day({ status: 'waiting_calendar', available_from: amanha.toISOString() }));
    renderToday();
    expect(
      await screen.findByRole('heading', { name: 'Seu próximo passo abre amanhã, às 4h.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir meu diário' })).toHaveAttribute(
      'href',
      '/diario',
    );
  });

  it('waiting_content com data de publicação', async () => {
    serve(() => day({ status: 'waiting_content', publish_at: '2026-12-09T15:00:00.000+00:00' }));
    renderToday();
    expect(await screen.findByText('Chega em 9 de dezembro.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Rever minha trilha' })).toBeInTheDocument();
  });

  it('waiting_content sem dia cadastrado', async () => {
    serve(() => ({ status: 'waiting_content', track_id: TRACK_ID, completed_today: 0 }));
    renderToday();
    expect(
      await screen.findByText('Assim que ele estiver pronto, ele aparece aqui.'),
    ).toBeInTheDocument();
  });

  it('paywall mostra o provisório, sem conteúdo do dia', async () => {
    serve(() => day({ status: 'paywall', day_number: 8, granted_free: false }));
    renderToday();
    expect(
      await screen.findByRole('heading', { name: 'Sua jornada continua daqui.' }),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: /Atividade prática/ })).not.toBeInTheDocument();
  });

  it('journey_completed leva para a evolução', async () => {
    serve(() => ({ status: 'journey_completed', track_id: TRACK_ID, completed_today: 0 }));
    renderToday();
    expect(
      await screen.findByRole('heading', { name: 'Você atravessou as quatro trilhas.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver minha evolução' })).toHaveAttribute(
      'href',
      '/evolucao',
    );
  });

  it('erro sem dados guardados: mensagem acolhedora e tentar de novo', async () => {
    rpc.mockResolvedValueOnce({
      data: null,
      error: { message: 'Failed to fetch', code: '', details: '', hint: '' },
    });
    renderToday();
    expect(await screen.findByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    expect(screen.queryByText(/Failed to fetch/)).not.toBeInTheDocument();
  });
});
