import 'fake-indexeddb/auto';
import { get } from 'idb-keyval';
import { describe, expect, it } from 'vitest';
import { cacheKey, createPersister, removePersistedCache } from './persist';

const client = (data: unknown) => ({
  timestamp: Date.now(),
  buster: 'v1',
  clientState: {
    mutations: [],
    queries: [{ queryKey: ['today', 'u-1'], queryHash: 'h', state: { data } }],
  },
});

describe('cache persistido no IndexedDB', () => {
  it('guarda e restaura por usuária', async () => {
    const persister = createPersister('u-1');
    await persister.persistClient(client({ status: 'needs_assessment' }) as never);
    const restored = await persister.restoreClient();
    expect(restored?.clientState.queries[0]?.state.data).toEqual({ status: 'needs_assessment' });
  });

  it('cada usuária tem sua própria chave: uma não restaura o cache da outra', async () => {
    await createPersister('u-1').persistClient(client('dados da u-1') as never);
    expect(await createPersister('u-2').restoreClient()).toBeUndefined();
    expect(cacheKey('u-1')).not.toBe(cacheKey('u-2'));
  });

  it('removePersistedCache apaga o cache da usuária', async () => {
    await createPersister('u-3').persistClient(client('x') as never);
    expect(await get(cacheKey('u-3'))).toBeDefined();
    await removePersistedCache('u-3');
    expect(await get(cacheKey('u-3'))).toBeUndefined();
  });
});
