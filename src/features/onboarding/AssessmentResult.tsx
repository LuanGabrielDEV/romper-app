import { useId, useState } from 'react';
import { earlierTracks, type RomperStage, type TrackSummary } from '../../domain/assessment';
import type { DomainError } from '../../lib/errors';
import { ArchFrame } from '../../ui/ArchFrame';
import { Banner } from '../../ui/Banner';
import { Button } from '../../ui/Button';
import { useFocusOnMount } from './useFocusOnMount';

/** Por que esta trilha (texto provisório, para revisão da cliente). */
const WHY: Record<RomperStage, string> = {
  reconhecer:
    'Suas respostas mostram que o primeiro passo é enxergar com clareza o que você sente e o que se repete na sua vida.',
  romper:
    'Você já reconhece muito do que vive. Agora é hora de romper com o que te prende e abrir espaço para o novo.',
  mudar_relacao:
    'Você já rompeu com muita coisa. O próximo passo é mudar a forma como você se trata e se relaciona.',
  partir_acao:
    'Você chegou longe. Agora é transformar o que aprendeu em pequenas ações, no seu dia a dia.',
};

interface AssessmentResultProps {
  stage: RomperStage;
  tracks: readonly TrackSummary[];
  /** Trilha sendo iniciada agora (mostra o carregando no botão certo). */
  startingTrackId: string | null;
  error: DomainError | null;
  onStart: (trackId: string) => void;
}

/** Resultado (DS §4.8): trilha recomendada + opção de começar por uma ANTERIOR (RN-07). */
export function AssessmentResult({
  stage,
  tracks,
  startingTrackId,
  error,
  onStart,
}: AssessmentResultProps) {
  const heading = useFocusOnMount<HTMLHeadingElement>();
  const otherId = useId();
  const [choosing, setChoosing] = useState(false);
  const recommended = tracks.find((t) => t.stage === stage);
  const others = earlierTracks(tracks, stage);
  const busy = startingTrackId !== null;

  return (
    <div className="flex flex-col gap-8">
      <ArchFrame>
        <p className="kicker">Resultado da avaliação</p>
        <h1 ref={heading} tabIndex={-1} className="mt-3 text-3xl">
          Sua trilha: <em className="accent">{recommended?.title ?? 'em preparo'}</em>
        </h1>
        <p className="mt-4 text-md text-body">{WHY[stage]}</p>
      </ArchFrame>
      {error ? <Banner tone="error">{error.message}</Banner> : null}
      {recommended ? (
        <Button
          fullWidth
          loading={startingTrackId === recommended.id}
          loadingLabel="Preparando seu primeiro dia…"
          disabled={busy && startingTrackId !== recommended.id}
          onClick={() => {
            onStart(recommended.id);
          }}
        >
          Começar meu primeiro dia
        </Button>
      ) : (
        <Banner tone="info">
          Esta trilha ainda está sendo preparada. Assim que ela abrir, você começa por aqui.
        </Banner>
      )}
      {others.length > 0 && !choosing ? (
        <Button
          fullWidth
          variant="secondary"
          size="md"
          onClick={() => {
            setChoosing(true);
          }}
        >
          Prefiro começar por outra trilha
        </Button>
      ) : null}
      {others.length > 0 && choosing ? (
        <section aria-labelledby={otherId} className="flex flex-col gap-3">
          <h2 id={otherId} className="text-lg">
            Começar por uma trilha anterior
          </h2>
          <p className="text-sm text-muted">
            As trilhas seguintes abrem conforme você avança na jornada.
          </p>
          <ul className="mt-1 flex flex-col gap-3">
            {others.map((track) => (
              <li key={track.id}>
                <Button
                  fullWidth
                  variant="secondary"
                  size="md"
                  loading={startingTrackId === track.id}
                  loadingLabel="Preparando…"
                  disabled={busy && startingTrackId !== track.id}
                  onClick={() => {
                    onStart(track.id);
                  }}
                >
                  Começar por {track.title}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
