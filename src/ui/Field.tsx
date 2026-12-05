import { CircleAlert } from 'lucide-react';
import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';

interface FieldShellProps {
  id: string;
  label: string;
  labelNote?: string | undefined;
  hint?: string | undefined;
  error?: string | undefined;
  hintId: string;
  errorId: string;
  counter?: ReactNode;
  children: ReactNode;
}

function FieldShell({
  id,
  label,
  labelNote,
  hint,
  error,
  hintId,
  errorId,
  counter,
  children,
}: FieldShellProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-bold text-ink">
        {label}
        {labelNote ? <span className="font-regular text-muted"> · {labelNote}</span> : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="flex items-center gap-2 text-sm text-error">
          <CircleAlert aria-hidden="true" size={16} strokeWidth={1.75} />
          {error}
        </p>
      ) : null}
      {counter}
    </div>
  );
}

function describedBy(
  hint: string | undefined,
  error: string | undefined,
  hintId: string,
  errorId: string,
) {
  if (error) return errorId;
  if (hint) return hintId;
  return undefined;
}

const CONTROL =
  'focus-ring w-full rounded-lg border bg-raised px-4 text-md text-body placeholder:text-muted disabled:text-disabled';

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> {
  label: string;
  hint?: string | undefined;
  /** Mensagem de erro (sem culpa). undefined = sem erro; aceita vir direto do estado do formulário. */
  error?: string | undefined;
}

/** Campo de texto (DS §3): rótulo real acima, dica ou erro ligados por aria-describedby. */
export function TextField({ label, hint, error, ...rest }: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-dica`;
  const errorId = `${id}-erro`;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} hintId={hintId} errorId={errorId}>
      <input
        {...rest}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint, error, hintId, errorId)}
        className={`${CONTROL} h-11 ${error ? 'border-error' : 'border-control'}`}
      />
    </FieldShell>
  );
}

interface TextAreaProps extends Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'id' | 'className'
> {
  label: string;
  /** Complemento discreto do rótulo ("só você lê"). */
  labelNote?: string | undefined;
  hint?: string | undefined;
  error?: string | undefined;
}

export function TextArea({
  label,
  labelNote,
  hint,
  error,
  maxLength,
  value,
  rows = 4,
  ...rest
}: TextAreaProps) {
  const id = useId();
  const hintId = `${id}-dica`;
  const errorId = `${id}-erro`;
  const length = typeof value === 'string' ? value.length : null;
  const counter =
    maxLength !== undefined && length !== null ? (
      <p className="self-end text-xs text-muted tabular-nums">
        {length}/{maxLength}
      </p>
    ) : null;
  return (
    <FieldShell
      id={id}
      label={label}
      labelNote={labelNote}
      hint={hint}
      error={error}
      hintId={hintId}
      errorId={errorId}
      counter={counter}
    >
      <textarea
        {...rest}
        id={id}
        rows={rows}
        value={value}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint, error, hintId, errorId)}
        className={`${CONTROL} py-3 leading-relaxed ${error ? 'border-error' : 'border-control'}`}
      />
    </FieldShell>
  );
}
