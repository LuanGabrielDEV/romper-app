import { Check, ChevronRight } from 'lucide-react';
import { useId, useState, type SubmitEvent } from 'react';
import type { ReflectionAnswer } from '../../domain/day';
import type { DomainError } from '../../lib/errors';
import { Banner } from '../../ui/Banner';
import { Button } from '../../ui/Button';
import { TextArea } from '../../ui/Field';
import { Sheet } from '../../ui/Sheet';

/** Limite da resposta (o banco aceita até 20 mil caracteres). */
const ANSWER_MAX = 20_000;

interface QuestionCardProps {
  question: string;
  done: boolean;
  answer: ReflectionAnswer | null;
  saving: boolean;
  error: DomainError | null;
  onSave: (input: { clientId: string; body: string }, onSaved: () => void) => void;
}

/** Card da pergunta (DS §4.1, item 4): responder abre o sheet; respondida mostra o começo. */
export function QuestionCard({ question, done, answer, saving, error, onSave }: QuestionCardProps) {
  const titleId = useId();
  const [open, setOpen] = useState(false);
  return (
    <section aria-labelledby={titleId} className="tone-sand rounded-lg p-5">
      <p className="eyebrow flex items-center gap-1">
        {done ? (
          <>
            Pergunta do dia · respondida <Check aria-hidden="true" size={14} strokeWidth={2.5} />
          </>
        ) : (
          'Pergunta do dia'
        )}
      </p>
      <h2 id={titleId} className="mt-2 text-xl">
        {question}
      </h2>
      {answer ? <p className="mt-3 line-clamp-2 text-md text-body">{answer.body}</p> : null}
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
        }}
        className="tap focus-ring pressable mt-3 -ml-2 inline-flex items-center gap-1 rounded-md px-2 font-bold text-ink"
      >
        {answer ? 'Editar minha resposta' : 'Responder'}
        <ChevronRight aria-hidden="true" size={18} strokeWidth={2} />
      </button>
      {open ? (
        <AnswerSheet
          question={question}
          answer={answer}
          saving={saving}
          error={error}
          onClose={() => {
            setOpen(false);
          }}
          onSave={onSave}
        />
      ) : null}
    </section>
  );
}

function AnswerSheet({
  question,
  answer,
  saving,
  error,
  onClose,
  onSave,
}: Omit<QuestionCardProps, 'done'> & { onClose: () => void }) {
  // O client_id nasce com o sheet: reenviar (rede instável) atualiza a MESMA resposta
  const [clientId] = useState(() => answer?.clientId ?? crypto.randomUUID());
  const [body, setBody] = useState(answer?.body ?? '');
  const [empty, setEmpty] = useState<string>();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = body.trim();
    if (!text) {
      setEmpty('Escreva algumas palavras antes de salvar.');
      return;
    }
    setEmpty(undefined);
    onSave({ clientId, body: text }, onClose);
  }

  return (
    <Sheet
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title="Pergunta do dia"
    >
      <p className="font-display text-lg text-ink">{question}</p>
      <form noValidate onSubmit={handleSubmit} className="mt-5 flex flex-col gap-5">
        {error ? <Banner tone="error">{error.message}</Banner> : null}
        <TextArea
          label="Sua resposta"
          labelNote="só você lê"
          rows={6}
          maxLength={ANSWER_MAX}
          value={body}
          error={empty}
          onChange={(event) => {
            setBody(event.target.value);
          }}
        />
        <Button type="submit" fullWidth loading={saving} loadingLabel="Salvando…">
          Salvar minha resposta
        </Button>
      </form>
    </Sheet>
  );
}
