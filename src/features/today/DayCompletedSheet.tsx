import { Button } from '../../ui/Button';
import { ArchFrame } from '../../ui/ArchFrame';
import { Sheet } from '../../ui/Sheet';

/** Celebração ao concluir as 3 etapas (DS §4.1, tabela de estados). */
export function DayCompletedSheet({
  dayNumber,
  onClose,
}: {
  dayNumber: number | null;
  onClose: () => void;
}) {
  return (
    <Sheet
      open={dayNumber !== null}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={
        <>
          Mais um passo <em className="accent">seu</em>.
        </>
      }
    >
      <ArchFrame>
        <p className="kicker">Dia {dayNumber} concluído</p>
        <p className="mt-3 text-md text-body">
          Você ouviu, refletiu e agiu. Isso é cuidar de você.
        </p>
      </ArchFrame>
      <div className="mt-6">
        <Button fullWidth onClick={onClose}>
          Voltar para o início
        </Button>
      </div>
    </Sheet>
  );
}
