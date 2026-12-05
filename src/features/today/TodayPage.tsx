import { useState } from 'react';
import { useDocumentTitle } from '../../app/useDocumentTitle';
import type { TodayStatus } from '../../domain/today';
import { Banner } from '../../ui/Banner';
import { Button } from '../../ui/Button';
import { Skeleton } from '../../ui/Skeleton';
import { useAuth } from '../auth/AuthContext';
import { AvailableDay } from './AvailableDay';
import { DayCompletedSheet } from './DayCompletedSheet';
import { Greeting, PaceHint, TrackProgressCard } from './DayHeader';
import {
  JourneyCompleted,
  NeedsAssessment,
  PaywallPlaceholder,
  WaitingCalendar,
  WaitingContent,
} from './TodayStates';
import { useToday } from './useToday';

/** Tela Hoje (DS §4.1): o que fazer agora, decidido pelo banco em get_today(). */
export function TodayPage() {
  useDocumentTitle('Hoje');
  const auth = useAuth();
  const today = useToday();
  const [now] = useState(() => new Date());
  const [celebrating, setCelebrating] = useState<number | null>(null);
  const name = auth.status === 'signed_in' ? auth.displayName : null;

  return (
    <div className="flex flex-col gap-6 pt-12 pb-12">
      <Greeting now={now} name={name} />
      {today.data ? (
        <TodayBody today={today.data} now={now} onDayCompleted={setCelebrating} />
      ) : today.isError ? (
        <div className="flex flex-col items-start gap-4">
          <Banner tone="error">{today.error.message}</Banner>
          <Button
            variant="secondary"
            size="md"
            onClick={() => {
              void today.refetch();
            }}
          >
            Tentar de novo
          </Button>
        </div>
      ) : (
        <Skeleton label="Preparando o seu dia" lines={4} />
      )}
      <DayCompletedSheet
        dayNumber={celebrating}
        onClose={() => {
          setCelebrating(null);
        }}
      />
    </div>
  );
}

function TodayBody({
  today,
  now,
  onDayCompleted,
}: {
  today: TodayStatus;
  now: Date;
  onDayCompleted: (dayNumber: number) => void;
}) {
  switch (today.status) {
    case 'needs_assessment':
      return <NeedsAssessment />;
    case 'journey_completed':
      return <JourneyCompleted />;
    case 'waiting_content':
      return <WaitingContent day={today.day} />;
    case 'waiting_calendar':
      return <WaitingCalendar day={today.day} now={now} />;
    case 'paywall':
      return <PaywallPlaceholder day={today.day} />;
    case 'available':
      return (
        <>
          {today.paceHint ? <PaceHint /> : null}
          <TrackProgressCard trackId={today.trackId} dayNumber={today.day.dayNumber} />
          {/* key: um dia novo começa com o estado das etapas zerado */}
          <AvailableDay
            key={today.day.trackDayId}
            day={today.day}
            paceHint={today.paceHint}
            onDayCompleted={onDayCompleted}
          />
        </>
      );
  }
}
