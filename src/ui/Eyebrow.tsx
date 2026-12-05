import type { ReactNode } from 'react';

/** Rótulo em caixa-alta acima do título ("ÁUDIO DO DIA · 3 MIN"). */
export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="eyebrow">{children}</p>;
}
