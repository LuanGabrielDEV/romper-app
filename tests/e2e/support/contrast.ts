import type { Page } from '@playwright/test';

/**
 * Contraste WCAG 2.2 AA de todo texto visível dentro de `main` (inclui sheets e diálogos
 * abertos), medido com a cor computada contra o fundo real, inclusive os extremos dos gradientes.
 * Texto normal ≥ 4,5:1 · texto grande (≥ 24 px, ou ≥ 18,66 px em negrito) ≥ 3:1.
 * Devolve as falhas como "texto" razão.
 */
export async function contrastFailures(page: Page): Promise<string[]> {
  await page.evaluate(() => document.fonts.ready);
  // Mede o estado final: cor no meio de uma transição daria um falso resultado.
  // Animações infinitas (esqueleto, spinner) nunca terminam e ficam de fora.
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== 'running' ||
          animation.effect?.getTiming().iterations === Infinity,
      ),
  );
  return page.evaluate(() => {
    const parse = (c: string): number[] => (c.match(/[\d.]+/g) ?? []).map(Number);
    const luminance = (rgb: number[]): number => {
      const f = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(rgb[0] ?? 0) + 0.7152 * f(rgb[1] ?? 0) + 0.0722 * f(rgb[2] ?? 0);
    };
    const backgrounds = (el: Element): number[][] => {
      for (let node: Element | null = el; node; node = node.parentElement) {
        const cs = getComputedStyle(node);
        if (cs.backgroundImage.includes('gradient')) {
          return (cs.backgroundImage.match(/rgba?\([^)]+\)/g) ?? []).map((c) =>
            parse(c).slice(0, 3),
          );
        }
        const bg = parse(cs.backgroundColor);
        if (bg.length === 3 || bg[3] === 1) return [bg.slice(0, 3)];
      }
      return [[255, 255, 255]];
    };
    const out: string[] = [];
    for (const el of document.querySelectorAll('main *')) {
      const text = [...el.childNodes]
        .filter((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim())
        .map((n) => (n.textContent ?? '').trim())
        .join(' ');
      if (!text) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue; // sr-only e afins
      if ((el as HTMLButtonElement).disabled) continue; // WCAG isenta controles desabilitados
      const fg = parse(cs.color).slice(0, 3);
      let worst = Infinity;
      for (const bg of backgrounds(el)) {
        const a = luminance(fg);
        const b = luminance(bg);
        worst = Math.min(worst, (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
      }
      const size = parseFloat(cs.fontSize);
      const large = size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700);
      if (worst < (large ? 3 : 4.5)) out.push(`"${text.slice(0, 40)}" ${worst.toFixed(2)}`);
    }
    return out;
  });
}
