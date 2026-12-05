import { expect, test } from '@playwright/test';
import { signedIn } from './support/supabase';

interface ManifestIcon {
  src: string;
  sizes: string;
  purpose?: string;
}
interface Manifest {
  name: string;
  short_name: string;
  start_url: string;
  display: string;
  lang: string;
  background_color: string;
  theme_color: string;
  icons: ManifestIcon[];
}

test.describe('PWA', () => {
  test('manifest instalável com ícones 192, 512 e maskable', async ({ page, request }) => {
    await page.goto('/');
    const href = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(href).toBeTruthy();
    const manifest = (await (await request.get(href ?? '')).json()) as Manifest;

    expect(manifest.name).toBe('Romper por Dentro');
    expect(manifest.short_name).toBe('Romper');
    expect(manifest.start_url).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.lang).toBe('pt-BR');
    expect(manifest.background_color).toBe('#f6f1ea');
    expect(manifest.theme_color).toBe('#f6f1ea');
    expect(manifest.icons.some((i) => i.sizes === '192x192')).toBe(true);
    expect(manifest.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable')).toBe(
      true,
    );
    for (const icon of manifest.icons) {
      expect((await request.get(icon.src)).ok(), icon.src).toBe(true);
    }
    expect(await page.locator('link[rel="apple-touch-icon"]').count()).toBe(1);
  });

  test('registra o Service Worker e reabre o app sem internet', async ({ page, context }) => {
    await signedIn(page);
    await page.goto('/');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    // Segunda carga: a página passa a ser controlada pelo SW
    await page.reload();
    await expect
      .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
      .toBe(true);

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/, Ana$/);
    await context.setOffline(false);
  });
});
