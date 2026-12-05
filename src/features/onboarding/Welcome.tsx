import type { DomainError } from '../../lib/errors';
import { ArchFrame } from '../../ui/ArchFrame';
import { Banner } from '../../ui/Banner';
import { Button } from '../../ui/Button';
import { useFocusOnMount } from './useFocusOnMount';

interface WelcomeProps {
  total: number;
  starting: boolean;
  error: DomainError | null;
  onStart: () => void;
}

/** Abertura da avaliação inicial (DS §4.8): arco permitido aqui (boas-vindas). */
export function Welcome({ total, starting, error, onStart }: WelcomeProps) {
  const heading = useFocusOnMount<HTMLHeadingElement>();
  return (
    <div className="flex flex-col gap-8">
      <ArchFrame>
        <p className="kicker">Boas-vindas</p>
        <h1 ref={heading} tabIndex={-1} className="mt-3 text-3xl">
          Vamos começar <em className="accent">por você</em>.
        </h1>
        <p className="mt-4 text-md text-body">
          São {total} frases curtas sobre o seu momento. Não existe resposta certa: responda pelo
          que você vive hoje.
        </p>
        <p className="mt-3 text-sm text-muted">Leva uns 3 minutos. Só você vê suas respostas.</p>
      </ArchFrame>
      {error ? <Banner tone="error">{error.message}</Banner> : null}
      <Button fullWidth loading={starting} loadingLabel="Abrindo…" onClick={onStart}>
        Começar minha avaliação
      </Button>
    </div>
  );
}
