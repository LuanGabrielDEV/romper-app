import { Check, CircleAlert, Clock, Sprout, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type Tone = 'info' | 'warning' | 'success' | 'error';

const STYLE: Record<Tone, { className: string; icon: LucideIcon }> = {
  info: { className: 'bg-info-soft text-info', icon: Sprout },
  warning: { className: 'bg-warning-soft text-warning', icon: Clock },
  success: { className: 'bg-success-soft text-success', icon: Check },
  error: { className: 'bg-error-soft text-error', icon: CircleAlert },
};

/** Faixa de aviso (DS §3): não bloqueia, sempre com ícone + texto; erro vira alerta. */
export function Banner({ tone, children }: { tone: Tone; children: ReactNode }) {
  const { className, icon: Icon } = STYLE[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-lg p-4 text-sm ${className}`}
    >
      <Icon aria-hidden="true" size={20} strokeWidth={1.75} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
