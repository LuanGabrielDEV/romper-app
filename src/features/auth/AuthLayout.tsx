import type { ReactNode } from 'react';
import { useDocumentTitle } from '../../app/useDocumentTitle';
import { Eyebrow } from '../../ui/Eyebrow';

/** Moldura das telas de conta: rótulo, título e conteúdo, uma ação principal. */
export function AuthLayout({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow: string;
  children: ReactNode;
}) {
  useDocumentTitle(title);
  return (
    <section className="pt-16 pb-12">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1 className="mt-2 text-3xl">{title}</h1>
      <div className="mt-8">{children}</div>
    </section>
  );
}
