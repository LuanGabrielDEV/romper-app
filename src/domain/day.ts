import { z } from 'zod';
import { parseContract } from './contract';
import { id } from './schemas';

/** Conteúdo protegido do dia (public.day_contents): só chega para quem tem acesso ao dia. */
export interface DayContent {
  audioPath: string | null;
  audioDurationSeconds: number | null;
  question: string;
  activityTitle: string;
  activityInstructions: string;
  activityMinutes: number;
}

/** Metadados da trilha exibidos no card de progresso (public.tracks). */
export interface TrackInfo {
  title: string;
  plannedDays: number;
}

/** Resposta da usuária à pergunta do dia (journal_entries, kind = reflection_answer). */
export interface ReflectionAnswer {
  clientId: string;
  body: string;
}

const contentSchema = z.object({
  audio_path: z.string().min(1).nullable(),
  audio_duration_seconds: z.number().int().positive().nullable(),
  reflection_question: z.string().min(1),
  activity_title: z.string().min(1),
  activity_instructions: z.string().min(1),
  activity_minutes: z.number().int().positive(),
});

const trackSchema = z.object({
  title: z.string().min(1),
  planned_days: z.number().int().positive(),
});

const answerSchema = z.object({ client_id: id, body: z.string().min(1) });

export function parseDayContent(raw: unknown): DayContent {
  const row = parseContract(contentSchema, raw, 'day_contents');
  return {
    audioPath: row.audio_path,
    audioDurationSeconds: row.audio_duration_seconds,
    question: row.reflection_question,
    activityTitle: row.activity_title,
    activityInstructions: row.activity_instructions,
    activityMinutes: row.activity_minutes,
  };
}

export function parseTrackInfo(raw: unknown): TrackInfo {
  const row = parseContract(trackSchema, raw, 'tracks');
  return { title: row.title, plannedDays: row.planned_days };
}

/** `null` = ainda não respondeu (consulta com maybeSingle). */
export function parseReflectionAnswer(raw: unknown): ReflectionAnswer | null {
  if (raw === null) return null;
  const row = parseContract(answerSchema, raw, 'journal_entries');
  return { clientId: row.client_id, body: row.body };
}
