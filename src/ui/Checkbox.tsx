import { CircleAlert } from 'lucide-react';
import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

interface CheckboxProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'id' | 'className'
> {
  /** Pode conter links (ex.: "Li e aceito os termos de uso"). */
  label: ReactNode;
  error?: string | undefined;
}

/** Caixa de seleção nativa na cor da marca, com área de toque ≥ 44 px e erro ligado. */
export function Checkbox({ label, error, ...rest }: CheckboxProps) {
  const id = useId();
  const errorId = `${id}-erro`;
  return (
    <div>
      <div className="flex min-h-11 items-start gap-3 py-2">
        <input
          {...rest}
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="focus-ring mt-0.5 size-5 shrink-0 accent-(--action-primary-bg)"
        />
        <label htmlFor={id} className="text-sm text-body">
          {label}
        </label>
      </div>
      {error ? (
        <p id={errorId} className="flex items-center gap-2 text-sm text-error">
          <CircleAlert aria-hidden="true" size={16} strokeWidth={1.75} />
          {error}
        </p>
      ) : null}
    </div>
  );
}
