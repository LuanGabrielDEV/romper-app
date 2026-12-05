import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import type { Persister } from '@tanstack/react-query-persist-client';
import { del, get, set } from 'idb-keyval';

/** Muda quando o formato do cache mudar: cache antigo é descartado em vez de quebrar a tela. */
export const CACHE_BUSTER = 'v1';

/** Uma chave por usuária: num aparelho compartilhado, uma nunca restaura o cache da outra. */
export function cacheKey(userId: string): string {
  return `romper-cache:${CACHE_BUSTER}:${userId}`;
}

export function createPersister(userId: string): Persister {
  return createAsyncStoragePersister({
    key: cacheKey(userId),
    throttleTime: 1000,
    storage: {
      getItem: async (key) => (await get<string>(key)) ?? null,
      setItem: (key, value) => set(key, value),
      removeItem: (key) => del(key),
    },
  });
}

/** Apaga o cache persistido da usuária (sair da conta, trocar de conta). */
export async function removePersistedCache(userId: string): Promise<void> {
  await del(cacheKey(userId));
}
