import { describe, expect, it } from 'vitest';
import { isNavVisible } from './navigation';

describe('isNavVisible (DS §4.6)', () => {
  it.each(['/hoje', '/trilhas', '/diario', '/evolucao', '/trilhas/reconhecer'])(
    'mostra em %s',
    (path) => {
      expect(isNavVisible(path)).toBe(true);
    },
  );

  it.each([
    '/entrar',
    '/cadastro',
    '/recuperar-senha',
    '/nova-senha',
    '/consentimento',
    '/termos',
    '/privacidade',
    '/admin',
    '/admin/conteudo',
    '/onboarding',
    '/onboarding/avaliacao',
    '/dev/ui',
  ])('esconde em %s', (path) => {
    expect(isNavVisible(path)).toBe(false);
  });

  it('não confunde prefixos parecidos (/administracao não é /admin)', () => {
    expect(isNavVisible('/administracao')).toBe(true);
  });
});
