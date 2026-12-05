import type { ReactNode } from 'react';
import { useDocumentTitle } from './useDocumentTitle';

interface PagePlaceholderProps {
  title: string;
  eyebrow: string;
  children: ReactNode;
}

/** Tela provisória das áreas que ainda serão construídas (S1-13 em diante). */
export function PagePlaceholder({ title, eyebrow, children }: PagePlaceholderProps) {
  useDocumentTitle(title);
  return (
    <section className="pt-16">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-2 text-3xl">{title}</h1>
      <p className="mt-4 max-w-reading text-md text-body">{children}</p>
    </section>
  );
}
