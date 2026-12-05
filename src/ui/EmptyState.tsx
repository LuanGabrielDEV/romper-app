import type { ReactNode } from 'react';
import { Eyebrow } from './Eyebrow';

interface EmptyStateProps {
  eyebrow: string;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}

/** Estado vazio (DS §3): sempre convida, nunca só "nada aqui". */
export function EmptyState({ eyebrow, title, children, action }: EmptyStateProps) {
  return (
    <section className="py-12">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-2 text-2xl">{title}</h2>
      <p className="mt-3 max-w-reading text-md text-body">{children}</p>
      {action ? <div className="mt-8">{action}</div> : null}
    </section>
  );
}
