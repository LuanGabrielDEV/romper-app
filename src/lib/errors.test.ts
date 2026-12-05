import { describe, expect, it } from 'vitest';
import { DomainError, toDomainError } from './errors';

// Formato de erro do PostgREST/supabase-js: { code, message, details, hint }
const pg = (message: string, code = 'P0001') => ({ message, code, details: null, hint: null });

describe('toDomainError', () => {
  it.each([
    ['not_authenticated', pg('not_authenticated', '28000'), /Entre de novo/],
    ['day_locked', pg('day_locked', '42501'), /ainda não está disponível/],
    ['day_not_unlocked', pg('day_not_unlocked', '42501'), /quando você chegar nele/],
    ['track_locked', pg('track_locked', '42501'), /concluir a anterior/],
    ['assessment_required', pg('assessment_required', '42501'), /avaliação inicial/],
    [
      'assessment_incomplete',
      pg('assessment_incomplete: 3 perguntas sem resposta', '22023'),
      /Faltam/,
    ],
    ['invite_invalid', pg('invite_invalid', '22023'), /código/],
    ['invite_already_used', pg('invite_already_used', '23505'), /já usou/],
    ['invalid_timezone', pg('invalid_timezone: Mars/Base', '22023'), /fuso/],
    ['immutable_journal_fields', pg('immutable_journal_fields', '42501'), /não pode ser alterada/],
    ['invalid_confidence', pg('invalid_confidence', '22023'), /0 a 10/],
    ['not_found', pg('track_not_found', 'P0002'), /Não encontramos/],
    ['not_found', pg('attempt_not_found', 'P0002'), /Não encontramos/],
    ['not_allowed', pg('permission denied for table journal_entries', '42501'), /não tem acesso/],
    [
      'not_allowed',
      pg('new row violates row-level security policy for table "journal_entries"', '42501'),
      /não tem acesso/,
    ],
    ['network', { message: 'TypeError: Failed to fetch', code: '' }, /sem internet/],
    ['network', new TypeError('Load failed'), /sem internet/],
    ['network', new TypeError('NetworkError when attempting to fetch resource.'), /sem internet/],
  ])('%s', (code, raw, message) => {
    const error = toDomainError(raw);
    expect(error).toBeInstanceOf(DomainError);
    expect(error.code).toBe(code);
    expect(error.message).toMatch(message);
    expect(error.cause).toBe(raw);
  });

  it('erros de serviço e desconhecidos viram a mensagem genérica acolhedora (nunca o texto cru)', () => {
    for (const raw of [
      pg('deletion_not_due', '42501'),
      pg('unknown_subscription: sub_1'),
      new Error('boom'),
      'x',
      null,
      undefined,
      42,
    ]) {
      const error = toDomainError(raw);
      expect(error.code).toBe('unknown');
      expect(error.message).toBe('Algo saiu do lugar por aqui. Tente de novo em instantes.');
      expect(error.message).not.toMatch(/deletion|subscription|boom/);
    }
  });

  it('só erro de rede e desconhecido valem tentar de novo', () => {
    expect(toDomainError(new TypeError('Failed to fetch')).retryable).toBe(true);
    expect(toDomainError(null).retryable).toBe(true);
    expect(toDomainError(pg('track_locked', '42501')).retryable).toBe(false);
  });

  it('nenhuma mensagem usa linguagem de culpa (DS §2.8)', () => {
    const codes = [
      'not_authenticated',
      'day_locked',
      'day_not_unlocked',
      'track_locked',
      'assessment_required',
      'assessment_incomplete',
      'invite_invalid',
      'invite_already_used',
      'invalid_timezone',
      'immutable_journal_fields',
      'invalid_confidence',
      'invalid_position',
      'track_not_found',
    ];
    for (const code of codes) {
      expect(toDomainError(pg(code)).message).not.toMatch(
        /atrasad|perdeu|bloquead|erro|falh|inválid/i,
      );
    }
  });

  it('DomainError passa direto, sem ser embrulhado de novo', () => {
    const original = toDomainError(pg('track_locked', '42501'));
    expect(toDomainError(original)).toBe(original);
  });
});

describe('erros de autenticação (Supabase Auth: error.code)', () => {
  const auth = (code: string, message = 'x') => ({
    name: 'AuthApiError',
    code,
    message,
    status: 400,
  });
  it.each([
    [
      'invalid_credentials',
      auth('invalid_credentials', 'Invalid login credentials'),
      'E-mail ou senha não conferem.',
    ],
    [
      'email_not_confirmed',
      auth('email_not_confirmed'),
      'Confirme seu e-mail pelo link que enviamos para entrar.',
    ],
    [
      'email_taken',
      auth('user_already_exists'),
      'Já existe uma conta com esse e-mail. Que tal entrar?',
    ],
    ['email_taken', auth('email_exists'), 'Já existe uma conta com esse e-mail. Que tal entrar?'],
    ['weak_password', auth('weak_password'), /senha mais forte/],
    ['rate_limited', auth('over_request_rate_limit'), /Espere um minuto/],
    ['rate_limited', auth('over_email_send_rate_limit'), /Espere um minuto/],
    ['not_authenticated', auth('session_not_found'), /Entre de novo/],
  ])('%s', (code, raw, message) => {
    const error = toDomainError(raw);
    expect(error.code).toBe(code);
    if (typeof message === 'string') expect(error.message).toBe(message);
    else expect(error.message).toMatch(message);
  });

  it('código de auth desconhecido não vaza a mensagem em inglês', () => {
    expect(toDomainError(auth('saml_provider_disabled', 'SAML disabled')).code).toBe('unknown');
  });
});
