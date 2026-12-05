import { useState, type SubmitEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { toDomainError } from '../../lib/errors';
import { Banner } from '../../ui/Banner';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/Field';
import { TextLink } from '../../ui/TextLink';
import { signIn } from './api';
import { useAuth } from './AuthContext';
import { AuthLayout } from './AuthLayout';
import { returnPath } from './redirect';
import { emailProblem } from './validation';

export function SignInPage() {
  const auth = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string>();
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  if (auth.status === 'signed_in' && !submitting) {
    return <Navigate to={returnPath(location.state)} replace />;
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    const problem = emailProblem(email);
    setEmailError(problem);
    if (problem || !password) return;
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
      await navigate(returnPath(location.state), { replace: true });
    } catch (raw) {
      setError(toDomainError(raw).message);
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Que bom te ver" eyebrow="Romper por Dentro">
      <form
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-5"
      >
        {error ? <Banner tone="error">{error}</Banner> : null}
        <TextField
          label="E-mail"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          error={emailError}
          onChange={(event) => {
            setEmail(event.target.value);
          }}
        />
        <TextField
          label="Senha"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
          }}
        />
        <div className="mt-3">
          <Button type="submit" fullWidth loading={submitting} loadingLabel="Entrando…">
            Entrar
          </Button>
        </div>
      </form>
      <div className="mt-6 flex flex-col items-start gap-2 text-sm">
        <TextLink to="/recuperar-senha" standalone>
          Esqueci minha senha
        </TextLink>
        <p className="text-body">
          Ainda não tem conta? <TextLink to="/cadastro">Criar minha conta</TextLink>
        </p>
      </div>
    </AuthLayout>
  );
}
