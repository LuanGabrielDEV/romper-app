import { ArrowLeft } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import type { AssessmentQuestion } from '../../domain/assessment';
import type { DomainError } from '../../lib/errors';
import { Banner } from '../../ui/Banner';
import { Button } from '../../ui/Button';
import { IconButton } from '../../ui/IconButton';
import { ProgressBar } from '../../ui/ProgressBar';
import { ConfidenceScale } from './ConfidenceScale';
import { LikertScale } from './LikertScale';
import { useFocusOnMount } from './useFocusOnMount';

interface StepShellProps {
  eyebrow: string;
  title: string;
  /** Posição na avaliação (1…total+1), para o progresso "3 de 12". */
  number: number;
  total: number;
  onBack: () => void;
  saving: boolean;
  error: DomainError | null;
  actionLabel: string;
  onSubmit: (value: number) => void;
  initial: number | null;
  scale: (labelledBy: string, value: number | null, onChange: (v: number) => void) => ReactNode;
}

/** Uma pergunta por tela (DS §4.8): voltar sempre disponível, progresso e uma ação principal. */
function StepShell({
  eyebrow,
  title,
  number,
  total,
  onBack,
  saving,
  error,
  actionLabel,
  onSubmit,
  initial,
  scale,
}: StepShellProps) {
  const titleId = useId();
  const heading = useFocusOnMount<HTMLHeadingElement>();
  const [value, setValue] = useState<number | null>(initial);
  const [missing, setMissing] = useState(false);
  const steps = total + 1;
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-4">
        <IconButton
          label="Voltar"
          icon={<ArrowLeft size={22} strokeWidth={1.75} />}
          onClick={onBack}
        />
        <p className="text-sm text-muted tabular-nums">
          {number > total ? 'Última etapa' : `${String(number)} de ${String(total)}`}
        </p>
      </div>
      <div className="mt-3">
        <ProgressBar
          value={(number - 1) / steps}
          label="Progresso da avaliação"
          valueText={`Etapa ${String(number)} de ${String(steps)}`}
        />
      </div>
      <p className="eyebrow mt-10">{eyebrow}</p>
      <h1 id={titleId} ref={heading} tabIndex={-1} className="mt-2 font-display text-2xl">
        {title}
      </h1>
      <div className="mt-8">
        {scale(titleId, value, (next) => {
          setValue(next);
          setMissing(false);
        })}
      </div>
      {missing ? (
        <p role="alert" className="mt-4 text-sm text-error">
          Escolha uma opção para continuar.
        </p>
      ) : null}
      {error ? (
        <div className="mt-4">
          <Banner tone="error">{error.message}</Banner>
        </div>
      ) : null}
      <div className="mt-10">
        <Button
          fullWidth
          loading={saving}
          loadingLabel="Salvando…"
          onClick={() => {
            if (value === null) {
              setMissing(true);
              return;
            }
            onSubmit(value);
          }}
        >
          {actionLabel}
        </Button>
      </div>
    </div>
  );
}

interface QuestionStepProps {
  question: AssessmentQuestion;
  number: number;
  total: number;
  initial: number | null;
  saving: boolean;
  error: DomainError | null;
  onBack: () => void;
  onAnswer: (value: number) => void;
}

export function QuestionStep({ question, onAnswer, ...rest }: QuestionStepProps) {
  return (
    <StepShell
      {...rest}
      eyebrow="Avaliação inicial"
      title={question.prompt}
      actionLabel="Continuar"
      onSubmit={onAnswer}
      scale={(labelledBy, value, onChange) => (
        <LikertScale labelledBy={labelledBy} value={value} onChange={onChange} />
      )}
    />
  );
}

interface ConfidenceStepProps {
  total: number;
  saving: boolean;
  error: DomainError | null;
  onBack: () => void;
  onFinish: (confidence: number) => void;
}

/** Fim da avaliação: confiança 0–10, a linha de base da evolução (RN-08). */
export function ConfidenceStep({ total, onFinish, ...rest }: ConfidenceStepProps) {
  return (
    <StepShell
      {...rest}
      number={total + 1}
      total={total}
      initial={null}
      eyebrow="Última pergunta"
      title="De 0 a 10, quanto você confia que consegue mudar o que precisa mudar hoje?"
      actionLabel="Ver minha trilha"
      onSubmit={onFinish}
      scale={(labelledBy, value, onChange) => (
        <ConfidenceScale labelledBy={labelledBy} value={value} onChange={onChange} />
      )}
    />
  );
}
