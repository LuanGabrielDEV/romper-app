import { useEffect, useState, type SubmitEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { toDomainError } from '../../lib/errors';
import { Banner } from '../../ui/Banner';
import { Button } from '../../ui/Button';
import { Checkbox } from '../../ui/Checkbox';
import { TextField } from '../../ui/Field';
import { TextLink } from '../../ui/TextLink';
import { fetchConsentVersions, signUp } from './api';
import { useAuth } from './AuthContext';
import { AuthLayout } from './AuthLayout';
import type { ConsentVersions } from './consent';
import { emailProblem, passwordProblem } from './validation';

interface Problems {
  name?: string;
  email?: string;
  password?: string;
  terms?: string;
  privacy?: string;
}

export function SignUpPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [versions, setVersions] = useState<ConsentVersions | null>(null);
  const [loadError, setLoadError] = useState<string>();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [problems, setProblems] = useState<Problems>({});
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchConsentVersions()
      .then((v) => {
        if (active) setVersions(v);
      })
      .catch((raw: unknown) => {
        if (active) setLoadError(toDomainError(raw).message);
      });
    return () => {
      active = false;
    };
  }, []);

  if (auth.status === 'signed_in' && !submitting) return <Navigate to="/hoje" replace />;

  if (sentTo) {
    return (
      <AuthLayout title="Confira seu e-mail" eyebrow="Quase lá">
        <p className="text-md text-body">
          Enviamos um link de confirmação para <b className="text-ink">{sentTo}</b>. Abra o e-mail e
          toque no link para entrar.
        </p>
        <p className="mt-4 text-sm text-muted">Não chegou? Confira a caixa de spam ou promoções.</p>
        <div className="mt-8">
          <TextLink to="/entrar" standalone>
            Voltar para entrar
          </TextLink>
        </div>
      </AuthLayout>
    );
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!versions) return;
    setError(undefined);
    const next: Problems = {};
    if (!name.trim()) next.name = 'Conte como você quer ser chamada.';
    const emailIssue = emailProblem(email);
    if (emailIssue) next.email = emailIssue;
    const passwordIssue = passwordProblem(password);
    if (passwordIssue) next.password = passwordIssue;
    if (!terms) next.terms = 'Para criar a conta, aceite os termos de uso.';
    if (!privacy) next.privacy = 'Para criar a conta, aceite a política de privacidade.';
    setProblems(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const result = await signUp({
        displayName: name.trim(),
        email: email.trim(),
        password,
        versions,
      });
      if (result === 'signed_in') {
        await navigate('/hoje', { replace: true });
        return;
      }
      setSentTo(email.trim());
    } catch (raw) {
      setError(toDomainError(raw).message);
    }
    setSubmitting(false);
  }

  return (
    <AuthLayout title="Vamos começar" eyebrow="Criar minha conta">
      {loadError ? (
        <Banner tone="error">{loadError}</Banner>
      ) : (
        <form
          noValidate
          onSubmit={(event) => void handleSubmit(event)}
          className="flex flex-col gap-5"
        >
          {error ? <Banner tone="error">{error}</Banner> : null}
          <TextField
            label="Como você quer ser chamada"
            autoComplete="given-name"
            value={name}
            error={problems.name}
            onChange={(event) => {
              setName(event.target.value);
            }}
          />
          <TextField
            label="E-mail"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            error={problems.email}
            onChange={(event) => {
              setEmail(event.target.value);
            }}
          />
          <TextField
            label="Senha"
            type="password"
            autoComplete="new-password"
            hint="Pelo menos 8 caracteres"
            value={password}
            error={problems.password}
            onChange={(event) => {
              setPassword(event.target.value);
            }}
          />
          <div className="flex flex-col">
            <Checkbox
              checked={terms}
              error={problems.terms}
              onChange={(event) => {
                setTerms(event.target.checked);
              }}
              label={
                <>
                  Li e aceito os <TextLink to="/termos">termos de uso</TextLink>
                </>
              }
            />
            <Checkbox
              checked={privacy}
              error={problems.privacy}
              onChange={(event) => {
                setPrivacy(event.target.checked);
              }}
              label={
                <>
                  Li e aceito a <TextLink to="/privacidade">política de privacidade</TextLink>
                </>
              }
            />
          </div>
          <div className="mt-3">
            <Button
              type="submit"
              fullWidth
              loading={submitting || !versions}
              loadingLabel="Criando sua conta…"
            >
              Criar minha conta
            </Button>
          </div>
        </form>
      )}
      <p className="mt-6 text-sm text-body">
        Já tem conta? <TextLink to="/entrar">Entrar</TextLink>
      </p>
    </AuthLayout>
  );
}
