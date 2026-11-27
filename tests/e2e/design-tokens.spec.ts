import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

test.describe('tokens aplicados no app compilado', () => {
  test('fundo, tipografia e fontes da marca', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);

    // --surface-canvas (#f6f1ea, Revisão 1 do design)
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBe('rgb(246, 241, 234)');

    const h1Font = await page
      .getByRole('heading', { level: 1 })
      .evaluate((el) => getComputedStyle(el).fontFamily);
    expect(h1Font).toContain('Libre Caslon Text');

    const fontsOk = await page.evaluate(
      () =>
        document.fonts.check('16px "Figtree Variable"') &&
        document.fonts.check('32px "Libre Caslon Text"'),
    );
    expect(fontsOk).toBe(true);
  });

  test('CSS gerado só tem a paleta da marca e nenhuma auto-referência', () => {
    const assets = join(process.cwd(), 'dist', 'assets');
    const cssFiles = readdirSync(assets).filter((f) => f.endsWith('.css'));
    expect(cssFiles.length).toBeGreaterThan(0);
    const css = cssFiles.map((f) => readFileSync(join(assets, f), 'utf8')).join('\n');

    expect(css).not.toMatch(/\.bg-red-500|\.shadow-lg\b|\.font-sans\b/);
    // --x: var(--x) é valor inválido (armadilha do Tailwind v4 registrada no CLAUDE.md)
    expect(css).not.toMatch(/--([\w-]+):\s*var\(--\1\)/);
    expect(css).toContain('--surface-canvas');
  });
});
