import { describe, expect, it } from 'vitest';
import { returnPath } from './redirect';

describe('returnPath', () => {
  it('volta para a tela que pediu login', () => {
    expect(returnPath({ from: '/diario' })).toBe('/diario');
  });
  it.each([
    null,
    undefined,
    {},
    { from: 42 },
    { from: 'https://site-malicioso.com' },
    { from: '//site.com/x' },
  ])('sem destino interno válido, vai para o Hoje (%s)', (state) => {
    expect(returnPath(state)).toBe('/hoje');
  });
});
