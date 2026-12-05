import { Plus } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';

interface FabProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'className' | 'aria-label'
> {
  label: string;
  /** true = fixo acima da barra inferior (padrão do Diário) · false = no fluxo (galeria). */
  floating?: boolean;
}

/** Botão de criar (DS §3): oliva, 56 px, só no Diário. */
export function Fab({ label, floating = true, type = 'button', ...rest }: FabProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-label={label}
      className={`tone-olive pressable focus-ring grid size-14 place-items-center rounded-pill shadow-overlay ${
        floating
          ? 'fixed right-[max(var(--gutter),var(--safe-right))] bottom-[calc(var(--bottom-nav-height)+var(--safe-bottom)+var(--space-4))] z-(--z-sticky)'
          : ''
      }`}
    >
      <Plus aria-hidden="true" size={26} strokeWidth={1.75} />
    </button>
  );
}
