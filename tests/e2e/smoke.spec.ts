import { expect, test } from '@playwright/test';
import { signedIn } from './support/supabase';

test('a página abre em pt-BR, com título e viewport acessível', async ({ page }) => {
  await signedIn(page);
  await page.goto('/');
  await expect(page).toHaveURL(/\/hoje$/);
  await expect(page).toHaveTitle('Hoje · Romper por Dentro');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    /^(Bom dia|Boa tarde|Boa noite), Ana$/,
  );
  // WCAG 1.4.4: zoom do usuário nunca bloqueado
  const viewport = await page.locator('meta[name="viewport"]').getAttribute('content');
  expect(viewport).not.toMatch(/maximum-scale|user-scalable\s*=\s*no/);
});
