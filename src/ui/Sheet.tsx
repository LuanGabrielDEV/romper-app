import { X } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { IconButton } from './IconButton';
import { useModalDialog } from './useModalDialog';

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Texto do título; aceita marcação (ex.: destaque `.accent` na celebração). */
  title: ReactNode;
  children: ReactNode;
}

/** Sheet de baixo para cima (DS §3), sobre o <dialog> nativo. Fecha com Esc, véu ou "Fechar". */
export function Sheet({ open, ...props }: SheetProps) {
  return open ? <SheetContent {...props} /> : null;
}

function SheetContent({ onOpenChange, title, children }: Omit<SheetProps, 'open'>) {
  const ref = useModalDialog();
  const titleId = useId();
  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- clique no véu (fora do conteúdo); pelo teclado, Esc fecha (nativo do <dialog>)
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onOpenChange(false);
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onOpenChange(false);
      }}
      className="mx-auto mt-auto mb-0 max-h-[85dvh] w-full max-w-app overflow-y-auto rounded-t-xl bg-canvas px-gutter pt-6 pb-safe text-body shadow-overlay backdrop:bg-overlay"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId} className="pt-2 text-xl">
          {title}
        </h2>
        <IconButton
          label="Fechar"
          icon={<X size={22} strokeWidth={1.75} />}
          onClick={() => {
            onOpenChange(false);
          }}
        />
      </div>
      <div className="mt-4">{children}</div>
    </dialog>
  );
}
