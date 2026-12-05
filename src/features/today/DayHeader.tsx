import { Sprout } from 'lucide-react';
import { Link } from 'react-router';
import { ProgressRing } from '../../ui/ProgressRing';
import { greeting, longDate, trackFraction } from './format';
import { useTrackInfo } from './queries';

/** Saudação do topo da tela Hoje (DS §4.1, item 1). */
export function Greeting({ now, name }: { now: Date; name: string | null }) {
  return (
    <header>
      <p className="text-sm text-muted">{longDate(now)}</p>
      <h1 className="mt-1 text-3xl">{greeting(now, name)}</h1>
    </header>
  );
}

/** Card de progresso da trilha (DS §4.1, item 2). Toque leva para Trilhas. */
export function TrackProgressCard({ trackId, dayNumber }: { trackId: string; dayNumber: number }) {
  const track = useTrackInfo(trackId);
  const title = track.data?.title;
  const planned = track.data?.plannedDays;
  return (
    <Link
      to="/trilhas"
      className="tone-card pressable focus-ring flex items-center gap-4 rounded-lg p-5 shadow-raised"
    >
      <ProgressRing
        value={planned ? trackFraction(dayNumber, planned) : 0}
        label={title ? `da trilha ${title}` : 'da trilha'}
      />
      <span className="flex flex-col">
        <span className="eyebrow">{title ? `Trilha ${title}` : 'Sua trilha'}</span>
        <span className="mt-1 font-display text-xl text-ink">
          {planned ? `Dia ${String(dayNumber)} de ${String(planned)}` : `Dia ${String(dayNumber)}`}
        </span>
      </span>
    </Link>
  );
}

/** Já concluiu um dia hoje (RN-05): sugere o ritmo, sem bloquear. */
export function PaceHint() {
  return (
    <aside className="tone-sand flex gap-3 rounded-lg p-5" aria-label="Sobre o seu ritmo">
      <Sprout aria-hidden="true" size={22} strokeWidth={1.75} className="mt-1 shrink-0" />
      <p className="text-md">
        Você já caminhou bastante hoje. O próximo dia está aberto, mas ele rende mais amanhã.
      </p>
    </aside>
  );
}
