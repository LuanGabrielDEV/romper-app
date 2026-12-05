import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from './Dialog';
import { Sheet } from './Sheet';

describe('Sheet e Dialog (comportamento real no navegador: tests/e2e/ui-gallery.spec.ts)', () => {
  it('Sheet aberto mostra título e conteúdo; fechado não aparece', () => {
    const { rerender } = render(
      <Sheet open title="Sua resposta" onOpenChange={() => undefined}>
        Conteúdo
      </Sheet>,
    );
    expect(screen.getByRole('dialog', { name: 'Sua resposta' })).toBeInTheDocument();
    rerender(
      <Sheet open={false} title="Sua resposta" onOpenChange={() => undefined}>
        Conteúdo
      </Sheet>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('botão Fechar avisa quem controla', () => {
    const onOpenChange = vi.fn();
    render(
      <Sheet open title="Atividade prática" onOpenChange={onOpenChange}>
        x
      </Sheet>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('Esc (evento cancel do <dialog>) fecha', () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open title="Excluir sua conta?" onOpenChange={onOpenChange} actions={null}>
        x
      </Dialog>,
    );
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('Dialog tem título, descrição e as ações passadas', () => {
    render(
      <Dialog
        open
        title="Excluir sua conta?"
        onOpenChange={() => undefined}
        actions={<button type="button">Manter minha conta</button>}
      >
        Você terá 7 dias para desistir.
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Excluir sua conta?' });
    expect(dialog).toHaveAccessibleDescription('Você terá 7 dias para desistir.');
    expect(screen.getByRole('button', { name: 'Manter minha conta' })).toBeInTheDocument();
  });
});

describe('foco ao fechar (regressão: WCAG 2.4.3)', () => {
  it('devolve o foco ao botão que abriu', () => {
    function Harness({ open }: { open: boolean }) {
      return (
        <>
          <button type="button">Abrir</button>
          <Sheet open={open} title="Teste" onOpenChange={() => undefined}>
            x
          </Sheet>
        </>
      );
    }
    const { rerender } = render(<Harness open={false} />);
    const opener = screen.getByRole('button', { name: 'Abrir' });
    opener.focus();
    rerender(<Harness open />);
    screen.getByRole('button', { name: 'Fechar' }).focus();
    rerender(<Harness open={false} />);
    expect(opener).toHaveFocus();
  });
});
