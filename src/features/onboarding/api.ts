import { parseAssessmentResult, type AssessmentResult } from '../../domain/assessment';
import { parseContract } from '../../domain/contract';
import { id } from '../../domain/schemas';
import { parseToday } from '../../domain/today';
import { toDomainError } from '../../lib/errors';
import { getSupabase } from '../../lib/supabase';

/**
 * Avaliação inicial e escolha da trilha (RN-08, RN-07). A recomendação e a liberação são
 * decididas no banco (finish_assessment, start_track); aqui só se envia e se valida.
 */

export async function fetchOnboardingProfileRaw(userId: string): Promise<unknown> {
  const { data, error } = await getSupabase()
    .from('profiles')
    .select('recommended_stage, current_track_id')
    .eq('id', userId)
    .single();
  if (error) throw toDomainError(error);
  return data;
}

export async function fetchQuestionsRaw(): Promise<unknown> {
  const { data, error } = await getSupabase()
    .from('assessment_questions')
    .select('id, prompt, position')
    .eq('is_active', true)
    .order('position');
  if (error) throw toDomainError(error);
  return data;
}

export async function fetchTracksRaw(): Promise<unknown> {
  const { data, error } = await getSupabase()
    .from('tracks')
    .select('id, stage, position, title, subtitle')
    .order('position');
  if (error) throw toDomainError(error);
  return data;
}

/** Abre a tentativa ou devolve a que já estava aberta (retomar de onde parou). */
export async function startAssessment(): Promise<string> {
  const { data, error } = await getSupabase().rpc('start_assessment');
  if (error) throw toDomainError(error);
  return parseContract(id, data, 'start_assessment');
}

export async function fetchAnswersRaw(attemptId: string): Promise<unknown> {
  const { data, error } = await getSupabase()
    .from('assessment_answers')
    .select('question_id, value')
    .eq('attempt_id', attemptId);
  if (error) throw toDomainError(error);
  return data;
}

/** Voltar e mudar a resposta atualiza a mesma linha (chave: tentativa + pergunta). */
export async function saveAssessmentAnswer(input: {
  attemptId: string;
  questionId: string;
  value: number;
}): Promise<void> {
  const { error } = await getSupabase()
    .from('assessment_answers')
    .upsert(
      { attempt_id: input.attemptId, question_id: input.questionId, value: input.value },
      { onConflict: 'attempt_id,question_id' },
    );
  if (error) throw toDomainError(error);
}

export async function finishAssessment(
  attemptId: string,
  confidence: number,
): Promise<AssessmentResult> {
  const { data, error } = await getSupabase().rpc('finish_assessment', {
    p_attempt_id: attemptId,
    p_confidence: confidence,
  });
  if (error) throw toDomainError(error);
  return parseAssessmentResult(data);
}

/** Inicia a trilha; a resposta é o novo get_today() (validado antes de ir para o cache). */
export async function startTrack(trackId: string): Promise<unknown> {
  const { data, error } = await getSupabase().rpc('start_track', { p_track_id: trackId });
  if (error) throw toDomainError(error);
  parseToday(data);
  return data;
}
