import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useDocumentTitle } from '../../app/useDocumentTitle';
import { firstUnanswered, type RomperStage } from '../../domain/assessment';
import { Banner } from '../../ui/Banner';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { Skeleton } from '../../ui/Skeleton';
import { ConfidenceStep, QuestionStep } from './AssessmentFlow';
import { AssessmentResult } from './AssessmentResult';
import {
  useFinishAssessment,
  useOnboardingProfile,
  useQuestions,
  useSaveAnswer,
  useStartAssessment,
  useStartTrack,
  useTracks,
} from './useAssessment';
import { Welcome } from './Welcome';

type Step =
  | { kind: 'intro' }
  | { kind: 'question'; index: number }
  | { kind: 'confidence' }
  | { kind: 'result'; stage: RomperStage };

interface Attempt {
  id: string;
  /** questionId → valor 1–5 já gravado no banco. */
  answers: Record<string, number>;
}

/**
 * Avaliação inicial e escolha da trilha (RN-08, DS §4.8). Retoma a tentativa aberta na primeira
 * pergunta sem resposta; com a avaliação feita e sem trilha iniciada, abre direto no resultado.
 */
export function OnboardingPage() {
  useDocumentTitle('Sua avaliação');
  const navigate = useNavigate();
  const profile = useOnboardingProfile();
  const questions = useQuestions();
  const tracks = useTracks();
  const start = useStartAssessment();
  const save = useSaveAnswer();
  const finish = useFinishAssessment();
  const startTrack = useStartTrack();
  const [chosen, setChosen] = useState<Step | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);

  // Com dados guardados, a tela segue mesmo se a atualização falhar (sem internet)
  if (!profile.data || !questions.data || !tracks.data) {
    const failure = profile.error ?? questions.error ?? tracks.error;
    if (failure) {
      return (
        <div className="flex flex-col items-start gap-4 pt-12">
          <Banner tone="error">{failure.message}</Banner>
          <Button
            variant="secondary"
            size="md"
            onClick={() => {
              void profile.refetch();
              void questions.refetch();
              void tracks.refetch();
            }}
          >
            Tentar de novo
          </Button>
        </div>
      );
    }
    return (
      <div className="pt-12">
        <Skeleton label="Preparando sua avaliação" lines={4} />
      </div>
    );
  }
  // Já tem trilha em andamento: a avaliação inicial ficou para trás
  if (profile.data.currentTrackId && !startTrack.isPending) {
    return <Navigate to="/hoje" replace />;
  }

  const list = questions.data;
  const total = list.length;
  const recommended = profile.data.recommendedStage;
  const step: Step =
    chosen ?? (recommended ? { kind: 'result', stage: recommended } : { kind: 'intro' });

  if (total === 0 && step.kind !== 'result') {
    return (
      <EmptyState eyebrow="Avaliação inicial" title="Sua avaliação está sendo preparada.">
        Volte em breve: assim que as perguntas estiverem prontas, você começa por aqui.
      </EmptyState>
    );
  }

  function goToQuestion(index: number) {
    setChosen(index >= total ? { kind: 'confidence' } : { kind: 'question', index });
  }

  return (
    <div className="pt-12 pb-12">
      {step.kind === 'intro' ? (
        <Welcome
          total={total}
          starting={start.isPending}
          error={start.error}
          onStart={() => {
            start.mutate(undefined, {
              onSuccess: ({ attemptId, answers }) => {
                setAttempt({
                  id: attemptId,
                  answers: Object.fromEntries(answers.map((a) => [a.questionId, a.value])),
                });
                goToQuestion(firstUnanswered(list, answers));
              },
            });
          }}
        />
      ) : null}

      {step.kind === 'question' && attempt
        ? (() => {
            const question = list[step.index];
            if (!question) return null;
            return (
              <QuestionStep
                key={question.id}
                question={question}
                number={step.index + 1}
                total={total}
                initial={attempt.answers[question.id] ?? null}
                saving={save.isPending}
                error={save.error}
                onBack={() => {
                  save.reset();
                  setChosen(
                    step.index === 0
                      ? { kind: 'intro' }
                      : { kind: 'question', index: step.index - 1 },
                  );
                }}
                onAnswer={(value) => {
                  save.mutate(
                    { attemptId: attempt.id, questionId: question.id, value },
                    {
                      onSuccess: () => {
                        setAttempt({
                          ...attempt,
                          answers: { ...attempt.answers, [question.id]: value },
                        });
                        goToQuestion(step.index + 1);
                      },
                    },
                  );
                }}
              />
            );
          })()
        : null}

      {step.kind === 'confidence' && attempt ? (
        <ConfidenceStep
          total={total}
          saving={finish.isPending}
          error={finish.error}
          onBack={() => {
            finish.reset();
            goToQuestion(total - 1);
          }}
          onFinish={(confidence) => {
            finish.mutate(
              { attemptId: attempt.id, confidence },
              {
                onSuccess: (result) => {
                  setChosen({ kind: 'result', stage: result.recommendedStage });
                },
              },
            );
          }}
        />
      ) : null}

      {step.kind === 'result' ? (
        <AssessmentResult
          stage={step.stage}
          tracks={tracks.data}
          startingTrackId={startTrack.isPending ? startTrack.variables : null}
          error={startTrack.error}
          onStart={(trackId) => {
            startTrack.mutate(trackId, {
              onSuccess: () => {
                void navigate('/hoje', { replace: true });
              },
            });
          }}
        />
      ) : null}
    </div>
  );
}
