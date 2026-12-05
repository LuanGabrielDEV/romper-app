import { z } from 'zod';
import { parseContract } from '../../domain/contract';
import { toDomainError } from '../../lib/errors';
import { getSupabase } from '../../lib/supabase';
import { pendingConsents, type ConsentVersions, type RequiredConsent } from './consent';

/**
 * Operações de conta (Supabase Auth) e consentimento (RN-12). Todo erro sai como DomainError.
 * A sessão é observada por AuthProvider (onAuthStateChange); aqui ninguém guarda estado.
 */

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await getSupabase().auth.signInWithPassword({ email, password });
  if (error) throw toDomainError(error);
}

export interface SignUpInput {
  displayName: string;
  email: string;
  password: string;
  /** Versões que a usuária viu e aceitou no formulário (o trigger de cadastro registra o aceite). */
  versions: ConsentVersions;
}

/** signed_in = conta já ativa · confirm_email = precisa confirmar pelo link do e-mail. */
export type SignUpResult = 'signed_in' | 'confirm_email';

export async function signUp(input: SignUpInput): Promise<SignUpResult> {
  const { data, error } = await getSupabase().auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        display_name: input.displayName,
        terms_version: input.versions.terms,
        privacy_version: input.versions.privacy,
      },
      emailRedirectTo: `${window.location.origin}/hoje`,
    },
  });
  if (error) throw toDomainError(error);
  return data.session ? 'signed_in' : 'confirm_email';
}

/** Sai em todos os aparelhos; sem rede, sai pelo menos deste. */
export async function signOut(): Promise<void> {
  const auth = getSupabase().auth;
  const { error } = await auth.signOut();
  if (error) await auth.signOut({ scope: 'local' });
}

export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await getSupabase().auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/nova-senha`,
  });
  if (error) throw toDomainError(error);
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await getSupabase().auth.updateUser({ password });
  if (error) throw toDomainError(error);
}

const versionsSchema = z.object({
  current_terms_version: z.string().min(1),
  current_privacy_version: z.string().min(1),
});

/** Versão vigente dos termos e da política (legível também por visitante: cadastro). */
export async function fetchConsentVersions(): Promise<ConsentVersions> {
  const { data, error } = await getSupabase()
    .from('app_settings')
    .select('current_terms_version, current_privacy_version')
    .single();
  if (error) throw toDomainError(error);
  const row = parseContract(versionsSchema, data, 'app_settings');
  return { terms: row.current_terms_version, privacy: row.current_privacy_version };
}

const consentsSchema = z.array(
  z.object({ kind: z.string(), version: z.string(), granted: z.boolean(), created_at: z.string() }),
);

export interface ConsentStatus {
  versions: ConsentVersions;
  pending: RequiredConsent[];
}

export async function fetchConsentStatus(): Promise<ConsentStatus> {
  const [versions, result] = await Promise.all([
    fetchConsentVersions(),
    getSupabase()
      .from('consents')
      .select('kind, version, granted, created_at')
      .in('kind', ['terms', 'privacy'])
      .order('created_at', { ascending: false }),
  ]);
  if (result.error) throw toDomainError(result.error);
  const records = parseContract(consentsSchema, result.data, 'consents').map((r) => ({
    kind: r.kind,
    version: r.version,
    granted: r.granted,
    createdAt: r.created_at,
  }));
  return { versions, pending: pendingConsents(versions, records) };
}

/** Registra o aceite (append-only). user_id vem do JWT (default auth.uid() + RLS). */
export async function acceptConsents(
  kinds: readonly RequiredConsent[],
  versions: ConsentVersions,
): Promise<void> {
  const { error } = await getSupabase()
    .from('consents')
    .insert(kinds.map((kind) => ({ kind, version: versions[kind], granted: true })));
  if (error) throw toDomainError(error);
}
