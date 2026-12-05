import 'fake-indexeddb/auto';
import { useQueryClient } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react';
import { get, set } from 'idb-keyval';
import { useEffect } from 'react';
import { describe, expect, it } from 'vitest';
import { AuthContext, type AuthState } from '../features/auth/AuthContext';
import { cacheKey } from '../lib/persist';
import { AppProviders } from './AppProviders';

let client: ReturnType<typeof useQueryClient> | undefined;
function capture(value: ReturnType<typeof useQueryClient>) {
  client = value;
}
function Probe() {
  const current = useQueryClient();
  useEffect(() => {
    capture(current);
  }, [current]);
  return null;
}

function tree(auth: AuthState) {
  return (
    <AuthContext.Provider value={auth}>
      <AppProviders>
        <Probe />
      </AppProviders>
    </AuthContext.Provider>
  );
}

describe('AppProviders: cache por usuária', () => {
  it('ao sair, limpa o cache em memória e apaga o cache persistido da usuária', async () => {
    const { rerender } = render(
      tree({ status: 'signed_in', userId: 'u-9', email: null, displayName: null }),
    );
    client?.setQueryData(['today', 'u-9'], { status: 'needs_assessment' });
    await set(cacheKey('u-9'), '{"dados":"da u-9"}');

    rerender(tree({ status: 'signed_out' }));

    await waitFor(async () => {
      expect(await get(cacheKey('u-9'))).toBeUndefined();
    });
    expect(client?.getQueryData(['today', 'u-9'])).toBeUndefined();
  });

  it('troca de conta no mesmo aparelho também limpa', async () => {
    const { rerender } = render(
      tree({ status: 'signed_in', userId: 'u-a', email: null, displayName: null }),
    );
    client?.setQueryData(['today', 'u-a'], { status: 'needs_assessment' });
    rerender(tree({ status: 'signed_in', userId: 'u-b', email: null, displayName: null }));
    await waitFor(() => {
      expect(client?.getQueryData(['today', 'u-a'])).toBeUndefined();
    });
  });
});
