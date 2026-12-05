import { parseStepResult, type StepResult } from '../../domain/today';
import { toDomainError } from '../../lib/errors';
import { getSupabase } from '../../lib/supabase';

/**
 * Operações da tela Hoje. Leituras devolvem a resposta CRUA (já validada) para o cache;
 * escritas lançam sempre DomainError. Progresso, conclusão e liberação são decididos no banco.
 */

/** Validade do link assinado do áudio (o bucket é privado). */
export const AUDIO_URL_TTL_SECONDS = 60 * 60;

export async function fetchDayContentRaw(trackDayId: string): Promise<unknown> {
  const { data, error } = await getSupabase()
    .from('day_contents')
    .select(
      'audio_path, audio_duration_seconds, reflection_question, activity_title, activity_instructions, activity_minutes',
    )
    .eq('track_day_id', trackDayId)
    .single();
  if (error) throw toDomainError(error);
  return data;
}

export async function fetchTrackRaw(trackId: string): Promise<unknown> {
  const { data, error } = await getSupabase()
    .from('tracks')
    .select('title, planned_days')
    .eq('id', trackId)
    .single();
  if (error) throw toDomainError(error);
  return data;
}

export async function fetchAnswerRaw(trackDayId: string): Promise<unknown> {
  const { data, error } = await getSupabase()
    .from('journal_entries')
    .select('client_id, body')
    .eq('kind', 'reflection_answer')
    .eq('track_day_id', trackDayId)
    .maybeSingle();
  if (error) throw toDomainError(error);
  return data;
}

export async function signAudioUrl(audioPath: string): Promise<string> {
  const { data, error } = await getSupabase()
    .storage.from('audios')
    .createSignedUrl(audioPath, AUDIO_URL_TTL_SECONDS);
  if (error) throw toDomainError(error);
  return data.signedUrl;
}

export async function recordAudioProgress(
  trackDayId: string,
  positionSeconds: number,
): Promise<StepResult & { raw: unknown }> {
  const { data, error } = await getSupabase().rpc('record_audio_progress', {
    p_track_day_id: trackDayId,
    p_position_seconds: positionSeconds,
  });
  if (error) throw toDomainError(error);
  return { ...parseStepResult(data), raw: data };
}

export async function markActivityDone(trackDayId: string): Promise<StepResult & { raw: unknown }> {
  const { data, error } = await getSupabase().rpc('mark_activity_done', {
    p_track_day_id: trackDayId,
  });
  if (error) throw toDomainError(error);
  return { ...parseStepResult(data), raw: data };
}

/**
 * Grava a resposta do dia. `client_id` vem do aparelho: reenviar (rede instável) ou editar
 * atualiza a MESMA linha (upsert em user_id + client_id). O gatilho do banco marca a etapa.
 */
export async function saveAnswer(input: {
  userId: string;
  trackDayId: string;
  clientId: string;
  body: string;
}): Promise<void> {
  const { error } = await getSupabase().from('journal_entries').upsert(
    {
      user_id: input.userId,
      client_id: input.clientId,
      kind: 'reflection_answer',
      track_day_id: input.trackDayId,
      body: input.body,
    },
    { onConflict: 'user_id,client_id' },
  );
  if (error) throw toDomainError(error);
}
