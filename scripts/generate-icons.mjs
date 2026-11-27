// Gera os ícones do PWA (monograma "R" em Libre Caslon, creme sobre oliva) com o Chromium do
// Playwright. Cores lidas de src/styles/design-tokens.css: nenhum hex duplicado.
// Uso: node scripts/generate-icons.mjs
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tokens = readFileSync(join(root, 'src/styles/design-tokens.css'), 'utf8');
const token = (name) => {
  const match = tokens.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match) throw new Error(`Token --${name} não encontrado`);
  return match[1];
};
const background = token('p-oliva-550');
const foreground = token('p-areia-100');
const font = pathToFileURL(
  join(
    root,
    'node_modules/@fontsource/libre-caslon-text/files/libre-caslon-text-latin-400-normal.woff2',
  ),
).href;

// scale = altura da letra em relação ao ícone. Maskable precisa caber na zona segura (círculo de 80%).
const icons = [
  { file: 'icon-192.png', size: 192, scale: 0.62 },
  { file: 'icon-512.png', size: 512, scale: 0.62 },
  { file: 'icon-maskable-512.png', size: 512, scale: 0.46 },
  { file: 'apple-touch-icon.png', size: 180, scale: 0.62 },
  { file: 'favicon-32.png', size: 32, scale: 0.74 },
];

const browser = await chromium.launch();
for (const { file, size, scale } of icons) {
  const page = await browser.newPage({
    viewport: { width: size, height: size },
    deviceScaleFactor: 1,
  });
  await page.setContent(`<!doctype html><html><head><style>
    @font-face { font-family: Caslon; src: url('${font}') format('woff2'); }
    html, body { margin: 0; width: ${size}px; height: ${size}px; background: ${background}; }
    body { display: grid; place-items: center; }
    span { font-family: Caslon; color: ${foreground}; font-size: ${Math.round(size * scale)}px;
           line-height: 1; transform: translateY(${(size * 0.035).toFixed(1)}px); }
  </style></head><body><span>R</span></body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(root, 'public/icons', file) });
  await page.close();
  console.log(`public/icons/${file} (${size}px)`);
}
await browser.close();
