import type { HTMLAttributes } from 'react';

/** Moldura em arco do site (DS §1): só em boas-vindas, paywall e celebração. */
export function ArchFrame({
  children,
  ...rest
}: Omit<HTMLAttributes<HTMLDivElement>, 'className'>) {
  return (
    <div {...rest} className="rounded-arch border border-frame p-2">
      <div className="rounded-arch bg-aurora px-6 pt-16 pb-6 text-center">{children}</div>
    </div>
  );
}
