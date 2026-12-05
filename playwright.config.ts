import { defineConfig, devices } from '@playwright/test';

// @playwright/test fixado em 1.63.0 = mesma versão do Chromium pré-instalado no ambiente cloud
// (PLAYWRIGHT_BROWSERS_PATH). Não rode "playwright install".
const DEV_ONLY = /(ui-gallery|contrast)\.spec\.ts/;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    trace: 'off',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  },
  projects: [
    // App de produção (build + preview), no viewport de referência do design system (iPhone 390×844)
    {
      name: 'mobile',
      testIgnore: DEV_ONLY,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        baseURL: 'http://localhost:4173',
      },
    },
    // Galeria /dev/ui: só existe no servidor de desenvolvimento
    {
      name: 'galeria',
      testMatch: DEV_ONLY,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        baseURL: 'http://localhost:5173',
      },
    },
  ],
  webServer: [
    {
      command: 'npm run build && npm run preview',
      url: 'http://localhost:4173',
      // Build de teste aponta para um Supabase fictício: os testes simulam a rede
      // (tests/e2e/support/supabase.ts) e nada chega ao Supabase real.
      env: {
        VITE_SUPABASE_URL: 'https://e2e.supabase.test',
        VITE_SUPABASE_ANON_KEY: 'sb_publishable_e2e_placeholder_key',
      },
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'npm run dev',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
