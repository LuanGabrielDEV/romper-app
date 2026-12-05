import { Check } from 'lucide-react';
import { useId, useRef, type SyntheticEvent } from 'react';
import type { DayContent } from '../../domain/day';
import type { DomainError } from '../../lib/errors';
import { Spinner } from '../../ui/Spinner';
import { positionToReport } from './format';
import { useAudioUrl } from './queries';

interface AudioCardProps {
  title: string;
  content: DayContent;
  done: boolean;
  paceHint: boolean;
  /** Envia a posição (s) ao banco: a cada 15 s tocando, ao pausar e ao terminar. */
  onProgress: (positionSeconds: number) => void;
  progressError: DomainError | null;
}

function minutesOf(seconds: number | null): string | null {
  return seconds ? `${String(Math.max(1, Math.round(seconds / 60)))} min` : null;
}

/**
 * Card do áudio (DS §4.1, item 3) com o <audio> nativo provisório. O player completo
 * (onda como barra de busca, ±15 s, Media Session) chega na S2. Quem decide se o áudio
 * foi ouvido (≥ 80%) é o banco, a partir das posições enviadas.
 */
export function AudioCard({
  title,
  content,
  done,
  paceHint,
  onProgress,
  progressError,
}: AudioCardProps) {
  const titleId = useId();
  const url = useAudioUrl(content.audioPath);
  const lastReported = useRef(0);
  const minutes = minutesOf(content.audioDurationSeconds);

  function report(event: SyntheticEvent<HTMLAudioElement>, now: boolean) {
    if (done) return;
    const position = positionToReport(event.currentTarget.currentTime, lastReported.current, now);
    if (position === null) return;
    lastReported.current = position;
    onProgress(position);
  }

  return (
    <section aria-labelledby={titleId} className="tone-olive rounded-lg p-5">
      <p className="eyebrow flex items-center gap-1">
        {done ? (
          <>
            Áudio do dia · ouvido <Check aria-hidden="true" size={14} strokeWidth={2.5} />
          </>
        ) : (
          `Áudio do dia${minutes ? ` · ${minutes}` : ''}`
        )}
      </p>
      <h2 id={titleId} className="mt-2 text-2xl">
        {title}
      </h2>

      {content.audioPath === null ? (
        <p className="mt-4 text-md">O áudio de hoje chega em breve.</p>
      ) : url.data ? (
        // eslint-disable-next-line jsx-a11y/media-has-caption -- transcrição dos áudios é meta pós-MVP (PRD §Acessibilidade)
        <audio
          controls
          preload="metadata"
          src={url.data}
          aria-label={`Ouvir: ${title}`}
          className="mt-5 w-full"
          onTimeUpdate={(event) => {
            report(event, false);
          }}
          onPause={(event) => {
            report(event, true);
          }}
          onEnded={(event) => {
            report(event, true);
          }}
        />
      ) : url.isError ? (
        <p className="mt-4 text-md">{url.error.message}</p>
      ) : (
        <p className="mt-4 flex items-center gap-2 text-md">
          <Spinner /> Preparando o áudio…
        </p>
      )}

      {progressError ? (
        <p role="status" className="mt-3 text-sm">
          {progressError.message}
        </p>
      ) : null}
      {paceHint && !done ? <p className="mt-3 text-sm">Seguir mesmo assim, se quiser.</p> : null}
      <p aria-live="polite" className="sr-only">
        {done ? 'Áudio concluído' : ''}
      </p>
    </section>
  );
}
