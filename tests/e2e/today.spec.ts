import { expect, test, type Page } from '@playwright/test';
import { contrastFailures } from './support/contrast';
import { DAYS, signedIn } from './support/supabase';

const [DIA_1, DIA_2] = DAYS;
const CACHE_KEY = 'romper-cache:v1:00000000-0000-4000-8000-00000000a0a0';

/** Cache guardado pelo idb-keyval (banco padrão do persister da S1-12): chave → valor. */
function persisted(page: Page): Promise<Record<string, string>> {
  return page.evaluate(
    () =>
      new Promise<Record<string, string>>((resolve, reject) => {
        const open = indexedDB.open('keyval-store');
        open.onerror = () => {
          reject(new Error(String(open.error)));
        };
        open.onsuccess = () => {
          const db = open.result;
          if (!db.objectStoreNames.contains('keyval')) {
            db.close();
            resolve({});
            return;
          }
          const store = db.transaction('keyval', 'readonly').objectStore('keyval');
          const keys = store.getAllKeys();
          const values = store.getAll();
          values.onsuccess = () => {
            db.close();
            resolve(
              Object.fromEntries(
                keys.result.map((key, index) => [
                  typeof key === 'string' ? key : JSON.stringify(key),
                  String(values.result[index]),
                ]),
              ),
            );
          };
          values.onerror = () => {
            reject(new Error(String(values.error)));
          };
        };
      }),
  );
}

/** Chaves de cache das usuárias guardadas no aparelho. */
async function cacheKeys(page: Page): Promise<string[]> {
  return Object.keys(await persisted(page)).filter((key) => key.startsWith('romper-cache:'));
}

/** Ouve o áudio até o fim (pula para perto do fim e deixa terminar, como quem escuta). */
async function listenToEnd(page: Page) {
  const audio = page.getByLabel(`Ouvir: ${DIA_1.title}`);
  await expect(audio).toHaveAttribute('src', /audios\/seed\/reconhecer-dia-01\.mp3/);
  await audio.evaluate(async (element) => {
    const player = element as HTMLAudioElement;
    player.muted = true;
    if (Number.isNaN(player.duration)) {
      await new Promise((resolve) => {
        player.addEventListener('loadedmetadata', resolve, { once: true });
      });
    }
    const ended = new Promise((resolve) => {
      player.addEventListener('ended', resolve, { once: true });
    });
    player.currentTime = player.duration - 0.5;
    await player.play();
    await ended;
  });
}

test.describe('tela Hoje (S1-13)', () => {
  test('conclui o dia 1 pela interface e aparece o dia 2 com o aviso de ritmo', async ({
    page,
  }) => {
    const state = await signedIn(page);
    await page.goto('/hoje');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/, Ana$/);
    await expect(page.getByRole('heading', { level: 2, name: DIA_1.title })).toBeVisible();
    await expect(page.getByText('Dia 1 de 21')).toBeVisible();
    await expect(page.getByLabel('Sobre o seu ritmo')).toHaveCount(0);

    // 1) Pergunta: responder NÃO marca a atividade (D-08)
    await page.getByRole('button', { name: 'Responder' }).click();
    const pergunta = page.getByRole('dialog', { name: 'Pergunta do dia' });
    await pergunta.getByLabel(/Sua resposta/).fill('Percebi que eu me cobro demais.');
    await pergunta.getByRole('button', { name: 'Salvar minha resposta' }).click();
    await expect(pergunta).toBeHidden();
    await expect(page.getByText('Pergunta do dia · respondida')).toBeVisible();
    await expect(page.getByText('Percebi que eu me cobro demais.')).toBeVisible();
    await expect(page.getByRole('button', { name: /Atividade prática/ })).toContainText('8 min');
    expect(state.activityCalls).toBe(0);
    expect(state.answers[0]).toMatchObject({
      kind: 'reflection_answer',
      track_day_id: DIA_1.id,
      body: 'Percebi que eu me cobro demais.',
    });
    expect(String(state.answers[0]?.client_id)).toMatch(/^[0-9a-f-]{36}$/);

    // 2) Áudio: o banco decide que foi ouvido (≥ 80%) pelas posições enviadas
    await listenToEnd(page);
    await expect(page.getByText('Áudio do dia · ouvido')).toBeVisible();
    expect(Math.max(...state.audioReports)).toBeGreaterThanOrEqual(16);

    // 3) Atividade: última etapa conclui o dia
    await page.getByRole('button', { name: /Atividade prática/ }).click();
    const atividade = page.getByRole('dialog', { name: DIA_1.activityTitle });
    await expect(atividade.getByText(DIA_1.instructions)).toBeVisible();
    await atividade.getByRole('button', { name: 'Fiz a atividade' }).click();

    const celebracao = page.getByRole('dialog', { name: 'Mais um passo seu.' });
    await expect(celebracao.getByText('Dia 1 concluído')).toBeVisible();
    await celebracao.getByRole('button', { name: 'Voltar para o início' }).click();
    await expect(celebracao).toBeHidden();

    await expect(page.getByRole('heading', { level: 2, name: DIA_2.title })).toBeVisible();
    await expect(page.getByText('Dia 2 de 21')).toBeVisible();
    await expect(page.getByLabel('Sobre o seu ritmo')).toBeVisible();
    await expect(page.getByText('Seguir mesmo assim, se quiser.')).toBeVisible();
    await expect(page.getByRole('button', { name: /Atividade prática/ })).toContainText('10 min');
  });

  test('sem internet, reabre com os últimos dados guardados (S1-12)', async ({ page, context }) => {
    const state = await signedIn(page);
    await page.goto('/hoje');
    await expect(page.getByRole('heading', { level: 2, name: DIA_1.title })).toBeVisible();
    // O Service Worker serve o app; o cache das consultas fica no IndexedDB
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    // O persister grava com intervalo de 1 s: espera o dia E o conteúdo estarem no aparelho
    await expect
      .poll(async () => (await persisted(page))[CACHE_KEY] ?? '')
      .toContain(DIA_1.question);

    state.offline = true;
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { level: 2, name: DIA_1.title })).toBeVisible();
    await expect(page.getByText('Dia 1 de 21')).toBeVisible();
    await expect(page.getByRole('heading', { name: DIA_1.question })).toBeVisible();
    await context.setOffline(false);
  });

  test('sair da conta apaga o cache do aparelho (S1-12)', async ({ page }) => {
    await signedIn(page);
    await page.goto('/hoje');
    await expect(page.getByRole('heading', { level: 2, name: DIA_1.title })).toBeVisible();
    await expect.poll(() => cacheKeys(page)).toEqual([CACHE_KEY]);

    await page.goto('/configuracoes');
    await page.getByRole('button', { name: 'Sair da conta' }).click();
    await expect(page).toHaveURL(/\/entrar$/);
    await expect.poll(() => cacheKeys(page)).toEqual([]);
  });
});

test.describe('tela Hoje · prints 390×844 e contraste AA', () => {
  test('dia disponível, pergunta e celebração', async ({ page }, testInfo) => {
    await signedIn(page, { journey: { steps: { audio: true, question: false, activity: false } } });
    await page.goto('/hoje');
    await expect(page.getByText('Áudio do dia · ouvido')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: testInfo.outputPath('hoje-dia-disponivel.png'),
      fullPage: true,
      animations: 'disabled',
    });
    expect(await contrastFailures(page)).toEqual([]);

    await page.getByRole('button', { name: 'Responder' }).click();
    const pergunta = page.getByRole('dialog', { name: 'Pergunta do dia' });
    await pergunta.getByLabel(/Sua resposta/).fill('Percebi que eu me cobro demais.');
    await page.screenshot({
      path: testInfo.outputPath('hoje-pergunta.png'),
      animations: 'disabled',
    });
    expect(await contrastFailures(page)).toEqual([]);
    await pergunta.getByRole('button', { name: 'Salvar minha resposta' }).click();
    await expect(pergunta).toBeHidden();

    await page.getByRole('button', { name: /Atividade prática/ }).click();
    await page
      .getByRole('dialog', { name: DIA_1.activityTitle })
      .getByRole('button', { name: 'Fiz a atividade' })
      .click();
    await expect(page.getByRole('dialog', { name: 'Mais um passo seu.' })).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath('hoje-celebracao.png'),
      animations: 'disabled',
    });
    expect(await contrastFailures(page)).toEqual([]);
  });

  test('aguardando conteúdo novo', async ({ page }, testInfo) => {
    await signedIn(page, { journey: { current: DAYS.length } });
    await page.goto('/hoje');
    await expect(page.getByRole('heading', { name: 'Um novo passo está chegando.' })).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath('hoje-aguardando.png'),
      animations: 'disabled',
    });
    expect(await contrastFailures(page)).toEqual([]);
  });
});
