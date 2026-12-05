import { useState, type SubmitEvent } from 'react';
import { useNavigate } from 'react-router';
import { toDomainError } from '../../lib/errors';
import { Banner } from '../../ui/Banner';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/Field';
import { updatePassword } from './api';
import { AuthLayout } from './AuthLayout';
import { passwordProblem } from './validation';

/** Aberta pelo link de recuperação (o link já entra na conta; aqui só troca a senha). */
export function NewPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string>();
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    const issue = passwordProblem(password);
    setProblem(issue);
    if (issue) return;
    setSubmitting(true);
    try {
      await updatePassword(password);
      await navigate('/hoje', { replace: true });
    } catch (raw) {
      setError(toDomainError(raw).message);
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Escolha sua nova senha" eyebrow="Recuperar acesso">
      <form
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-5"
      >
        {error ? <Banner tone="error">{error}</Banner> : null}
        <TextField
          label="Nova senha"
          type="password"
          autoComplete="new-password"
          hint="Pelo menos 8 caracteres"
          value={password}
          error={problem}
          onChange={(event) => {
            setPassword(event.target.value);
          }}
        />
        <div className="mt-3">
          <Button type="submit" fullWidth loading={submitting} loadingLabel="Salvando…">
            Salvar nova senha
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}
