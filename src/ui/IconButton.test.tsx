import { render, screen } from '@testing-library/react';
import { Plus } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../test/axe';
import { Fab } from './Fab';
import { IconButton } from './IconButton';

describe('IconButton e Fab', () => {
  it('o rótulo vira o nome acessível e o ícone fica escondido de leitores de tela', async () => {
    const { container } = render(<IconButton label="Voltar 15 segundos" icon={<Plus />} />);
    const button = screen.getByRole('button', { name: 'Voltar 15 segundos' });
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(button.className).toContain('tap');
    expect(await axeViolations(container)).toEqual([]);
  });

  it('Fab é o botão de criar do Diário, com nome acessível', async () => {
    const { container } = render(<Fab label="Escrever no diário" />);
    expect(screen.getByRole('button', { name: 'Escrever no diário' }).className).toContain(
      'tone-olive',
    );
    expect(await axeViolations(container)).toEqual([]);
  });
});
