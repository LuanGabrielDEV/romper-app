import { QueryClientProvider } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '../features/auth/AuthContext';
import { CACHE_BUSTER, createPersister, removePersistedCache } from '../lib/persist';
import { CACHE_MAX_AGE, createQueryClient } from '../lib/query';

/**
 * Dados do app (TanStack Query) persistidos no IndexedDB, um cache por usuária.
 * Ao sair ou trocar de conta: limpa a memória e apaga o cache guardado da conta anterior.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const userId = auth.status === 'signed_in' ? auth.userId : null;
  const [client] = useState(createQueryClient);
  const persister = useMemo(() => (userId ? createPersister(userId) : null), [userId]);
  const previousUser = useRef<string | null>(null);

  useEffect(() => {
    const previous = previousUser.current;
    if (previous && previous !== userId) {
      client.clear();
      void removePersistedCache(previous);
    }
    previousUser.current = userId;
  }, [userId, client]);

  if (!persister || !userId) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  return (
    <PersistQueryClientProvider
      key={userId}
      client={client}
      persistOptions={{ persister, maxAge: CACHE_MAX_AGE, buster: CACHE_BUSTER }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
