import { expect, test } from '@playwright/test';
import { signedIn } from './support/supabase';

const NAV = { name: 'Navegação principal' } as const;

test.describe('navegação (S1-09, DS §4.6)', () => {
  test.beforeEach(async ({ page }) => {
    await signedIn(page);
  });

  test('a barra leva a cada área e marca a atual', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/hoje$/);
    const nav = page.getByRole('navigation', NAV);
    for (const [label, path] of [
      ['Trilhas', '/trilhas'],
      ['Diário', '/diario'],
      ['Evolução', '/evolucao'],
      ['Hoje', '/hoje'],
    ] as const) {
      await nav.getByRole('link', { name: label }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      // A tela Hoje abre com a saudação; as demais, com o nome da área
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        label === 'Hoje' ? /, Ana$/ : label,
      );
      await expect(nav.getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page');
    }
  });

  test('funciona só pelo teclado', async ({ page }) => {
    await page.goto('/hoje');
    const trilhas = page.getByRole('navigation', NAV).getByRole('link', { name: 'Trilhas' });
    await trilhas.focus();
    await expect(trilhas).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/trilhas$/);
  });

  test('cada destino tem área de toque de pelo menos 44 × 44 px (WCAG 2.5.8)', async ({ page }) => {
    await page.goto('/hoje');
    const links = page.getByRole('navigation', NAV).getByRole('link');
    await expect(links).toHaveCount(4);
    for (const link of await links.all()) {
      const box = await link.boundingBox();
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
  });

  test('a barra fica fixa no rodapé e não cobre o conteúdo', async ({ page }) => {
    await page.goto('/hoje');
    const navBox = await page.getByRole('navigation', NAV).boundingBox();
    const viewport = page.viewportSize();
    expect(navBox && viewport && Math.round(navBox.y + navBox.height)).toBe(viewport?.height);
    const text = await page.getByRole('main').locator('p').last().boundingBox();
    expect((text?.y ?? 0) + (text?.height ?? 0)).toBeLessThanOrEqual(navBox?.y ?? 0);
  });

  test('a barra some nos documentos e no /admin (carregado sob demanda)', async ({ page }) => {
    await page.goto('/termos');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Termos de uso');
    await expect(page.getByRole('navigation', NAV)).toHaveCount(0);
    await page.goto('/admin');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Painel administrativo');
    await expect(page.getByRole('navigation', NAV)).toHaveCount(0);
  });

  test('quem já entrou e abre /entrar vai direto para o Hoje', async ({ page }) => {
    await page.goto('/entrar');
    await expect(page).toHaveURL(/\/hoje$/);
  });

  test('link direto e recarregar funcionam (navegação de app de página única)', async ({
    page,
  }) => {
    await page.goto('/diario');
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Diário');
    await expect(page).toHaveTitle('Diário · Romper por Dentro');
  });

  test('página inexistente oferece caminho de volta', async ({ page }) => {
    await page.goto('/caminho-que-nao-existe');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Essa página não existe');
    await page.getByRole('link', { name: 'Voltar para o Hoje' }).click();
    await expect(page).toHaveURL(/\/hoje$/);
  });

  test('print de referência 390×844', async ({ page }, testInfo) => {
    await page.goto('/hoje');
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: testInfo.outputPath('hoje-390x844.png') });
  });
});
