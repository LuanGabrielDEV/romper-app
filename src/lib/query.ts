import { QueryClient } from '@tanstack/react-query';
import { toDomainError } from './errors';

/** Tempo que os dados ficam guardados no aparelho (memória e IndexedDB). */
export const CACHE_MAX_AGE = 24 * 60 * 60 * 1000;

/** Só vale tentar de novo erro passageiro (rede, desconhecido), no máximo 2 vezes. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  return toDomainError(error).retryable && failureCount < 2;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: CACHE_MAX_AGE,
        retry: shouldRetry,
        // Offline: usa o que está guardado e tenta a rede sem travar a tela
        networkMode: 'offlineFirst',
      },
      mutations: { retry: false, networkMode: 'offlineFirst' },
    },
  });
}

/** Chaves de cache centralizadas, sempre com o id da usuária. */
export const queryKeys = {
  today: (userId: string) => ['today', userId] as const,
  entitlement: (userId: string) => ['entitlement', userId] as const,
  track: (userId: string, trackId: string) => ['track', userId, trackId] as const,
  dayContent: (userId: string, trackDayId: string) => ['day-content', userId, trackDayId] as const,
  answer: (userId: string, trackDayId: string) => ['answer', userId, trackDayId] as const,
  audioUrl: (userId: string, audioPath: string) => ['audio-url', userId, audioPath] as const,
  onboarding: (userId: string) => ['onboarding', userId] as const,
  questions: (userId: string) => ['assessment-questions', userId] as const,
  tracks: (userId: string) => ['tracks', userId] as const,
};
