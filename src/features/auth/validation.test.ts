import { describe, expect, it } from 'vitest';
import { emailProblem, passwordProblem } from './validation';

describe('validação do formulário', () => {
  it.each(['mariana@exemplo.com', '  ana.b+romper@site.com.br '])('e-mail válido: %s', (email) => {
    expect(emailProblem(email)).toBeUndefined();
  });
  it.each(['', 'mariana', 'mariana@', '@site.com', 'ma riana@site.com', 'mariana@site'])(
    'e-mail inválido: "%s"',
    (email) => {
      expect(emailProblem(email)).toBe('Confira o e-mail digitado.');
    },
  );
  it('senha: mínimo de 8 caracteres', () => {
    expect(passwordProblem('1234567')).toBe('Use pelo menos 8 caracteres.');
    expect(passwordProblem('12345678')).toBeUndefined();
  });
});
