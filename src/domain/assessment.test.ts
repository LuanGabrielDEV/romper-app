import { describe, expect, it } from 'vitest';
import {
  earlierTracks,
  firstUnanswered,
  parseAnswers,
  parseAssessmentResult,
  parseOnboardingProfile,
  parseQuestions,
  parseTracks,
  type TrackSummary,
} from './assessment';
import { ContractError } from './contract';

const Q = (n: number) => `a0000000-0000-4000-8000-00000000000${String(n)}`;
const T = (n: number) => `b0000000-0000-4000-8000-00000000000${String(n)}`;

const TRACKS: TrackSummary[] = [
  { id: T(1), stage: 'reconhecer', position: 1, title: 'Reconhecer', subtitle: null },
  { id: T(2), stage: 'romper', position: 2, title: 'Romper', subtitle: null },
  { id: T(3), stage: 'mudar_relacao', position: 3, title: 'Mudar a Relação', subtitle: null },
  { id: T(4), stage: 'partir_acao', position: 4, title: 'Partir para a Ação', subtitle: null },
];

describe('parseQuestions', () => {
  it('ordena pela posição definida pela administradora', () => {
    const questions = parseQuestions([
      { id: Q(2), prompt: 'Segunda', position: 2 },
      { id: Q(1), prompt: 'Primeira', position: 1 },
    ]);
    expect(questions.map((q) => q.prompt)).toEqual(['Primeira', 'Segunda']);
  });

  it('recusa pergunta sem texto', () => {
    expect(() => parseQuestions([{ id: Q(1), prompt: '', position: 1 }])).toThrow(ContractError);
  });
});

describe('parseAnswers', () => {
  it('aceita só a escala 1 a 5', () => {
    expect(parseAnswers([{ question_id: Q(1), value: 4 }])).toEqual([
      { questionId: Q(1), value: 4 },
    ]);
    expect(() => parseAnswers([{ question_id: Q(1), value: 6 }])).toThrow(ContractError);
  });
});

describe('parseAssessmentResult', () => {
  it('lê a etapa e a trilha recomendadas', () => {
    expect(
      parseAssessmentResult({
        recommended_stage: 'reconhecer',
        recommended_track_id: T(1),
        stage_scores: { reconhecer: 0.4 },
      }),
    ).toEqual({ recommendedStage: 'reconhecer', recommendedTrackId: T(1) });
  });

  it('recusa etapa desconhecida', () => {
    expect(() =>
      parseAssessmentResult({ recommended_stage: 'outra', recommended_track_id: T(1) }),
    ).toThrow(ContractError);
  });
});

describe('parseTracks e parseOnboardingProfile', () => {
  it('trilhas na ordem do método', () => {
    const tracks = parseTracks([...TRACKS].reverse());
    expect(tracks.map((t) => t.position)).toEqual([1, 2, 3, 4]);
  });

  it('perfil ainda sem avaliação', () => {
    expect(parseOnboardingProfile({ recommended_stage: null, current_track_id: null })).toEqual({
      recommendedStage: null,
      currentTrackId: null,
    });
  });
});

describe('firstUnanswered (retomar a tentativa aberta)', () => {
  const questions = [1, 2, 3].map((n) => ({ id: Q(n), prompt: `P${String(n)}`, position: n }));

  it('começa do início sem respostas', () => {
    expect(firstUnanswered(questions, [])).toBe(0);
  });

  it('volta na primeira sem resposta, mesmo fora de ordem', () => {
    expect(
      firstUnanswered(questions, [
        { questionId: Q(1), value: 3 },
        { questionId: Q(3), value: 2 },
      ]),
    ).toBe(1);
  });

  it('tudo respondido = vai para a confiança', () => {
    expect(
      firstUnanswered(
        questions,
        questions.map((q) => ({ questionId: q.id, value: 4 })),
      ),
    ).toBe(3);
  });
});

describe('earlierTracks (RN-07)', () => {
  it('recomendada Romper: só Reconhecer como alternativa', () => {
    expect(earlierTracks(TRACKS, 'romper').map((t) => t.stage)).toEqual(['reconhecer']);
  });

  it('recomendada Reconhecer: nenhuma alternativa (nunca uma posterior)', () => {
    expect(earlierTracks(TRACKS, 'reconhecer')).toEqual([]);
  });

  it('recomendada Partir para a Ação: as três anteriores', () => {
    expect(earlierTracks(TRACKS, 'partir_acao')).toHaveLength(3);
  });
});
