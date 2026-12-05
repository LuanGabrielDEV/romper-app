import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import respostas from '../../domain/__fixtures__/rpc-respostas-reais.jsonl?raw';
import { DomainError } from '../../lib/errors';
import { AuthContext, type AuthState } from '../auth/AuthContext';
import { useToday } from './useToday';

const rpc = vi.fn();
vi.mock('../../lib/supabase', () => ({ getSupabase: () => ({ rpc }) }));

// Resposta REAL de start_track (dia 1 disponível), do teste de contrato com o banco
const diaDisponivel: unknown = JSON.parse(respostas.trim().split('\n')[2] ?? 'null');

function wrapper(
  auth: AuthState,
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
) {
  return {
    client,
    Wrapper: ({ children }: { children: ReactNode }) => (
      <AuthContext.Provider value={auth}>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </AuthContext.Provider>
    ),
  };
}

const SIGNED_IN: AuthState = {
  status: 'signed_in',
  userId: 'u-1',
  email: 'ana@teste.local',
  displayName: null,
};

beforeEach(() => {
  rpc.mockReset();
});

describe('useToday', () => {
  it('busca get_today e entrega o TodayStatus tipado (com datas de verdade)', async () => {
    rpc.mockResolvedValue({ data: diaDisponivel, error: null });
    const { Wrapper } = wrapper(SIGNED_IN);
    const { result } = renderHook(() => useToday(), { wrapper: Wrapper });
    await waitFor(() => {
      expect(result.current.data?.status).toBe('available');
    });
    expect(rpc).toHaveBeenCalledWith('get_today');
    const today = result.current.data;
    expect(today?.status === 'available' && today.day.availableFrom).toBeInstanceOf(Date);
  });

  it('o cache guarda a resposta crua: datas sobrevivem à ida e volta do IndexedDB (JSON)', async () => {
    rpc.mockResolvedValue({ data: diaDisponivel, error: null });
    const { Wrapper, client } = wrapper(SIGNED_IN);
    const { result } = renderHook(() => useToday(), { wrapper: Wrapper });
    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    const cached = client.getQueryData(['today', 'u-1']);
    expect(JSON.parse(JSON.stringify(cached))).toEqual(cached);
  });

  it('erro do banco vira DomainError acolhedor', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'not_authenticated', code: '28000' } });
    const { Wrapper } = wrapper(SIGNED_IN);
    const { result } = renderHook(() => useToday(), { wrapper: Wrapper });
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(result.current.error).toBeInstanceOf(DomainError);
    expect(result.current.error?.message).toBe(
      'Sua sessão terminou. Entre de novo para continuar.',
    );
  });

  it('resposta fora do contrato não entra no cache', async () => {
    rpc.mockResolvedValue({ data: { status: 'bloqueado' }, error: null });
    const { Wrapper, client } = wrapper(SIGNED_IN);
    const { result } = renderHook(() => useToday(), { wrapper: Wrapper });
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(client.getQueryData(['today', 'u-1'])).toBeUndefined();
  });

  it('sem sessão, não chama o banco', () => {
    const { Wrapper } = wrapper({ status: 'signed_out' });
    const { result } = renderHook(() => useToday(), { wrapper: Wrapper });
    expect(result.current.fetchStatus).toBe('idle');
    expect(rpc).not.toHaveBeenCalled();
  });
});
