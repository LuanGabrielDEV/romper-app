import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'className' | 'aria-label'
> {
  /** Nome acessível obrigatório: o ícone sozinho não diz nada a um leitor de tela. */
  label: string;
  icon: ReactNode;
  /** plain = sem fundo · outline = contorno da cor do texto (ex.: ±15 s no player). */
  variant?: 'plain' | 'outline';
}

export function IconButton({
  label,
  icon,
  variant = 'plain',
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-label={label}
      className={`tap pressable focus-ring grid place-items-center rounded-pill transition-colors duration-fast ${
        variant === 'outline' ? 'border border-current' : 'hover:bg-sunken'
      }`}
    >
      <span aria-hidden="true" className="grid place-items-center">
        {icon}
      </span>
    </button>
  );
}
