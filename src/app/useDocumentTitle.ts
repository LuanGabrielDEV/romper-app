import { useEffect } from 'react';

const APP_NAME = 'Romper por Dentro';

/** Título da aba por tela ("Diário · Romper por Dentro"): ajuda leitores de tela e o histórico. */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · ${APP_NAME}`;
  }, [title]);
}
