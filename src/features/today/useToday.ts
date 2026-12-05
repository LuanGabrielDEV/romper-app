import { useQuery } from '@tanstack/react-query';
import { parseToday, type TodayStatus } from '../../domain/today';
import { toDomainError, type DomainError } from '../../lib/errors';
import { queryKeys } from '../../lib/query';
import { getSupabase } from '../../lib/supabase';
import { useAuth } from '../auth/AuthContext';

/** Busca get_today e valida ANTES de entrar no cache (resposta fora do contrato vira erro). */
export async function fetchTodayRaw(): Promise<unknown> {
  const { data, error } = await getSupabase().rpc('get_today');
  if (error) throw toDomainError(error);
  parseToday(data);
  return data;
}

/**
 * Estado da tela Hoje. O cache guarda a resposta CRUA do banco (JSON puro, sobrevive ao IndexedDB)
 * e o parser roda na leitura (`select`), recriando as datas a cada uso, inclusive offline.
 */
export function useToday() {
  const auth = useAuth();
  const userId = auth.status === 'signed_in' ? auth.userId : null;
  return useQuery<unknown, DomainError, TodayStatus>({
    queryKey: queryKeys.today(userId ?? ''),
    queryFn: fetchTodayRaw,
    select: parseToday,
    enabled: userId !== null,
  });
}
