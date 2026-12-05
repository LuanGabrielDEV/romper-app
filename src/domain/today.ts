import { z } from 'zod';
import { parseContract } from './contract';
import { count, id, timestamp } from './schemas';

/**
 * Estado da tela "Hoje", espelho de public.get_today() (ARCHITECTURE §5.2).
 * Union discriminada: cada tela trata só os campos que existem no seu estado.
 */
export interface TodayDay {
  trackDayId: string;
  dayNumber: number;
  title: string;
  availableFrom: Date;
  publishAt: Date | null;
  grantedFree: boolean;
  /** Etapas independentes (D-08): áudio ≥ 80%, pergunta respondida, atividade feita. */
  steps: { audio: boolean; question: boolean; activity: boolean };
}

interface WithDay<S extends string> {
  status: S;
  trackId: string;
  completedToday: number;
  /** Já concluiu um dia hoje: o app sugere "um dia por vez", sem bloquear (RN-05). */
  paceHint: boolean;
  day: TodayDay;
}

export type TodayStatus =
  | { status: 'needs_assessment' }
  | WithDay<'available'>
  | WithDay<'waiting_calendar'>
  | WithDay<'paywall'>
  | { status: 'waiting_content'; trackId: string; completedToday: number; day: TodayDay | null }
  | { status: 'journey_completed'; trackId: string; completedToday: number };

export type TodayStatusName = TodayStatus['status'];

const statusSchema = z.object({
  status: z.enum([
    'needs_assessment',
    'available',
    'waiting_calendar',
    'waiting_content',
    'paywall',
    'journey_completed',
  ]),
});

const dayRowSchema = z.object({
  track_id: id,
  track_day_id: id,
  day_number: z.number().int().positive(),
  title: z.string().min(1),
  available_from: timestamp,
  publish_at: timestamp.nullable(),
  granted_free: z.boolean(),
  audio_completed: z.boolean(),
  question_answered: z.boolean(),
  activity_done: z.boolean(),
  completed_today: count,
  pace_hint: z.boolean(),
});

const shortRowSchema = z.object({ track_id: id, completed_today: count });

type DayRow = z.output<typeof dayRowSchema>;

function toDay(row: DayRow): TodayDay {
  return {
    trackDayId: row.track_day_id,
    dayNumber: row.day_number,
    title: row.title,
    availableFrom: row.available_from,
    publishAt: row.publish_at,
    grantedFree: row.granted_free,
    steps: {
      audio: row.audio_completed,
      question: row.question_answered,
      activity: row.activity_done,
    },
  };
}

function withDay<S extends 'available' | 'waiting_calendar' | 'paywall'>(
  status: S,
  raw: unknown,
): WithDay<S> {
  const row = parseContract(dayRowSchema, raw, 'get_today');
  return {
    status,
    trackId: row.track_id,
    completedToday: row.completed_today,
    paceHint: row.pace_hint,
    day: toDay(row),
  };
}

export function parseToday(raw: unknown): TodayStatus {
  const { status } = parseContract(statusSchema, raw, 'get_today');
  switch (status) {
    case 'needs_assessment':
      return { status };
    case 'available':
    case 'waiting_calendar':
    case 'paywall':
      return withDay(status, raw);
    case 'waiting_content': {
      // Dois formatos: dia cadastrado mas não publicado, ou nenhum dia cadastrado ainda
      const full = dayRowSchema.safeParse(raw);
      if (full.success) {
        return {
          status,
          trackId: full.data.track_id,
          completedToday: full.data.completed_today,
          day: toDay(full.data),
        };
      }
      const short = parseContract(shortRowSchema, raw, 'get_today');
      return { status, trackId: short.track_id, completedToday: short.completed_today, day: null };
    }
    case 'journey_completed': {
      const short = parseContract(shortRowSchema, raw, 'get_today');
      return { status, trackId: short.track_id, completedToday: short.completed_today };
    }
  }
}

/** Resposta de record_audio_progress / mark_activity_done: { day_completed } + get_today(). */
export interface StepResult {
  dayCompleted: boolean;
  today: TodayStatus;
}

export function parseStepResult(raw: unknown): StepResult {
  const { day_completed } = parseContract(
    z.object({ day_completed: z.boolean() }),
    raw,
    'record_audio_progress/mark_activity_done',
  );
  return { dayCompleted: day_completed, today: parseToday(raw) };
}
