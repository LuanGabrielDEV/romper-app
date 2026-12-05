import { clampFraction } from './clamp';

interface ProgressRingProps {
  value: number;
  /** Complemento do percentual no nome acessível: "60% da trilha Reconhecer". */
  label: string;
}

const RADIUS = 15;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Anel de progresso (DS §1): arco oliva sobre trilho areia, percentual no centro. */
export function ProgressRing({ value, label }: ProgressRingProps) {
  const percent = Math.round(clampFraction(value) * 100);
  return (
    <div
      role="img"
      aria-label={`${String(percent)}% ${label}`}
      className="relative size-16 shrink-0"
    >
      <svg aria-hidden="true" viewBox="0 0 36 36" className="size-16 -rotate-90">
        <circle
          cx="18"
          cy="18"
          r={RADIUS}
          fill="none"
          strokeWidth="3.5"
          className="stroke-progress-track"
        />
        <circle
          cx="18"
          cy="18"
          r={RADIUS}
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          className="stroke-progress transition-[stroke-dashoffset] duration-slow ease-gentle"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - percent / 100)}
        />
      </svg>
      <span
        aria-hidden="true"
        className="absolute inset-0 grid place-items-center text-sm font-bold text-ink tabular-nums"
      >
        {percent}%
      </span>
    </div>
  );
}
