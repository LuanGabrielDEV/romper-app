import type { ReactNode } from 'react';
import { Link } from 'react-router';

/** Link de texto da marca (DS §3): terracota, sublinhado discreto, alvo de toque quando isolado. */
export function TextLink({
  to,
  children,
  standalone = false,
}: {
  to: string;
  children: ReactNode;
  standalone?: boolean;
}) {
  return (
    <Link
      to={to}
      className={`focus-ring font-bold text-link underline decoration-hairline underline-offset-4 hover:text-link-hover ${
        standalone ? 'tap inline-flex items-center' : ''
      }`}
    >
      {children}
    </Link>
  );
}
