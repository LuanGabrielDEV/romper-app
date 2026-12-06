import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { DAYS, signedIn } from './support/supabase';

/**
 * Os headers de produção vivem no vercel.json (S1-14). O `vite preview` não os aplica, então este
 * teste os injeta em cada resposta do app e percorre os fluxos principais procurando violações da
 * CSP: um script, estilo, fonte ou áudio bloqueado aparece aqui antes de chegar ao Vercel.
 */
interface VercelConfig {
  headers: { source: string; headers: { key: string; value: string }[] }[];
}

const config = JSON.parse(
  readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'),
) as VercelConfig;
const DEV_SUPABASE = 'sxktmakrfooipiccdadi.supabase.co';

function globalHeaders(): Record<string, string> {
  const all = config.headers.find((rule) => rule.source === '/(.*)');
  if (!all) throw new Error('vercel.json sem a regra global de headers');
  return Object.fromEntries(all.headers.map(({ key, value }) => [key.toLowerCase(), value]));
}

/** CSP do vercel.json apontando para o Supabase simulado (o build de teste usa e2e.supabase.test). */
function testCsp(): string {
  const csp = globalHeaders()['content-security-policy'];
  if (!csp) throw new Error('vercel.json sem Content-Security-Policy');
  return (
    csp
      .replaceAll(DEV_SUPABASE, 'e2e.supabase.test')
      // O preview local é http: sem isso o navegador tentaria https://localhost
      .replace(/;\s*upgrade-insecure-requests/, '')
  );
}

async function withProductionHeaders(page: Page) {
  // HSTS fica de fora: não faz sentido em http://localhost
  const { 'strict-transport-security': _hsts, ...rest } = globalHeaders();
  const headers: Record<string, string> = { ...rest, 'content-security-policy': testCsp() };
  await page.route(/^http:\/\/localhost:4173\//, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), ...headers } });
  });
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.defineProperty(window, '__cspViolations', { value: seen });
    document.addEventListener('securitypolicyviolation', (event) => {
      seen.push(`${event.violatedDirective} → ${event.blockedURI}`);
    });
  });
}

function violations(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as { __cspViolations: string[] }).__cspViolations);
}

test.describe('headers de segurança do vercel.json (S1-14)', () => {
  test('a CSP de produção não bloqueia o app (Hoje, áudio, pergunta, avaliação)', async ({
    page,
  }) => {
    await withProductionHeaders(page);
    await signedIn(page);
    await page.goto('/hoje');
    await expect(page.getByRole('heading', { level: 2, name: DAYS[0].title })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => [...document.fonts].some((font) => font.status === 'loaded')),
    ).toBe(true);

    // Áudio do Storage (media-src) tocando de verdade
    const audio = page.getByLabel(`Ouvir: ${DAYS[0].title}`);
    await expect(audio).toHaveAttribute('src', /e2e\.supabase\.test/);
    await audio.evaluate(async (element) => {
      const player = element as HTMLAudioElement;
      player.muted = true;
      await player.play();
      player.pause();
    });

    await page.getByRole('button', { name: 'Responder' }).click();
    await expect(page.getByRole('dialog', { name: 'Pergunta do dia' })).toBeVisible();
    expect(await violations(page)).toEqual([]);

    // Controle positivo: a CSP está mesmo ativa (imagem de outro host é bloqueada)
    await page.evaluate(() => {
      const img = document.createElement('img');
      img.src = 'https://exemplo.invalid/rastreio.png';
      document.body.append(img);
    });
    await expect
      .poll(() => violations(page))
      .toEqual(['img-src → https://exemplo.invalid/rastreio.png']);
  });

  test('a CSP de produção não bloqueia a avaliação nem o cadastro', async ({ page }) => {
    await withProductionHeaders(page);
    await signedIn(page, { onboarding: { currentTrackId: null, recommendedStage: null } });
    await page.goto('/onboarding');
    await page.getByRole('button', { name: 'Começar minha avaliação' }).click();
    await expect(page.getByText('1 de 12')).toBeVisible();
    expect(await violations(page)).toEqual([]);

    await page.goto('/configuracoes');
    await page.getByRole('button', { name: 'Sair da conta' }).click();
    await expect(page).toHaveURL(/\/entrar$/);
    await page.getByRole('link', { name: 'Criar minha conta' }).click();
    await expect(page.getByRole('button', { name: 'Criar minha conta' })).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });

  test('a CSP do teste é a de produção (só troca o host do Supabase)', () => {
    const csp = testCsp();
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("connect-src 'self' https://e2e.supabase.test");
    expect(csp).not.toContain(DEV_SUPABASE);
  });

  test('cache: service worker e manifest sempre revalidam; assets com hash são imutáveis', () => {
    const rule = (source: string) =>
      config.headers
        .find((r) => r.source === source)
        ?.headers.find((h) => h.key === 'Cache-Control')?.value;
    expect(rule('/service-worker.js')).toBe('no-cache');
    expect(rule('/manifest.webmanifest')).toBe('no-cache');
    expect(rule('/assets/(.*)')).toBe('public, max-age=31536000, immutable');
    expect(Object.keys(globalHeaders())).toEqual(
      expect.arrayContaining([
        'content-security-policy',
        'x-content-type-options',
        'referrer-policy',
        'permissions-policy',
      ]),
    );
  });
});
