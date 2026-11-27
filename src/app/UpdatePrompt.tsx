import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * Registra o Service Worker e avisa quando há uma versão nova.
 * A atualização só acontece quando a usuária toca em "Atualizar" (registerType: 'prompt'),
 * para nunca recarregar a tela no meio de uma escrita no diário.
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="tone-card fixed inset-x-4 bottom-4 z-(--z-toast) mx-auto flex max-w-app items-center justify-between gap-4 rounded-lg p-4 shadow-overlay pb-safe"
    >
      <p className="text-sm text-body">Uma versão nova está pronta.</p>
      <div className="flex gap-2">
        <button
          type="button"
          className="tap rounded-pill px-4 text-sm font-bold text-muted focus-ring"
          onClick={() => {
            setNeedRefresh(false);
          }}
        >
          Depois
        </button>
        <button
          type="button"
          className="tap pressable rounded-pill bg-action px-4 text-sm font-bold text-on-action focus-ring hover:bg-action-hover"
          onClick={() => {
            void updateServiceWorker();
          }}
        >
          Atualizar
        </button>
      </div>
    </div>
  );
}
