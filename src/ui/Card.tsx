import type { HTMLAttributes } from 'react';

export type CardTone = 'card' | 'sand' | 'clay' | 'olive' | 'terra';

interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Papéis fixos (DS §1): card informação · sand refletir · clay agir · olive ouvir/avançar · terra trilha 3. */
  tone?: CardTone;
  as?: 'div' | 'article' | 'section' | 'li';
  /** Só para layout (margem, grid). Cor vem sempre do tom. */
  className?: string;
}

/** Card tonal: o tom ajusta texto, rótulo e progresso por escopo, com contraste garantido. */
export function Card({ tone = 'card', as: Tag = 'div', className = '', ...rest }: CardProps) {
  const shadow = tone === 'card' ? 'shadow-raised' : '';
  return <Tag {...rest} className={`tone-${tone} rounded-lg p-5 ${shadow} ${className}`} />;
}
