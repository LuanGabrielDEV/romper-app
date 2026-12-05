import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';
import { Spinner } from './Spinner';

type Variant = 'primary' | 'secondary' | 'danger';
type Size = 'md' | 'lg';

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  /** primary = pílula terracota (uma por tela) · secondary = contorno · danger = só em confirmação. */
  variant?: Variant;
  /** md = 44 px (ações secundárias) · lg = 56 px (ação principal). */
  size?: Size;
  fullWidth?: boolean;
  loading?: boolean;
  /** Texto durante o carregamento ("Salvando…"). Sem ele, o rótulo é mantido. */
  loadingLabel?: string;
  icon?: ReactNode;
}

const VARIANT: Record<Variant, string> = {
  primary: 'bg-action text-on-action hover:bg-action-hover active:bg-action-pressed',
  secondary: 'border border-control text-ink hover:bg-secondary-hover',
  danger: 'bg-danger text-on-danger',
};

const SIZE: Record<Size, string> = {
  md: 'h-11 px-6 text-base',
  lg: 'h-14 px-8 text-md',
};

/** Botão da marca (DS §3). O rótulo diz o resultado da ação ("Salvar minha resposta"). */
export function Button({
  variant = 'primary',
  size = 'lg',
  fullWidth = false,
  loading = false,
  loadingLabel,
  icon,
  type = 'button',
  onClick,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      onClick={(event) => {
        if (loading) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      className={`pressable focus-ring inline-flex items-center justify-center gap-2 rounded-pill font-bold transition-colors duration-fast disabled:cursor-not-allowed disabled:border-transparent disabled:bg-sunken disabled:text-disabled ${SIZE[size]} ${VARIANT[variant]} ${fullWidth ? 'w-full' : ''}`}
    >
      {loading ? <Spinner /> : icon}
      <span>{loading && loadingLabel ? loadingLabel : children}</span>
    </button>
  );
}

interface ButtonLinkProps {
  to: string;
  variant?: Exclude<Variant, 'danger'>;
  size?: Size;
  fullWidth?: boolean;
  icon?: ReactNode;
  children: ReactNode;
}

/** Navegação com cara de botão (ação principal de um estado que leva a outra tela). */
export function ButtonLink({
  to,
  variant = 'primary',
  size = 'lg',
  fullWidth = false,
  icon,
  children,
}: ButtonLinkProps) {
  return (
    <Link
      to={to}
      className={`pressable focus-ring inline-flex items-center justify-center gap-2 rounded-pill font-bold transition-colors duration-fast ${SIZE[size]} ${VARIANT[variant]} ${fullWidth ? 'w-full' : ''}`}
    >
      {icon}
      <span>{children}</span>
    </Link>
  );
}
