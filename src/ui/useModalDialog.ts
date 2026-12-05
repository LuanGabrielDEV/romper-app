import { useLayoutEffect, useRef } from 'react';

/**
 * Abre o <dialog> nativo como modal ao montar. O navegador cuida do foco preso, do Esc e de
 * deixar o resto da página inerte. O componente só existe enquanto `open` (montar = abrir).
 *
 * Ao desmontar, fecha o diálogo e devolve o foco a quem o abriu (WCAG 2.4.3). Sem isso, remover
 * o <dialog> do DOM aberto deixa o foco perdido no body. useLayoutEffect: a limpeza roda antes de
 * o React remover o nó, enquanto o diálogo ainda está no documento.
 */
export function useModalDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return undefined;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      if (opener?.isConnected) opener.focus();
    };
  }, []);
  return ref;
}
