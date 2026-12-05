import { useEffect, useState, type ReactNode } from 'react';
import { getSupabase } from '../../lib/supabase';
import { AuthContext, type AuthState } from './AuthContext';

/**
 * Fonte única do estado de sessão: o Supabase avisa (INITIAL_SESSION, SIGNED_IN, SIGNED_OUT,
 * TOKEN_REFRESHED…) e o app só reage. Nada de chamar o Supabase dentro do callback.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' });

  useEffect(() => {
    const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
      setState(
        session
          ? { status: 'signed_in', userId: session.user.id, email: session.user.email ?? null }
          : { status: 'signed_out' },
      );
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
