/// <reference lib="webworker" />
// Service Worker do Romper por Dentro (vite-plugin-pwa, strategies: 'injectManifest').
// S1-04: precache do shell + fallback de navegação. Áudio (S2-04) e push (S4-06) entram aqui.
import { clientsClaim } from 'workbox-core';
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

declare const self: ServiceWorkerGlobalScope;

// Lista gerada no build (JS, CSS, HTML, fontes woff2, ícones).
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// SPA offline: toda navegação recebe o index.html do precache.
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')));

// Atualização só quando a usuária aceita ("Atualizar" no aviso de nova versão).
self.addEventListener('message', (event: ExtendableMessageEvent) => {
  const data: unknown = event.data;
  if (typeof data === 'object' && data !== null && 'type' in data && data.type === 'SKIP_WAITING') {
    void self.skipWaiting();
  }
});

clientsClaim();
