/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Mesmo valor de --surface-canvas (src/styles/design-tokens.css). O manifest exige literal.
const CANVAS = '#f6f1ea';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src/sw',
      filename: 'service-worker.ts',
      registerType: 'prompt', // a usuária decide quando atualizar (aviso "nova versão")
      injectRegister: false, // registro feito por useRegisterSW em src/app/UpdatePrompt.tsx
      // Ícones do manifest e o próprio manifest já entram sozinhos no precache.
      includeAssets: ['icons/apple-touch-icon.png', 'icons/favicon-32.png'],
      injectManifest: {
        // woff2 basta para os navegadores suportados; .woff e .map ficam fora.
        // latin-ext fica fora: o português (acentos, ç) está todo no subconjunto latin e o
        // navegador só baixa latin-ext se aparecer um caractere dele (unicode-range).
        globPatterns: ['**/*.{js,css,html,woff2}'],
        globIgnores: ['**/*latin-ext*'],
      },
      manifest: {
        name: 'Romper por Dentro',
        short_name: 'Romper',
        description:
          'Sua prática diária do Método ROMPER: áudio, pergunta e atividade em poucos minutos.',
        lang: 'pt-BR',
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: CANVAS,
        theme_color: CANVAS,
        categories: ['health', 'lifestyle', 'education'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  // 'hidden': gera .map para monitoramento de erros sem referenciá-los no bundle público
  build: { target: 'es2022', sourcemap: 'hidden' },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
  },
});
