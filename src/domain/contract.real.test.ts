import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseEntitlement } from './entitlement';
import { parseStepResult, parseToday } from './today';

// Respostas REAIS do Postgres (migrations + seed), capturadas com psql. Garantem que os parsers
// aceitam o formato verdadeiro (ex.: timestamps com microssegundos), não só exemplos escritos à mão.
// Linhas: get_today (sem avaliação) · get_entitlement · start_track · record_audio_progress · get_entitlement
const lines = readFileSync(
  join(import.meta.dirname, '__fixtures__/rpc-respostas-reais.jsonl'),
  'utf8',
)
  .trim()
  .split('\n')
  .map((line): unknown => JSON.parse(line));

describe('contrato com o banco real', () => {
  it('get_today antes da avaliação', () => {
    expect(parseToday(lines[0])).toEqual({ status: 'needs_assessment' });
  });

  it('get_entitlement de uma conta nova: 7 dias grátis, nenhum usado', () => {
    expect(parseEntitlement(lines[1])).toMatchObject({
      hasPaidAccess: false,
      freeDaysTotal: 7,
      freeDaysLeft: 7,
    });
  });

  it('start_track devolve o dia 1 disponível, com data de microssegundos lida corretamente', () => {
    const today = parseToday(lines[2]);
    expect(today.status).toBe('available');
    if (today.status !== 'available') return;
    expect(today.day.dayNumber).toBe(1);
    expect(today.day.grantedFree).toBe(true);
    expect(Number.isNaN(today.day.availableFrom.getTime())).toBe(false);
    expect(today.day.availableFrom.getUTCFullYear()).toBeGreaterThanOrEqual(2026);
  });

  it('record_audio_progress (25 s de 20 s) conclui a etapa do áudio, sem concluir o dia', () => {
    const result = parseStepResult(lines[3]);
    expect(result.dayCompleted).toBe(false);
    expect(result.today.status === 'available' && result.today.day.steps).toEqual({
      audio: true,
      question: false,
      activity: false,
    });
  });

  it('get_entitlement depois de liberar o dia 1: um dia grátis usado', () => {
    expect(parseEntitlement(lines[4])).toMatchObject({ freeDaysGranted: 1, freeDaysLeft: 6 });
  });
});
