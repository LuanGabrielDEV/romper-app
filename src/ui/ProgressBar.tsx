import { clampFraction } from './clamp';

interface ProgressBarProps {
  /** Fração de 0 a 1. */
  value: number;
  label: string;
  /** Texto lido pelo leitor de tela ("12 de 21 dias"). */
  valueText?: string;
  /** default = trilho areia · raised = trilho claro (sobre cards areia/argila). */
  track?: 'default' | 'raised';
}

export function ProgressBar({ value, label, valueText, track = 'default' }: ProgressBarProps) {
  const fraction = clampFraction(value);
  const percent = Math.round(fraction * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={valueText}
      className={`h-1.5 overflow-hidden rounded-pill ${track === 'raised' ? 'bg-raised' : 'bg-progress-track'}`}
    >
      <div
        className="h-full rounded-pill bg-progress transition-[width] duration-slow ease-gentle"
        style={{ width: `${String(percent)}%` }}
      />
    </div>
  );
}
