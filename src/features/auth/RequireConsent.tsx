import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { toDomainError, type DomainError } from '../../lib/errors';
import { Banner } from '../../ui/Banner';
import { Button } from '../../ui/Button';
import { Skeleton } from '../../ui/Skeleton';
import { fetchConsentStatus } from './api';
import { useAuth } from './AuthContext';

type Gate =
  | { status: 'checking' }
  | { status: 'ok' }
  | { status: 'pending' }
  | { status: 'error'; error: DomainError };

/**
 * Exige o aceite da versão vigente dos termos e da política (RN-12) antes do app.
 * Sem internet, não bloqueia: o aceite é verificado de novo quando a conexão voltar, e o
 * banco continua protegendo os dados (RLS).
 */
export function RequireConsent() {
  const auth = useAuth();
  const location = useLocation();
  const [attempt, setAttempt] = useState(0);
  const userId = auth.status === 'signed_in' ? auth.userId : null;
  const key = `${userId ?? ''}:${String(attempt)}`;
  // O resultado guarda a chave da verificação que o produziu; enquanto a chave atual não tiver
  // resultado, o estado é "checking" (derivado, sem setState síncrono dentro do efeito).
  const [result, setResult] = useState<{
    key: string;
    gate: Exclude<Gate, { status: 'checking' }>;
  } | null>(null);
  const gate: Gate = result?.key === key ? result.gate : { status: 'checking' };

  useEffect(() => {
    let active = true;
    fetchConsentStatus()
      .then((status) => {
        if (active)
          setResult({ key, gate: { status: status.pending.length > 0 ? 'pending' : 'ok' } });
      })
      .catch((raw: unknown) => {
        if (!active) return;
        const error = toDomainError(raw);
        setResult({
          key,
          gate: error.code === 'network' ? { status: 'ok' } : { status: 'error', error },
        });
      });
    return () => {
      active = false;
    };
  }, [key]);

  // Internet de volta: confere de novo EM SILÊNCIO (a tela aberta não é desmontada). Só muda
  // algo se houver aceite pendente; falha aqui não bloqueia, a próxima abertura confere.
  const passed = gate.status === 'ok';
  useEffect(() => {
    if (!passed) return undefined;
    let active = true;
    function recheck() {
      fetchConsentStatus()
        .then((status) => {
          if (active && status.pending.length > 0) setResult({ key, gate: { status: 'pending' } });
        })
        .catch(() => undefined);
    }
    window.addEventListener('online', recheck);
    return () => {
      active = false;
      window.removeEventListener('online', recheck);
    };
  }, [passed, key]);

  switch (gate.status) {
    case 'checking':
      return (
        <div className="pt-16">
          <Skeleton label="Abrindo seu espaço" />
        </div>
      );
    case 'pending':
      return <Navigate to="/consentimento" replace state={{ from: location.pathname }} />;
    case 'error':
      return (
        <div className="flex flex-col gap-6 pt-16">
          <Banner tone="error">{gate.error.message}</Banner>
          <Button
            variant="secondary"
            size="md"
            onClick={() => {
              setAttempt((n) => n + 1);
            }}
          >
            Tentar de novo
          </Button>
        </div>
      );
    case 'ok':
      return <Outlet />;
  }
}
