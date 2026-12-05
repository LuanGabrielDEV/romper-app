import { describe, expect, it } from 'vitest';
import { ContractError } from './contract';
import { parseDayContent, parseReflectionAnswer, parseTrackInfo } from './day';

const conteudo = {
  track_day_id: '0f6b3f7e-8c1d-4b8e-9a37-2f5d0b6c1a11',
  audio_path: 'seed/reconhecer-dia-01.mp3',
  audio_duration_seconds: 20,
  reflection_question: 'O que você percebeu em você hoje?',
  activity_title: 'Carta para você',
  activity_instructions: 'Escreva três linhas para a mulher que você está se tornando.',
  activity_minutes: 8,
  updated_at: '2026-12-01T10:00:00.123+00:00',
};

describe('parseDayContent', () => {
  it('converte a linha de day_contents para o formato da tela', () => {
    expect(parseDayContent(conteudo)).toEqual({
      audioPath: 'seed/reconhecer-dia-01.mp3',
      audioDurationSeconds: 20,
      question: 'O que você percebeu em você hoje?',
      activityTitle: 'Carta para você',
      activityInstructions: 'Escreva três linhas para a mulher que você está se tornando.',
      activityMinutes: 8,
    });
  });

  it('aceita dia ainda sem áudio', () => {
    const dia = parseDayContent({ ...conteudo, audio_path: null, audio_duration_seconds: null });
    expect(dia.audioPath).toBeNull();
  });

  it('recusa conteúdo fora do contrato (pergunta vazia)', () => {
    expect(() => parseDayContent({ ...conteudo, reflection_question: '' })).toThrow(ContractError);
  });
});

describe('parseTrackInfo', () => {
  it('lê título e total de dias', () => {
    expect(parseTrackInfo({ title: 'Reconhecer', planned_days: 21 })).toEqual({
      title: 'Reconhecer',
      plannedDays: 21,
    });
  });

  it('recusa total de dias inválido', () => {
    expect(() => parseTrackInfo({ title: 'Reconhecer', planned_days: 0 })).toThrow(ContractError);
  });
});

describe('parseReflectionAnswer', () => {
  it('null quando ainda não respondeu', () => {
    expect(parseReflectionAnswer(null)).toBeNull();
  });

  it('guarda o client_id para editar a mesma resposta', () => {
    expect(
      parseReflectionAnswer({
        client_id: '5b1c2f3e-4d5a-4b6c-8d7e-9f0a1b2c3d4e',
        body: 'Percebi que eu me cobro demais.',
      }),
    ).toEqual({
      clientId: '5b1c2f3e-4d5a-4b6c-8d7e-9f0a1b2c3d4e',
      body: 'Percebi que eu me cobro demais.',
    });
  });
});
