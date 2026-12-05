import { useState, type SubmitEvent } from 'react';
import { toDomainError } from '../../lib/errors';
import { Banner } from '../../ui/Banner';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/Field';
import { TextLink } from '../../ui/TextLink';
import { requestPasswordReset } from './api';
import { AuthLayout } from './AuthLayout';
import { emailProblem } from './validation';

export function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string>();
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    const problem = emailProblem(email);
    setEmailError(problem);
    if (problem) return;
    setSubmitting(true);
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (raw) {
      setError(toDomainError(raw).message);
    }
    setSubmitting(false);
  }

  return (
    <AuthLayout title="Criar uma nova senha" eyebrow="Recuperar acesso">
      {sent ? (
        // Mesma resposta exista ou não a conta: não revela quais e-mails estão cadastrados
        <Banner tone="success">
          Se houver uma conta com esse e-mail, enviamos um link para criar uma nova senha.
        </Banner>
      ) : (
        <form
          noValidate
          onSubmit={(event) => void handleSubmit(event)}
          className="flex flex-col gap-5"
        >
          {error ? <Banner tone="error">{error}</Banner> : null}
          <p className="text-md text-body">
            Digite seu e-mail e enviamos um link para você criar uma nova senha.
          </p>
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
          <div className="mt-3">
            <Button type="submit" fullWidth loading={submitting} loadingLabel="Enviando…">
              Enviar link
            </Button>
          </div>
        </form>
      )}
      <div className="mt-6">
        <TextLink to="/entrar" standalone>
          Voltar para entrar
        </TextLink>
      </div>
    </AuthLayout>
  );
}
