import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { toDomainError } from '../../lib/errors';
import { Banner } from '../../ui/Banner';
import { Button } from '../../ui/Button';
import { Checkbox } from '../../ui/Checkbox';
import { Skeleton } from '../../ui/Skeleton';
import { TextLink } from '../../ui/TextLink';
import { acceptConsents, fetchConsentStatus, signOut, type ConsentStatus } from './api';
import { AuthLayout } from './AuthLayout';
import { returnPath } from './redirect';

/** Aceite da versão vigente (cadastro por login social, ou termos atualizados). RN-12. */
export function ConsentPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [status, setStatus] = useState<ConsentStatus | null>(null);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetchConsentStatus()
      .then((result) => {
        if (!active) return;
        if (result.pending.length === 0)
          void navigate(returnPath(location.state), { replace: true });
        else setStatus(result);
      })
      .catch((raw: unknown) => {
        if (active) setError(toDomainError(raw).message);
      });
    return () => {
      active = false;
    };
  }, [navigate, location.state]);

  async function accept() {
    if (!status) return;
    if (!status.pending.every((kind) => checked[kind])) {
      setMissing(true);
      return;
    }
    setSubmitting(true);
    setError(undefined);
    try {
      await acceptConsents(status.pending, status.versions);
      await navigate(returnPath(location.state), { replace: true });
    } catch (raw) {
      setError(toDomainError(raw).message);
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Antes de continuar" eyebrow="Seus dados, suas escolhas">
      {error ? <Banner tone="error">{error}</Banner> : null}
      {!status && !error ? <Skeleton label="Carregando os termos" /> : null}
      {status ? (
        <div className="flex flex-col gap-5">
          <p className="text-md text-body">
            Atualizamos nossos termos. Para seguir usando o app, confirme que leu e aceita:
          </p>
          <div className="flex flex-col">
            {status.pending.includes('terms') ? (
              <Checkbox
                checked={checked['terms'] ?? false}
                error={
                  missing && !checked['terms']
                    ? 'Aceite os termos de uso para continuar.'
                    : undefined
                }
                onChange={(event) => {
                  setChecked((c) => ({ ...c, terms: event.target.checked }));
                }}
                label={
                  <>
                    Li e aceito os <TextLink to="/termos">termos de uso</TextLink> (versão{' '}
                    {status.versions.terms})
                  </>
                }
              />
            ) : null}
            {status.pending.includes('privacy') ? (
              <Checkbox
                checked={checked['privacy'] ?? false}
                error={
                  missing && !checked['privacy']
                    ? 'Aceite a política de privacidade para continuar.'
                    : undefined
                }
                onChange={(event) => {
                  setChecked((c) => ({ ...c, privacy: event.target.checked }));
                }}
                label={
                  <>
                    Li e aceito a <TextLink to="/privacidade">política de privacidade</TextLink>{' '}
                    (versão {status.versions.privacy})
                  </>
                }
              />
            ) : null}
          </div>
          <Button
            fullWidth
            loading={submitting}
            loadingLabel="Salvando…"
            onClick={() => void accept()}
          >
            Aceitar e continuar
          </Button>
          <Button
            fullWidth
            variant="secondary"
            size="md"
            onClick={() => {
              void signOut().then(() => navigate('/entrar', { replace: true }));
            }}
          >
            Sair da conta
          </Button>
        </div>
      ) : null}
    </AuthLayout>
  );
}
