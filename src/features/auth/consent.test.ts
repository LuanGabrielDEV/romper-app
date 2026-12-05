import { describe, expect, it } from 'vitest';
import { pendingConsents } from './consent';

const current = { terms: 'v2', privacy: 'v2' };
const at = (iso: string) => iso;

describe('pendingConsents (RN-12: consentimento versionado)', () => {
  it('sem nenhum registro: pede termos e privacidade', () => {
    expect(pendingConsents(current, [])).toEqual(['terms', 'privacy']);
  });

  it('ambos aceitos na versão vigente: nada pendente', () => {
    expect(
      pendingConsents(current, [
        { kind: 'terms', version: 'v2', granted: true, createdAt: at('2026-12-01T10:00:00Z') },
        { kind: 'privacy', version: 'v2', granted: true, createdAt: at('2026-12-01T10:00:00Z') },
      ]),
    ).toEqual([]);
  });

  it('versão antiga aceita: pede de novo só o que mudou', () => {
    expect(
      pendingConsents(current, [
        { kind: 'terms', version: 'v1', granted: true, createdAt: at('2026-11-01T10:00:00Z') },
        { kind: 'privacy', version: 'v2', granted: true, createdAt: at('2026-12-01T10:00:00Z') },
      ]),
    ).toEqual(['terms']);
  });

  it('vale o registro MAIS RECENTE de cada tipo (revogação depois do aceite conta)', () => {
    expect(
      pendingConsents(current, [
        { kind: 'privacy', version: 'v2', granted: true, createdAt: at('2026-12-01T10:00:00Z') },
        { kind: 'privacy', version: 'v2', granted: false, createdAt: at('2026-12-02T10:00:00Z') },
        { kind: 'terms', version: 'v2', granted: true, createdAt: at('2026-12-01T10:00:00Z') },
      ]),
    ).toEqual(['privacy']);
  });

  it('ignora consentimentos de outros tipos (push, e-mail)', () => {
    expect(
      pendingConsents(current, [
        {
          kind: 'push_notifications',
          version: 'v2',
          granted: true,
          createdAt: at('2026-12-01T10:00:00Z'),
        },
      ]),
    ).toEqual(['terms', 'privacy']);
  });

  it('a ordem de chegada dos registros não importa', () => {
    const records = [
      { kind: 'terms', version: 'v2', granted: true, createdAt: at('2026-12-03T10:00:00Z') },
      { kind: 'terms', version: 'v1', granted: true, createdAt: at('2026-11-01T10:00:00Z') },
      { kind: 'privacy', version: 'v2', granted: true, createdAt: at('2026-12-03T10:00:00Z') },
    ] as const;
    expect(pendingConsents(current, [...records])).toEqual([]);
    expect(pendingConsents(current, [...records].reverse())).toEqual([]);
  });
});
