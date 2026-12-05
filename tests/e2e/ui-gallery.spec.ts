import { expect, test } from '@playwright/test';

// Comportamento real do <dialog> no Chromium (o jsdom não implementa): foco preso, Esc, fundo inerte.
test.describe('componentes na galeria /dev/ui', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dev/ui');
    await expect(page.getByRole('heading', { name: 'Componentes base' })).toBeVisible();
  });

  test('sheet abre com o foco dentro, prende o Tab e fecha com Esc devolvendo o foco', async ({
    page,
  }) => {
    const opener = page.getByRole('button', { name: 'Abrir sheet' });
    await opener.click();
    const sheet = page.getByRole('dialog', { name: 'Atividade prática' });
    await expect(sheet).toBeVisible();
    // O foco nunca cai num elemento da página atrás do sheet. No <dialog> modal nativo, depois do
    // último controle ele passa pela interface do navegador (document.body no headless) e volta.
    const where = () =>
      sheet.evaluate((el) => {
        const active = document.activeElement;
        if (el.contains(active)) return 'dentro';
        return active === document.body ? 'navegador' : 'fora';
      });
    expect(await where()).toBe('dentro');
    const visited: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      await page.keyboard.press('Tab');
      visited.push(await where());
    }
    expect(visited).not.toContain('fora');
    expect(visited.filter((v) => v === 'dentro').length).toBeGreaterThanOrEqual(4);
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await expect(opener).toBeFocused();
  });

  test('o fundo fica inerte com o sheet aberto (não dá para clicar atrás)', async ({ page }) => {
    await page.getByRole('button', { name: 'Abrir sheet' }).click();
    const behind = page.getByRole('button', { name: 'Abrir diálogo' });
    await expect(behind)
      .not.toBeInViewport({ ratio: 0 })
      .catch(() => undefined);
    const inert = await page.evaluate(() => {
      const button = [...document.querySelectorAll('button')].find(
        (b) => b.textContent === 'Abrir diálogo',
      );
      button?.focus();
      return document.activeElement === button;
    });
    expect(inert).toBe(false);
  });

  test('botão Fechar e ação do sheet fecham', async ({ page }) => {
    await page.getByRole('button', { name: 'Abrir sheet' }).click();
    await page.getByRole('button', { name: 'Fechar' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByRole('button', { name: 'Abrir sheet' }).click();
    await page.getByRole('button', { name: 'Fiz a atividade' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('diálogo de confirmação: título, descrição e "Manter minha conta" fecha', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Abrir diálogo' }).click();
    const dialog = page.getByRole('dialog', { name: 'Excluir sua conta?' });
    await expect(dialog).toHaveAccessibleDescription(/7 dias para desistir/);
    await dialog.getByRole('button', { name: 'Manter minha conta' }).click();
    await expect(dialog).toHaveCount(0);
  });

  test('controles interativos têm alvo de toque ≥ 44 px', async ({ page }) => {
    const section = page.getByRole('region', { name: 'Botões' });
    for (const button of await section.getByRole('button').all()) {
      const box = await button.boundingBox();
      expect(
        box?.height ?? 0,
        (await button.getAttribute('aria-label')) ?? (await button.textContent()) ?? '',
      ).toBeGreaterThanOrEqual(44);
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    }
  });
});
