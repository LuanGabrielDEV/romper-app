import type { TodayDay } from '../../domain/today';
import { Banner } from '../../ui/Banner';
import { Button } from '../../ui/Button';
import { Skeleton } from '../../ui/Skeleton';
import { ActivityCard } from './ActivityCard';
import { AudioCard } from './AudioCard';
import { QuestionCard } from './QuestionCard';
import { useAnswer, useDayContent, useDaySteps } from './queries';

interface AvailableDayProps {
  day: TodayDay;
  paceHint: boolean;
  onDayCompleted: (dayNumber: number) => void;
}

/**
 * Dia disponível: áudio, pergunta e atividade, INDEPENDENTES (D-08), em qualquer ordem.
 * O estado de cada etapa vem do banco (get_today); a tela só envia as ações.
 */
export function AvailableDay({ day, paceHint, onDayCompleted }: AvailableDayProps) {
  const content = useDayContent(day.trackDayId);
  const answer = useAnswer(day.trackDayId);
  const steps = useDaySteps(day.trackDayId, onDayCompleted);

  if (content.isPending) return <Skeleton label="Preparando o conteúdo do dia" lines={4} />;
  if (content.isError) {
    return (
      <div className="flex flex-col items-start gap-4">
        <Banner tone="error">{content.error.message}</Banner>
        <Button
          variant="secondary"
          size="md"
          onClick={() => {
            void content.refetch();
          }}
        >
          Tentar de novo
        </Button>
      </div>
    );
  }

  const { data } = content;
  return (
    <div className="flex flex-col gap-4">
      <AudioCard
        title={day.title}
        content={data}
        done={day.steps.audio}
        paceHint={paceHint}
        progressError={steps.audio.error}
        onProgress={(position) => {
          steps.audio.mutate(position);
        }}
      />
      <QuestionCard
        question={data.question}
        done={day.steps.question}
        answer={answer.data ?? null}
        saving={steps.answer.isPending}
        error={steps.answer.error}
        onSave={(input, onSaved) => {
          steps.answer.mutate(input, { onSuccess: onSaved });
        }}
      />
      <ActivityCard
        title={data.activityTitle}
        instructions={data.activityInstructions}
        minutes={data.activityMinutes}
        done={day.steps.activity}
        saving={steps.activity.isPending}
        error={steps.activity.error}
        onDone={() => {
          steps.activity.mutate(undefined);
        }}
      />
    </div>
  );
}
