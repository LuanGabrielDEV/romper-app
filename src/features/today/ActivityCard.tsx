import { Check, ChevronRight, Footprints } from 'lucide-react';
import { useState } from 'react';
import type { DomainError } from '../../lib/errors';
import { Banner } from '../../ui/Banner';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';

interface ActivityCardProps {
  title: string;
  instructions: string;
  minutes: number;
  done: boolean;
  saving: boolean;
  error: DomainError | null;
  onDone: () => void;
}

/** Linha da atividade (DS §4.1, item 5): toque abre o sheet com as instruções. */
export function ActivityCard({
  title,
  instructions,
  minutes,
  done,
  saving,
  error,
  onDone,
}: ActivityCardProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
        }}
        className="tone-clay focus-ring pressable flex h-16 w-full items-center justify-between rounded-lg px-5 text-left"
      >
        <span className="font-bold">Atividade prática</span>
        <span className="flex items-center gap-1 text-sm">
          {done ? (
            <>
              <Check aria-hidden="true" size={16} strokeWidth={2.5} /> Feita
            </>
          ) : (
            <>
              {minutes} min <ChevronRight aria-hidden="true" size={18} strokeWidth={2} />
            </>
          )}
        </span>
      </button>
      {open ? (
        <Sheet open onOpenChange={setOpen} title={title}>
          <div className="grid size-11 place-items-center rounded-md bg-tile text-highlight">
            <Footprints aria-hidden="true" size={24} strokeWidth={1.75} />
          </div>
          <p className="mt-4 max-w-reading text-md whitespace-pre-line text-body">{instructions}</p>
          <p className="mt-3 text-sm text-muted">Leva cerca de {minutes} minutos.</p>
          <div className="mt-6 flex flex-col gap-4">
            {error ? <Banner tone="error">{error.message}</Banner> : null}
            {done ? (
              <Banner tone="success">Você marcou esta atividade como feita.</Banner>
            ) : (
              <Button fullWidth loading={saving} loadingLabel="Salvando…" onClick={onDone}>
                Fiz a atividade
              </Button>
            )}
          </div>
        </Sheet>
      ) : null}
    </>
  );
}
