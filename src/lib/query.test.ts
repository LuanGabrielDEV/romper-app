import { describe, expect, it } from 'vitest';
import { DomainError } from './errors';
import { queryKeys, shouldRetry } from './query';

describe('política de novas tentativas', () => {
  it('tenta de novo erro de rede, no máximo 2 vezes', () => {
    const network = new TypeError('Failed to fetch');
    expect(shouldRetry(0, network)).toBe(true);
    expect(shouldRetry(1, network)).toBe(true);
    expect(shouldRetry(2, network)).toBe(false);
  });

  it('não insiste em erro de regra (ex.: dia bloqueado, sem sessão)', () => {
    expect(shouldRetry(0, new DomainError('day_locked'))).toBe(false);
    expect(shouldRetry(0, new DomainError('not_authenticated'))).toBe(false);
  });
});

describe('chaves de cache', () => {
  it('são separadas por usuária', () => {
    expect(queryKeys.today('a')).not.toEqual(queryKeys.today('b'));
    expect(queryKeys.today('a')[0]).toBe('today');
  });
});
