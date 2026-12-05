import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../domain/database.types';
import { getEnv } from './env';

export type AppSupabaseClient = SupabaseClient<Database>;

let client: AppSupabaseClient | undefined;

/**
 * Cliente único do Supabase, tipado com os tipos gerados do banco (npm run db:types).
 * Criado na primeira chamada: importar o módulo não exige configuração nem rede.
 * Usa só a chave pública; toda regra de acesso é decidida no banco (RLS/RPC).
 */
export function getSupabase(): AppSupabaseClient {
  if (!client) {
    const env = getEnv();
    client = createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
      // Uma só camada de repetição: a do TanStack Query (shouldRetry, pausa sem internet).
      // A repetição embutida do PostgREST se somava a ela e, offline, segurava a tela por segundos.
      db: { retry: false },
    });
  }
  return client;
}
