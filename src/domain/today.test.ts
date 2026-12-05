import { describe, expect, it } from 'vitest';
import { parseStepResult, parseToday } from './today';

// Respostas no formato exato de public.get_today() (jsonb do Postgres via PostgREST)
const dayRow = {
  track_id: '7d3e4f1a-0000-4000-8000-000000000001',
  track_day_id: '7d3e4f1a-0000-4000-8000-0000000000d4',
  day_number: 4,
  title: 'Ciclos que se repetem',
  available_from: '2026-12-05T07:00:00+00:00',
  publish_at: null,
  granted_free: true,
  audio_completed: true,
  question_answered: false,
  activity_done: false,
  completed_today: 1,
  pace_hint: true,
};

describe('parseToday', () => {
  it('needs_assessment: só o status', () => {
    expect(parseToday({ status: 'needs_assessment' })).toEqual({ status: 'needs_assessment' });
  });

  it('available: dia completo, etapas independentes e aviso de ritmo', () => {
    const today = parseToday({ status: 'available', ...dayRow });
    expect(today).toEqual({
      status: 'available',
      trackId: dayRow.track_id,
      completedToday: 1,
      paceHint: true,
      day: {
        trackDayId: dayRow.track_day_id,
        dayNumber: 4,
        title: 'Ciclos que se repetem',
        availableFrom: new Date('2026-12-05T07:00:00Z'),
        publishAt: null,
        grantedFree: true,
        steps: { audio: true, question: false, activity: false },
      },
    });
  });

  it.each(['waiting_calendar', 'paywall'] as const)('%s traz o dia', (status) => {
    const today = parseToday({ status, ...dayRow });
    expect(today.status).toBe(status);
    expect('day' in today && today.day?.dayNumber).toBe(4);
  });

  it('waiting_content com o dia ainda não publicado (publish_at no futuro)', () => {
    const today = parseToday({
      status: 'waiting_content',
      ...dayRow,
      publish_at: '2026-12-12T07:00:00+00:00',
    });
    expect(today).toMatchObject({
      status: 'waiting_content',
      day: { publishAt: new Date('2026-12-12T07:00:00Z') },
    });
  });

  it('waiting_content sem dia cadastrado (formato curto, sem pace_hint)', () => {
    const today = parseToday({
      status: 'waiting_content',
      track_id: dayRow.track_id,
      completed_today: 0,
    });
    expect(today).toEqual({
      status: 'waiting_content',
      trackId: dayRow.track_id,
      completedToday: 0,
      day: null,
    });
  });

  it('journey_completed: formato curto', () => {
    expect(
      parseToday({ status: 'journey_completed', track_id: dayRow.track_id, completed_today: 2 }),
    ).toEqual({
      status: 'journey_completed',
      trackId: dayRow.track_id,
      completedToday: 2,
    });
  });

  it.each([
    ['status desconhecido', { status: 'bloqueado' }],
    ['nulo', null],
    ['available sem o dia', { status: 'available', track_id: dayRow.track_id, completed_today: 0 }],
    ['data inválida', { status: 'available', ...dayRow, available_from: 'ontem' }],
    ['contagem negativa', { status: 'available', ...dayRow, completed_today: -1 }],
  ])('recusa resposta inválida: %s', (_nome, raw) => {
    expect(() => parseToday(raw)).toThrow(/get_today/);
  });
});

describe('parseStepResult', () => {
  it('combina day_completed com o novo estado do Hoje (record_audio_progress / mark_activity_done)', () => {
    const result = parseStepResult({
      day_completed: true,
      status: 'available',
      ...dayRow,
      day_number: 5,
    });
    expect(result.dayCompleted).toBe(true);
    expect(result.today.status).toBe('available');
  });

  it('recusa sem day_completed', () => {
    expect(() => parseStepResult({ status: 'needs_assessment' })).toThrow();
  });
});
