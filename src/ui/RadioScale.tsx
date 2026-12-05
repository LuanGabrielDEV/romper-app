import { Check } from 'lucide-react';
import { useRef, type KeyboardEvent } from 'react';

export interface ScaleOption {
  value: number;
  /** Texto visível dentro da pílula (o número). */
  label: string;
  /** Sentido da opção, lido junto com o número ("1, Discordo totalmente"). */
  meaning?: string;
}

interface RadioScaleProps {
  /** id do texto que nomeia o grupo (a pergunta). */
  labelledBy: string;
  options: readonly ScaleOption[];
  value: number | null;
  onChange: (value: number) => void;
  /** Rótulos visuais das pontas ("Discordo totalmente" / "Concordo totalmente"). */
  startLabel: string;
  endLabel: string;
  /** Classes de grade (colunas) do grupo. */
  layout: string;
}

const NEXT = new Set(['ArrowRight', 'ArrowDown']);
const PREVIOUS = new Set(['ArrowLeft', 'ArrowUp']);

/**
 * Escala de escolha única (padrão ARIA radiogroup): Tab entra só na opção escolhida (ou na
 * primeira), setas mudam a escolha com volta nas pontas, Home/End vão aos extremos.
 * Escolhido = fundo do dia atual + borda dupla + ✓ (a cor nunca é o único sinal).
 */
export function RadioScale({
  labelledBy,
  options,
  value,
  onChange,
  startLabel,
  endLabel,
  layout,
}: RadioScaleProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const checkedIndex = options.findIndex((o) => o.value === value);
  const tabStop = checkedIndex === -1 ? 0 : checkedIndex;

  function choose(index: number) {
    const option = options[index];
    if (!option) return;
    onChange(option.value);
    refs.current[index]?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = options.length - 1;
    let target: number | null = null;
    if (NEXT.has(event.key)) target = index === last ? 0 : index + 1;
    else if (PREVIOUS.has(event.key)) target = index === 0 ? last : index - 1;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = last;
    else if (event.key === ' ' || event.key === 'Enter') target = index;
    if (target === null) return;
    event.preventDefault();
    choose(target);
  }

  return (
    <div role="radiogroup" aria-labelledby={labelledBy}>
      <div className={`grid gap-2 ${layout}`}>
        {options.map((option, index) => {
          const checked = index === checkedIndex;
          return (
            <button
              key={option.value}
              ref={(node) => {
                refs.current[index] = node;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={option.meaning ? `${option.label}, ${option.meaning}` : undefined}
              tabIndex={index === tabStop ? 0 : -1}
              onClick={() => {
                choose(index);
              }}
              onKeyDown={(event) => {
                handleKeyDown(event, index);
              }}
              className={`tap focus-ring pressable flex h-14 items-center justify-center gap-1 rounded-pill text-md font-bold tabular-nums transition-colors duration-fast ${
                checked
                  ? 'border-2 border-today-solid bg-today-soft text-today'
                  : 'border border-control text-ink hover:bg-secondary-hover'
              }`}
            >
              {option.label}
              {checked ? (
                <Check aria-hidden="true" size={14} strokeWidth={3} className="shrink-0" />
              ) : null}
            </button>
          );
        })}
      </div>
      <div aria-hidden="true" className="mt-3 flex justify-between gap-4 text-sm text-muted">
        <span>{startLabel}</span>
        <span className="text-right">{endLabel}</span>
      </div>
    </div>
  );
}
