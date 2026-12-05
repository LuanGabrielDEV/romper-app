import { z } from 'zod';
import { parseContract } from './contract';
import { Constants } from './database.types';
import { id } from './schemas';

/** Etapas do Método ROMPER, na ordem (enum romper_stage do banco). */
export type RomperStage = (typeof Constants.public.Enums.romper_stage)[number];
const stage = z.enum(Constants.public.Enums.romper_stage);

export interface AssessmentQuestion {
  id: string;
  prompt: string;
  position: number;
}

export interface AssessmentAnswer {
  questionId: string;
  value: number;
}

export interface AssessmentResult {
  recommendedStage: RomperStage;
  recommendedTrackId: string;
}

export interface TrackSummary {
  id: string;
  stage: RomperStage;
  position: number;
  title: string;
  subtitle: string | null;
}

/** Onde a usuária está na entrada: decide qual tela da avaliação abrir. */
export interface OnboardingProfile {
  recommendedStage: RomperStage | null;
  currentTrackId: string | null;
}

const likert = z.number().int().min(1).max(5);

const questionsSchema = z.array(
  z.object({ id, prompt: z.string().min(1), position: z.number().int().positive() }),
);
const answersSchema = z.array(z.object({ question_id: id, value: likert }));
const resultSchema = z.object({ recommended_stage: stage, recommended_track_id: id });
const tracksSchema = z.array(
  z.object({
    id,
    stage,
    position: z.number().int().min(1).max(4),
    title: z.string().min(1),
    subtitle: z.string().nullable(),
  }),
);
const profileSchema = z.object({
  recommended_stage: stage.nullable(),
  current_track_id: id.nullable(),
});

/** Perguntas ativas, sempre na ordem de `position` (a ordem que a administradora definiu). */
export function parseQuestions(raw: unknown): AssessmentQuestion[] {
  // Cópia ordenada (sem toSorted: iPhones com iOS 15 ainda não têm)
  return [...parseContract(questionsSchema, raw, 'assessment_questions')].sort(
    (a, b) => a.position - b.position,
  );
}

export function parseAnswers(raw: unknown): AssessmentAnswer[] {
  return parseContract(answersSchema, raw, 'assessment_answers').map((row) => ({
    questionId: row.question_id,
    value: row.value,
  }));
}

export function parseAssessmentResult(raw: unknown): AssessmentResult {
  const row = parseContract(resultSchema, raw, 'finish_assessment');
  return { recommendedStage: row.recommended_stage, recommendedTrackId: row.recommended_track_id };
}

/** Trilhas publicadas, na ordem do método. */
export function parseTracks(raw: unknown): TrackSummary[] {
  return [...parseContract(tracksSchema, raw, 'tracks')].sort((a, b) => a.position - b.position);
}

export function parseOnboardingProfile(raw: unknown): OnboardingProfile {
  const row = parseContract(profileSchema, raw, 'profiles');
  return { recommendedStage: row.recommended_stage, currentTrackId: row.current_track_id };
}

/** Índice da primeira pergunta sem resposta (retomar a tentativa aberta); fim = total. */
export function firstUnanswered(
  questions: readonly AssessmentQuestion[],
  answers: readonly AssessmentAnswer[],
): number {
  const answered = new Set(answers.map((a) => a.questionId));
  const index = questions.findIndex((q) => !answered.has(q.id));
  return index === -1 ? questions.length : index;
}

/**
 * Trilhas que ela pode escolher no lugar da recomendada: só as ANTERIORES (RN-07).
 * Uma trilha posterior nunca é oferecida.
 */
export function earlierTracks(
  tracks: readonly TrackSummary[],
  recommended: RomperStage,
): TrackSummary[] {
  const limit = tracks.find((t) => t.stage === recommended)?.position;
  return limit === undefined ? [] : tracks.filter((t) => t.position < limit);
}
