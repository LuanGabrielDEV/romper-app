import { expect, test } from '@playwright/test';
import {
  acceptedConsents,
  mockSupabase,
  signedIn,
  STORAGE_KEY,
  VERSIONS,
} from './support/supabase';

test.describe('conta e consentimento (S1-11)', () => {
  test('sem sessão, o app leva para entrar e volta para a tela pedida depois', async ({ page }) => {
    await mockSupabase(page);
    await page.goto('/diario');
    await expect(page).toHaveURL(/\/entrar$/);
    await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toHaveCount(0);
    await page.getByLabel('E-mail').fill('ana@teste.local');
    await page.getByLabel('Senha').fill('senha-correta-123');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page).toHaveURL(/\/diario$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Diário');
  });

  test('senha errada mostra mensagem acolhedora em pt-BR', async ({ page }) => {
    await mockSupabase(page);
    await page.goto('/entrar');
    await page.getByLabel('E-mail').fill('ana@teste.local');
    await page.getByLabel('Senha').fill('senha-errada');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.getByRole('alert')).toHaveText('E-mail ou senha não conferem.');
    await expect(page).toHaveURL(/\/entrar$/);
  });

  test('cadastro: valida antes de enviar e nunca vem com aceite pré-marcado', async ({ page }) => {
    const state = await mockSupabase(page, { confirmEmail: true });
    await page.goto('/cadastro');
    await expect(page.getByRole('checkbox', { name: /termos de uso/ })).not.toBeChecked();
    await expect(page.getByRole('checkbox', { name: /política de privacidade/ })).not.toBeChecked();
    await page.getByRole('button', { name: 'Criar minha conta' }).click();
    await expect(page.getByText('Conte como você quer ser chamada.')).toBeVisible();
    await expect(page.getByText('Para criar a conta, aceite os termos de uso.')).toBeVisible();
    expect(state.signups).toHaveLength(0);
  });

  test('cadastro envia nome e as versões vigentes aceitas, e pede para confirmar o e-mail', async ({
    page,
  }) => {
    const state = await mockSupabase(page, { confirmEmail: true });
    await page.goto('/cadastro');
    await page.getByLabel('Como você quer ser chamada').fill('Mariana');
    await page.getByLabel('E-mail').fill('mariana@exemplo.com');
    await page.getByLabel('Senha', { exact: true }).fill('uma-senha-boa');
    await page.getByRole('checkbox', { name: /termos de uso/ }).check();
    await page.getByRole('checkbox', { name: /política de privacidade/ }).check();
    await page.getByRole('button', { name: 'Criar minha conta' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Confira seu e-mail');
    await expect(page.getByText('mariana@exemplo.com')).toBeVisible();
    expect(state.signups).toHaveLength(1);
    expect(state.signups[0]).toMatchObject({
      email: 'mariana@exemplo.com',
      data: {
        display_name: 'Mariana',
        terms_version: VERSIONS.terms,
        privacy_version: VERSIONS.privacy,
      },
    });
  });

  test('termos atualizados: pede o novo aceite, registra e libera o app', async ({ page }) => {
    const state = await signedIn(page, {
      versions: { terms: 'v2', privacy: VERSIONS.privacy },
      consents: acceptedConsents(),
    });
    await page.goto('/hoje');
    await expect(page).toHaveURL(/\/consentimento$/);
    await expect(page.getByRole('checkbox', { name: /política de privacidade/ })).toHaveCount(0);
    await page.getByRole('button', { name: 'Aceitar e continuar' }).click();
    await expect(page.getByText('Aceite os termos de uso para continuar.')).toBeVisible();
    await page.getByRole('checkbox', { name: /termos de uso.*v2/ }).check();
    await page.getByRole('button', { name: 'Aceitar e continuar' }).click();
    await expect(page).toHaveURL(/\/hoje$/);
    expect(state.consentInserts).toEqual([{ kind: 'terms', version: 'v2', granted: true }]);
  });

  test('sair encerra a sessão neste aparelho e volta para entrar', async ({ page }) => {
    const state = await signedIn(page);
    await page.goto('/configuracoes');
    await expect(page.getByText('ana@teste.local')).toBeVisible();
    await page.getByRole('button', { name: 'Sair da conta' }).click();
    await expect(page).toHaveURL(/\/entrar$/);
    expect(state.logouts).toBe(1);
    expect(await page.evaluate((key) => window.localStorage.getItem(key), STORAGE_KEY)).toBeNull();
    await page.goto('/hoje');
    await expect(page).toHaveURL(/\/entrar$/);
  });

  test('recuperar senha não revela se o e-mail tem conta', async ({ page }) => {
    const state = await mockSupabase(page);
    await page.goto('/recuperar-senha');
    await page.getByLabel('E-mail').fill('qualquer@exemplo.com');
    await page.getByRole('button', { name: 'Enviar link' }).click();
    await expect(page.getByRole('status')).toHaveText(/Se houver uma conta com esse e-mail/);
    expect(state.resets).toEqual(['qualquer@exemplo.com']);
  });
});
