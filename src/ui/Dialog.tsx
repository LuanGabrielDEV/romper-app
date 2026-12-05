import { useId, type ReactNode } from 'react';
import { useModalDialog } from './useModalDialog';

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** O que acontece, em linguagem simples (vira a descrição acessível). */
  children: ReactNode;
  /** Botões (ex.: destrutivo + "Manter minha conta"). */
  actions: ReactNode;
}

/** Diálogo de confirmação (DS §3) para ações irreversíveis, sobre o <dialog> nativo. */
export function Dialog({ open, ...props }: DialogProps) {
  return open ? <DialogContent {...props} /> : null;
}

function DialogContent({ onOpenChange, title, children, actions }: Omit<DialogProps, 'open'>) {
  const ref = useModalDialog();
  const titleId = useId();
  const bodyId = useId();
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      onCancel={(event) => {
        event.preventDefault();
        onOpenChange(false);
      }}
      className="m-auto w-[calc(100%-2*var(--gutter))] max-w-app rounded-xl bg-canvas p-6 text-body shadow-modal backdrop:bg-overlay"
    >
      <h2 id={titleId} className="text-2xl">
        {title}
      </h2>
      <p id={bodyId} className="mt-3 text-md text-body">
        {children}
      </p>
      {actions ? <div className="mt-8 flex flex-col gap-3">{actions}</div> : null}
    </dialog>
  );
}
