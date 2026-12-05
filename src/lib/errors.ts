/**
 * Erros de domínio (CLAUDE.md, regra 7): todo erro vindo do banco, da rede ou do código passa por
 * toDomainError() e vira uma mensagem pt-BR acolhedora (DS §2.8). O texto cru nunca chega à tela.
 */
export type DomainErrorCode =
  | 'not_authenticated'
  | 'day_locked'
  | 'day_not_unlocked'
  | 'track_locked'
  | 'assessment_required'
  | 'assessment_incomplete'
  | 'invite_invalid'
  | 'invite_already_used'
  | 'invalid_timezone'
  | 'immutable_journal_fields'
  | 'invalid_confidence'
  | 'invalid_position'
  | 'not_found'
  | 'not_allowed'
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'email_taken'
  | 'weak_password'
  | 'rate_limited'
  | 'network'
  | 'unknown';

const MESSAGES: Record<DomainErrorCode, string> = {
  not_authenticated: 'Sua sessão terminou. Entre de novo para continuar.',
  day_locked: 'Este passo ainda não está disponível para você.',
  day_not_unlocked: 'Este passo abre quando você chegar nele.',
  track_locked: 'Esta trilha abre quando você concluir a anterior.',
  assessment_required: 'Antes de começar, vamos conhecer o seu momento com a avaliação inicial.',
  assessment_incomplete: 'Faltam algumas perguntas. Responda todas para ver a sua trilha.',
  invite_invalid: 'Esse código não está ativo. Confira as letras e tente de novo.',
  invite_already_used: 'Você já usou um código de convite nesta conta.',
  invalid_timezone: 'Não reconhecemos esse fuso horário. Escolha outro da lista.',
  immutable_journal_fields: 'Essa parte da anotação não pode ser alterada.',
  invalid_confidence: 'Escolha um número de 0 a 10.',
  invalid_position: 'Não conseguimos registrar esse ponto do áudio. Tente tocar de novo.',
  not_found: 'Não encontramos o que você procurava. Volte e tente de novo.',
  not_allowed: 'Você não tem acesso a essa parte do app.',
  invalid_credentials: 'E-mail ou senha não conferem.',
  email_not_confirmed: 'Confirme seu e-mail pelo link que enviamos para entrar.',
  email_taken: 'Já existe uma conta com esse e-mail. Que tal entrar?',
  weak_password:
    'Escolha uma senha mais forte: pelo menos 8 caracteres, misturando letras e números.',
  rate_limited: 'Muitas tentativas seguidas. Espere um minuto e tente de novo.',
  network: 'Parece que você está sem internet. Tente de novo em instantes.',
  unknown: 'Algo saiu do lugar por aqui. Tente de novo em instantes.',
};

const RETRYABLE: ReadonlySet<DomainErrorCode> = new Set(['network', 'unknown']);

export class DomainError extends Error {
  override readonly name = 'DomainError';
  readonly code: DomainErrorCode;
  readonly retryable: boolean;

  constructor(code: DomainErrorCode, cause?: unknown) {
    super(MESSAGES[code], { cause });
    this.code = code;
    this.retryable = RETRYABLE.has(code);
  }
}

// Códigos levantados pelas RPCs (raise exception '<código>[: detalhe]') que chegam à usuária.
// Os de serviço (webhook, exclusão de conta) nunca chegam ao app e caem em 'unknown'.
const RPC_CODES: Readonly<Record<string, DomainErrorCode>> = {
  not_authenticated: 'not_authenticated',
  day_locked: 'day_locked',
  day_not_unlocked: 'day_not_unlocked',
  track_locked: 'track_locked',
  assessment_required: 'assessment_required',
  assessment_incomplete: 'assessment_incomplete',
  invite_invalid: 'invite_invalid',
  invite_already_used: 'invite_already_used',
  invalid_timezone: 'invalid_timezone',
  immutable_journal_fields: 'immutable_journal_fields',
  invalid_confidence: 'invalid_confidence',
  invalid_position: 'invalid_position',
  track_not_found: 'not_found',
  attempt_not_found: 'not_found',
};

// Códigos do Supabase Auth (AuthApiError.code)
const AUTH_CODES: Readonly<Record<string, DomainErrorCode>> = {
  invalid_credentials: 'invalid_credentials',
  email_not_confirmed: 'email_not_confirmed',
  user_already_exists: 'email_taken',
  email_exists: 'email_taken',
  weak_password: 'weak_password',
  over_request_rate_limit: 'rate_limited',
  over_email_send_rate_limit: 'rate_limited',
  session_not_found: 'not_authenticated',
  refresh_token_not_found: 'not_authenticated',
};

function authCodeOf(raw: unknown): DomainErrorCode | undefined {
  if (typeof raw === 'object' && raw !== null && 'code' in raw && typeof raw.code === 'string') {
    return AUTH_CODES[raw.code];
  }
  return undefined;
}

const NETWORK = /failed to fetch|load failed|networkerror|network request failed|fetch failed/i;
const NOT_ALLOWED = /permission denied|row-level security/i;

function messageOf(raw: unknown): string | null {
  if (raw instanceof Error) return raw.message;
  if (
    typeof raw === 'object' &&
    raw !== null &&
    'message' in raw &&
    typeof raw.message === 'string'
  ) {
    return raw.message;
  }
  return null;
}

export function toDomainError(raw: unknown): DomainError {
  if (raw instanceof DomainError) return raw;
  const authCode = authCodeOf(raw);
  if (authCode) return new DomainError(authCode, raw);
  const message = messageOf(raw);
  if (message === null) return new DomainError('unknown', raw);

  const rpcCode = RPC_CODES[message.split(':', 1)[0]?.trim() ?? ''];
  if (rpcCode) return new DomainError(rpcCode, raw);
  if (NETWORK.test(message)) return new DomainError('network', raw);
  if (NOT_ALLOWED.test(message)) return new DomainError('not_allowed', raw);
  return new DomainError('unknown', raw);
}
