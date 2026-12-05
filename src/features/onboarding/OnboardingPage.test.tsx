import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe';
import { AuthContext, type AuthState } from '../auth/AuthContext';
import { OnboardingPage } from './OnboardingPage';

/** Supabase simulado na fronteira da rede. */
const rpc = vi.fn<(name: string, args?: Record<string, unknown>) => Promise<unknown>>();
const upsert = vi.fn<(table: string, row: unknown, options: unknown) => void>();
const tables: Record<string, unknown> = {};

function builder(table: string) {
  const result = () => Promise.resolve({ data: tables[table], error: null });
  const query = {
    select: () => query,
    eq: () => query,
    order: () => query,
    single: result,
    then: (resolve: (value: unknown) => unknown) => result().then(resolve),
    upsert: (row: unknown, options: unknown) => {
      upsert(table, row, options);
      return Promise.resolve({ error: null });
    },
  };
  return query;
}

vi.mock('../../lib/supabase', () => ({ getSupabase: () => ({ rpc, from: builder }) }));

const ATTEMPT = 'c0000000-0000-4000-8000-000000000001';
const Q = (n: number) => `a0000000-0000-4000-8000-00000000000${String(n)}`;
const T = (n: number) => `b0000000-0000-4000-8000-00000000000${String(n)}`;

const TODAY = {
  status: 'available',
  track_id: T(1),
  track_day_id: 'd0000000-0000-4000-8000-000000000001',
  day_number: 1,
  title: 'O primeiro olhar',
  available_from: '2026-12-05T07:00:00.000+00:00',
  publish_at: null,
  granted_free: true,
  audio_completed: false,
  question_answered: false,
  activity_done: false,
  completed_today: 0,
  pace_hint: false,
};

const SIGNED_IN: AuthState = {
  status: 'signed_in',
  userId: 'u-1',
  email: 'ana@teste.local',
  displayName: 'Ana',
};

interface Setup {
  profile?: { recommended_stage: string | null; current_track_id: string | null };
  answered?: { question_id: string; value: number }[];
  recommended?: string;
}

function setup({ profile, answered = [], recommended = 'reconhecer' }: Setup = {}) {
  tables['profiles'] = profile ?? { recommended_stage: null, current_track_id: null };
  tables['assessment_questions'] = [
    { id: Q(3), prompt: 'Tenho clareza do próximo passo.', position: 3 },
    { id: Q(1), prompt: 'Percebo o que sinto no dia a dia.', position: 1 },
    { id: Q(2), prompt: 'Consigo dizer não sem culpa.', position: 2 },
  ];
  tables['tracks'] = [
    { id: T(1), stage: 'reconhecer', position: 1, title: 'Reconhecer', subtitle: null },
    { id: T(2), stage: 'romper', position: 2, title: 'Romper', subtitle: null },
    { id: T(3), stage: 'mudar_relacao', position: 3, title: 'Mudar a Relação', subtitle: null },
    { id: T(4), stage: 'partir_acao', position: 4, title: 'Partir para a Ação', subtitle: null },
  ];
  tables['assessment_answers'] = answered;
  rpc.mockImplementation((name) => {
    if (name === 'start_assessment') return Promise.resolve({ data: ATTEMPT, error: null });
    if (name === 'finish_assessment') {
      return Promise.resolve({
        data: {
          recommended_stage: recommended,
          recommended_track_id: T(1),
          stage_scores: {},
        },
        error: null,
      });
    }
    if (name === 'start_track') return Promise.resolve({ data: TODAY, error: null });
    return Promise.resolve({ data: null, error: { message: `sem simulação: ${name}` } });
  });

  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <AuthContext.Provider value={SIGNED_IN}>
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/onboarding']}>
          <Routes>
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="/hoje" element={<p>Tela Hoje</p>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </AuthContext.Provider>,
  );
  return { ...view, client };
}

const radio = (name: RegExp) => screen.getByRole('radio', { name });
const proceed = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
};

beforeEach(() => {
  rpc.mockReset();
  upsert.mockReset();
});

describe('OnboardingPage · avaliação', () => {
  it('abre nas boas-vindas com o número de perguntas', async () => {
    const { container } = setup();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Vamos começar por você.' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/São 3 frases curtas/)).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('uma pergunta por tela, na ordem; pede uma escolha; grava com upsert e volta mantendo a resposta', async () => {
    const { container } = setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Começar minha avaliação' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Percebo o que sinto no dia a dia.' }),
    ).toHaveFocus();
    expect(screen.getByText('1 de 3')).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);

    proceed();
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha uma opção para continuar.');
    expect(upsert).not.toHaveBeenCalled();

    fireEvent.click(radio(/^4/));
    proceed();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Consigo dizer não sem culpa.' }),
    ).toBeInTheDocument();
    expect(upsert).toHaveBeenCalledWith(
      'assessment_answers',
      { attempt_id: ATTEMPT, question_id: Q(1), value: 4 },
      { onConflict: 'attempt_id,question_id' },
    );

    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Percebo o que sinto no dia a dia.' }),
    ).toBeInTheDocument();
    expect(radio(/^4/)).toHaveAttribute('aria-checked', 'true');
  });

  it('retoma a tentativa aberta na primeira pergunta sem resposta', async () => {
    setup({
      answered: [
        { question_id: Q(1), value: 2 },
        { question_id: Q(2), value: 3 },
      ],
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Começar minha avaliação' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Tenho clareza do próximo passo.' }),
    ).toBeInTheDocument();
    expect(screen.getByText('3 de 3')).toBeInTheDocument();
  });

  it('termina com a confiança 0–10 e mostra a trilha recomendada (sem opção posterior)', async () => {
    setup({
      answered: [1, 2].map((n) => ({ question_id: Q(n), value: 2 })),
      recommended: 'reconhecer',
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Começar minha avaliação' }));
    await screen.findByRole('heading', { name: 'Tenho clareza do próximo passo.' });
    fireEvent.click(radio(/^5/));
    proceed();

    const confianca = await screen.findByRole('radiogroup', {
      name: /De 0 a 10, quanto você confia/,
    });
    expect(confianca).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ver minha trilha' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha uma opção para continuar.');
    fireEvent.click(screen.getByRole('radio', { name: '7' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ver minha trilha' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sua trilha: Reconhecer' }),
    ).toBeInTheDocument();
    expect(rpc).toHaveBeenCalledWith('finish_assessment', {
      p_attempt_id: ATTEMPT,
      p_confidence: 7,
    });
    expect(
      screen.queryByRole('button', { name: 'Prefiro começar por outra trilha' }),
    ).not.toBeInTheDocument();
  });
});

describe('OnboardingPage · resultado e escolha da trilha', () => {
  it('avaliação feita sem trilha iniciada: abre direto no resultado', async () => {
    setup({ profile: { recommended_stage: 'mudar_relacao', current_track_id: null } });
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sua trilha: Mudar a Relação' }),
    ).toBeInTheDocument();
  });

  it('"começar por outra" oferece só as trilhas anteriores e inicia a escolhida', async () => {
    const { client } = setup({ profile: { recommended_stage: 'romper', current_track_id: null } });
    fireEvent.click(
      await screen.findByRole('button', { name: 'Prefiro começar por outra trilha' }),
    );
    const opcoes = screen.getAllByRole('button', { name: /^Começar por / });
    expect(opcoes.map((b) => b.textContent)).toEqual(['Começar por Reconhecer']);
    expect(screen.queryByText(/Mudar a Relação|Partir para a Ação/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Começar por Reconhecer' }));
    expect(await screen.findByText('Tela Hoje')).toBeInTheDocument();
    expect(rpc).toHaveBeenCalledWith('start_track', { p_track_id: T(1) });
    expect(client.getQueryData(['today', 'u-1'])).toEqual(TODAY);
  });

  it('"Começar meu primeiro dia" inicia a trilha recomendada', async () => {
    setup({ profile: { recommended_stage: 'romper', current_track_id: null } });
    fireEvent.click(await screen.findByRole('button', { name: 'Começar meu primeiro dia' }));
    await waitFor(() => {
      expect(rpc).toHaveBeenCalledWith('start_track', { p_track_id: T(2) });
    });
    expect(await screen.findByText('Tela Hoje')).toBeInTheDocument();
  });

  it('quem já tem trilha em andamento vai para o Hoje', async () => {
    setup({ profile: { recommended_stage: 'reconhecer', current_track_id: T(1) } });
    expect(await screen.findByText('Tela Hoje')).toBeInTheDocument();
  });
});
