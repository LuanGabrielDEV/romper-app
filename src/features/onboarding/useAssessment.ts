import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  parseAnswers,
  parseOnboardingProfile,
  parseQuestions,
  parseTracks,
  type AssessmentAnswer,
  type AssessmentQuestion,
  type AssessmentResult,
  type OnboardingProfile,
  type TrackSummary,
} from '../../domain/assessment';
import type { DomainError } from '../../lib/errors';
import { queryKeys } from '../../lib/query';
import { useAuth } from '../auth/AuthContext';
import {
  fetchAnswersRaw,
  fetchOnboardingProfileRaw,
  fetchQuestionsRaw,
  fetchTracksRaw,
  finishAssessment,
  saveAssessmentAnswer,
  startAssessment,
  startTrack,
} from './api';

function useUserId(): string {
  const auth = useAuth();
  return auth.status === 'signed_in' ? auth.userId : '';
}

/** Valida antes de guardar no cache; o parser roda de novo no `select` (dados crus no cache). */
function validated(fetchRaw: () => Promise<unknown>, parse: (raw: unknown) => unknown) {
  return async () => {
    const raw = await fetchRaw();
    parse(raw);
    return raw;
  };
}

export function useOnboardingProfile() {
  const userId = useUserId();
  return useQuery<unknown, DomainError, OnboardingProfile>({
    queryKey: queryKeys.onboarding(userId),
    queryFn: validated(() => fetchOnboardingProfileRaw(userId), parseOnboardingProfile),
    select: parseOnboardingProfile,
    enabled: userId !== '',
  });
}

export function useQuestions() {
  const userId = useUserId();
  return useQuery<unknown, DomainError, AssessmentQuestion[]>({
    queryKey: queryKeys.questions(userId),
    queryFn: validated(fetchQuestionsRaw, parseQuestions),
    select: parseQuestions,
    enabled: userId !== '',
  });
}

export function useTracks() {
  const userId = useUserId();
  return useQuery<unknown, DomainError, TrackSummary[]>({
    queryKey: queryKeys.tracks(userId),
    queryFn: validated(fetchTracksRaw, parseTracks),
    select: parseTracks,
    enabled: userId !== '',
    staleTime: 60 * 60 * 1000,
  });
}

/** Abre (ou retoma) a tentativa e traz o que já foi respondido nela. */
export function useStartAssessment() {
  return useMutation<{ attemptId: string; answers: AssessmentAnswer[] }, DomainError>({
    mutationFn: async () => {
      const attemptId = await startAssessment();
      return { attemptId, answers: parseAnswers(await fetchAnswersRaw(attemptId)) };
    },
  });
}

export function useSaveAnswer() {
  return useMutation<
    Awaited<ReturnType<typeof saveAssessmentAnswer>>,
    DomainError,
    Parameters<typeof saveAssessmentAnswer>[0]
  >({ mutationFn: saveAssessmentAnswer });
}

export function useFinishAssessment() {
  const userId = useUserId();
  const client = useQueryClient();
  return useMutation<AssessmentResult, DomainError, { attemptId: string; confidence: number }>({
    mutationFn: ({ attemptId, confidence }) => finishAssessment(attemptId, confidence),
    onSuccess: () => {
      // O perfil passa a ter a etapa recomendada: reabrir o app leva direto ao resultado
      void client.invalidateQueries({ queryKey: queryKeys.onboarding(userId) });
    },
  });
}

/** Inicia a trilha escolhida; a resposta (get_today) já vira o estado da tela Hoje. */
export function useStartTrack() {
  const userId = useUserId();
  const client = useQueryClient();
  return useMutation<unknown, DomainError, string>({
    mutationFn: startTrack,
    onSuccess: (today) => {
      client.setQueryData(queryKeys.today(userId), today);
      void client.invalidateQueries({ queryKey: queryKeys.onboarding(userId) });
    },
  });
}
