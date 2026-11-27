import '@fontsource/libre-caslon-text/400.css';
import '@fontsource/libre-caslon-text/400-italic.css';
import '@fontsource/libre-caslon-text/700.css';
import '@fontsource-variable/figtree';
import './styles/tailwind.css';

import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { UpdatePrompt } from './app/UpdatePrompt';

// Galeria de design só existe em desenvolvimento: em produção o import.meta.env.DEV é
// false e o Vite remove este código (o chunk da galeria não entra no build).
const UiGallery = import.meta.env.DEV ? lazy(() => import('./features/dev/UiGallery')) : null;

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Elemento #root não encontrado em index.html');
}

const showGallery = UiGallery !== null && window.location.pathname === '/dev/ui';

createRoot(rootElement).render(
  <StrictMode>
    {showGallery ? (
      <Suspense fallback={null}>
        <UiGallery />
      </Suspense>
    ) : (
      <App />
    )}
    <UpdatePrompt />
  </StrictMode>,
);
