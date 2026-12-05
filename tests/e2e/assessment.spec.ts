import { expect, test, type Page } from '@playwright/test';
import { contrastFailures } from './support/contrast';
import { DAYS, QUESTIONS, signedIn } from './support/supabase';

/** id da pergunta n (1–12) no seed. */
const questionId = (n: number) => `a0000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;

/** Respostas do seed_check (S06): Reconhecer baixa (2, invertida 5), demais etapas 5. */
function seedAnswer(prompt: string): number {
  const question = QUESTIONS.find((q) => q.prompt === prompt);
  if (!question) throw new Error(`pergunta desconhecida: ${prompt}`);
  if (question.stage === 'reconhecer') return question.reverse ? 5 : 2;
  return 5;
}

async function answerAll(page: Page, pick: (prompt: string) => number) {
  for (let n = 1; n <= QUESTIONS.length; n += 1) {
    await expect(page.getByText(`${String(n)} de ${String(QUESTIONS.length)}`)).toBeVisible();
    const prompt = (await page.getByRole('heading', { level: 1 }).textContent()) ?? '';
    await page.getByRole('radio', { name: new RegExp(`^${String(pick(prompt))},`) }).click();
    await page.getByRole('button', { name: 'Continuar' }).click();
  }
}

test.describe('avaliação inicial (S2-01)', () => {
  test('respostas do seed recomendam Reconhecer, sem opção de trilha posterior', async ({
    page,
  }) => {
    const state = await signedIn(page, {
      onboarding: { currentTrackId: null, recommendedStage: null },
    });
    await page.goto('/hoje');
    await page.getByRole('link', { name: 'Começar minha avaliação' }).click();
    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Começar minha avaliação' }).click();
    await answerAll(page, seedAnswer);
    expect(Object.keys(state.onboarding.answers)).toHaveLength(QUESTIONS.length);

    // Confiança pelo teclado: a escala é um radiogroup de verdade
    const zero = page.getByRole('radio', { name: '0, Nada confiante' });
    await zero.focus();
    for (let i = 0; i < 4; i += 1) await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: '4', exact: true })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await page.getByRole('button', { name: 'Ver minha trilha' }).click();

    await expect(
      page.getByRole('heading', { level: 1, name: 'Sua trilha: Reconhecer' }),
    ).toBeVisible();
    expect(state.onboarding.confidence).toBe(4);
    await expect(
      page.getByRole('button', { name: 'Prefiro começar por outra trilha' }),
    ).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: /Começar por (Romper|Mudar|Partir)/ }),
    ).toHaveCount(0);

    await page.getByRole('button', { name: 'Começar meu primeiro dia' }).click();
    await expect(page).toHaveURL(/\/hoje$/);
    await expect(page.getByRole('heading', { level: 2, name: DAYS[0].title })).toBeVisible();
  });

  test('voltar e retomar: a resposta escolhida continua marcada', async ({ page }) => {
    await signedIn(page, {
      onboarding: {
        currentTrackId: null,
        recommendedStage: null,
        answers: { [questionId(1)]: 3, [questionId(2)]: 4 },
      },
    });
    await page.goto('/onboarding');
    await page.getByRole('button', { name: 'Começar minha avaliação' }).click();
    await expect(page.getByText('3 de 12')).toBeVisible();
    await page.getByRole('button', { name: 'Voltar' }).click();
    await expect(page.getByText('2 de 12')).toBeVisible();
    await expect(page.getByRole('radio', { name: /^4,/ })).toHaveAttribute('aria-checked', 'true');
  });

  test('recomendada Romper: a alternativa é só a trilha anterior', async ({ page }) => {
    const state = await signedIn(page, {
      onboarding: { currentTrackId: null, recommendedStage: 'romper' },
    });
    await page.goto('/onboarding');
    await expect(page.getByRole('heading', { level: 1, name: 'Sua trilha: Romper' })).toBeVisible();
    await page.getByRole('button', { name: 'Prefiro começar por outra trilha' }).click();
    await expect(page.getByRole('button', { name: /^Começar por / })).toHaveText([
      'Começar por Reconhecer',
    ]);
    await page.getByRole('button', { name: 'Começar por Reconhecer' }).click();
    await expect(page).toHaveURL(/\/hoje$/);
    expect(state.onboarding.currentTrackId).toBe('11111111-1111-4111-8111-111111111111');
  });

  test('prints 390×844 e contraste AA: boas-vindas, pergunta e resultado', async ({
    page,
  }, testInfo) => {
    await signedIn(page, { onboarding: { currentTrackId: null, recommendedStage: null } });
    await page.goto('/onboarding');
    await expect(page.getByRole('heading', { name: 'Vamos começar por você.' })).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath('avaliacao-boas-vindas.png'),
      animations: 'disabled',
    });
    expect(await contrastFailures(page)).toEqual([]);

    await page.getByRole('button', { name: 'Começar minha avaliação' }).click();
    await page.getByRole('radio', { name: /^4,/ }).click();
    await page.screenshot({
      path: testInfo.outputPath('avaliacao-pergunta.png'),
      animations: 'disabled',
    });
    expect(await contrastFailures(page)).toEqual([]);

    await answerAll(page, seedAnswer);
    await page.getByRole('radio', { name: '7', exact: true }).click();
    await page.getByRole('button', { name: 'Ver minha trilha' }).click();
    await expect(page.getByRole('heading', { name: 'Sua trilha: Reconhecer' })).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath('avaliacao-resultado.png'),
      animations: 'disabled',
    });
    expect(await contrastFailures(page)).toEqual([]);
  });
});

test('Android pequeno (360×800): escala, confiança e Hoje cabem sem rolagem lateral', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await signedIn(page, { onboarding: { currentTrackId: null, recommendedStage: null } });
  const noSideScroll = () =>
    page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

  await page.goto('/onboarding');
  await page.getByRole('button', { name: 'Começar minha avaliação' }).click();
  await page.getByRole('radio', { name: /^5,/ }).click();
  expect(await noSideScroll()).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath('avaliacao-pergunta-360.png'),
    animations: 'disabled',
  });

  await answerAll(page, seedAnswer);
  await page.getByRole('radio', { name: '10, Totalmente confiante' }).click();
  expect(await noSideScroll()).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath('avaliacao-confianca-360.png'),
    animations: 'disabled',
  });
  await page.getByRole('button', { name: 'Ver minha trilha' }).click();
  await page.getByRole('button', { name: 'Começar meu primeiro dia' }).click();
  await expect(page.getByRole('heading', { level: 2, name: DAYS[0].title })).toBeVisible();
  expect(await noSideScroll()).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath('hoje-360.png'),
    fullPage: true,
    animations: 'disabled',
  });
});
