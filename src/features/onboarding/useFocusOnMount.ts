import { useEffect, useRef } from 'react';

/**
 * Leva o foco ao título quando a etapa aparece: quem usa leitor de tela ouve a nova pergunta
 * em vez de ficar perdida no botão que acabou de sumir.
 */
export function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}
