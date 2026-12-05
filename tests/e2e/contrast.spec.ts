import { expect, test } from '@playwright/test';
import { contrastFailures } from './support/contrast';

/** Contraste AA de TODO texto visível da galeria (telas de referência + componentes). */
test('todo texto da galeria passa no contraste AA', async ({ page }) => {
  await page.goto('/dev/ui');
  expect(await contrastFailures(page)).toEqual([]);
});
