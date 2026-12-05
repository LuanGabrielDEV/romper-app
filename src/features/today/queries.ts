import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  parseDayContent,
  parseReflectionAnswer,
  parseTrackInfo,
  type DayContent,
  type ReflectionAnswer,
  type TrackInfo,
} from '../../domain/day';
import { parseToday } from '../../domain/today';
import type { DomainError } from '../../lib/errors';
import { queryKeys } from '../../lib/query';
import { useAuth } from '../auth/AuthContext';
import {
  AUDIO_URL_TTL_SECONDS,
  fetchAnswerRaw,
  fetchDayContentRaw,
  fetchTrackRaw,
  markActivityDone,
  recordAudioProgress,
  saveAnswer,
  signAudioUrl,
} from './api';
import { fetchTodayRaw } from './useToday';

function completedToday(raw: unknown): number {
  const today = parseToday(raw);
  return 'completedToday' in today ? today.completedToday : 0;
}

function useUserId(): string {
  const auth = useAuth();
  return auth.status === 'signed_in' ? auth.userId : '';
}

/** Valida antes de guardar e devolve a resposta crua (o parser roda no `select`). */
function validated(fetchRaw: () => Promise<unknown>, parse: (raw: unknown) => unknown) {
  return async () => {
    const raw = await fetchRaw();
    parse(raw);
    return raw;
  };
}

export function useTrackInfo(trackId: string) {
  const userId = useUserId();
  return useQuery<unknown, DomainError, TrackInfo>({
    queryKey: queryKeys.track(userId, trackId),
    queryFn: validated(() => fetchTrackRaw(trackId), parseTrackInfo),
    select: parseTrackInfo,
    enabled: userId !== '',
    staleTime: 60 * 60 * 1000,
  });
}

export function useDayContent(trackDayId: string) {
  const userId = useUserId();
  return useQuery<unknown, DomainError, DayContent>({
    queryKey: queryKeys.dayContent(userId, trackDayId),
    queryFn: validated(() => fetchDayContentRaw(trackDayId), parseDayContent),
    select: parseDayContent,
    enabled: userId !== '',
  });
}

export function useAnswer(trackDayId: string) {
  const userId = useUserId();
  return useQuery<unknown, DomainError, ReflectionAnswer | null>({
    queryKey: queryKeys.answer(userId, trackDayId),
    queryFn: validated(() => fetchAnswerRaw(trackDayId), parseReflectionAnswer),
    select: parseReflectionAnswer,
    enabled: userId !== '',
  });
}

export function useAudioUrl(audioPath: string | null) {
  const userId = useUserId();
  return useQuery<string, DomainError>({
    queryKey: queryKeys.audioUrl(userId, audioPath ?? ''),
    queryFn: () => signAudioUrl(audioPath ?? ''),
    enabled: userId !== '' && audioPath !== null,
    // Renova antes de o link assinado vencer
    staleTime: (AUDIO_URL_TTL_SECONDS - 10 * 60) * 1000,
  });
}

/** Etapas do dia em fila única: respostas fora de ordem nunca desfazem um estado mais novo. */
const STEPS_SCOPE = { id: 'today-steps' };

/**
 * Mutações das 3 etapas (independentes, D-08). Cada uma devolve se o DIA foi concluído agora,
 * decisão do banco. A tela Hoje é atualizada com a resposta do próprio banco.
 */
export function useDaySteps(trackDayId: string, onDayCompleted: (dayNumber: number) => void) {
  const userId = useUserId();
  const client = useQueryClient();
  const todayKey = queryKeys.today(userId);

  function currentDayNumber(): number | null {
    const raw = client.getQueryData(todayKey);
    if (raw === undefined) return null;
    const today = parseToday(raw);
    return 'day' in today && today.day ? today.day.dayNumber : null;
  }

  function apply(raw: unknown, dayCompleted: boolean, dayNumber: number | null) {
    client.setQueryData(todayKey, raw);
    if (dayCompleted && dayNumber !== null) onDayCompleted(dayNumber);
  }

  const audio = useMutation<
    { raw: unknown; dayCompleted: boolean },
    DomainError,
    number,
    number | null
  >({
    scope: STEPS_SCOPE,
    onMutate: () => currentDayNumber(),
    mutationFn: (position) => recordAudioProgress(trackDayId, position),
    onSuccess: ({ raw, dayCompleted }, _position, dayNumber) => {
      apply(raw, dayCompleted, dayNumber ?? null);
    },
  });

  const activity = useMutation<
    { raw: unknown; dayCompleted: boolean },
    DomainError,
    undefined,
    number | null
  >({
    scope: STEPS_SCOPE,
    onMutate: () => currentDayNumber(),
    mutationFn: () => markActivityDone(trackDayId),
    onSuccess: ({ raw, dayCompleted }, _vars, dayNumber) => {
      apply(raw, dayCompleted, dayNumber ?? null);
    },
  });

  const answer = useMutation<
    { raw: unknown; dayCompleted: boolean },
    DomainError,
    { clientId: string; body: string },
    number | null
  >({
    scope: STEPS_SCOPE,
    onMutate: () => currentDayNumber(),
    mutationFn: async ({ clientId, body }) => {
      const before = client.getQueryData(todayKey);
      const doneBefore = before === undefined ? 0 : completedToday(before);
      await saveAnswer({ userId, trackDayId, clientId, body });
      const raw = await fetchTodayRaw();
      // A inserção não devolve o estado: o dia foi concluído se a contagem de hoje subiu
      return { raw, dayCompleted: completedToday(raw) > doneBefore };
    },
    onSuccess: ({ raw, dayCompleted }, { clientId, body }, dayNumber) => {
      client.setQueryData(queryKeys.answer(userId, trackDayId), { client_id: clientId, body });
      apply(raw, dayCompleted, dayNumber ?? null);
    },
  });

  return { audio, activity, answer };
}
