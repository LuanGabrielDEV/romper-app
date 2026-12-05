import axe from 'axe-core';

/**
 * Violações de acessibilidade (axe-core) num trecho renderizado.
 * Contraste fica de fora no jsdom (sem layout nem cor computada real): é verificado no
 * navegador por tests/e2e/contrast.spec.ts.
 */
export async function axeViolations(container: Element): Promise<string[]> {
  const results = await axe.run(container, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return results.violations.map((v) => `${v.id} (${String(v.nodes.length)}): ${v.help}`);
}
