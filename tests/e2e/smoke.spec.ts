import { expect, test } from '@playwright/test';

test('a página abre em pt-BR, com título e viewport acessível', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Romper por Dentro');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Romper por Dentro');
  // WCAG 1.4.4: zoom do usuário nunca bloqueado
  const viewport = await page.locator('meta[name="viewport"]').getAttribute('content');
  expect(viewport).not.toMatch(/maximum-scale|user-scalable\s*=\s*no/);
});
