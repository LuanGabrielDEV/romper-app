import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../test/axe';
import { ArchFrame } from './ArchFrame';
import { Banner } from './Banner';
import { EmptyState } from './EmptyState';
import { Skeleton } from './Skeleton';

describe('faixas, estados e molduras', () => {
  it.each(['info', 'warning', 'success'] as const)(
    'Banner %s é anunciado com educação (status)',
    async (tone) => {
      const { container } = render(<Banner tone={tone}>Salvo</Banner>);
      expect(screen.getByRole('status')).toHaveTextContent('Salvo');
      expect(await axeViolations(container)).toEqual([]);
    },
  );

  it('Banner de erro é um alerta', () => {
    render(<Banner tone="error">Não conseguimos salvar agora.</Banner>);
    expect(screen.getByRole('alert')).toHaveTextContent('Não conseguimos salvar agora.');
  });

  it('EmptyState convida com título e ação', async () => {
    const { container } = render(
      <EmptyState
        eyebrow="Primeira página"
        title="Escreva do seu jeito"
        action={<button type="button">Escrever no diário</button>}
      >
        Tudo o que você escrever fica só com você.
      </EmptyState>,
    );
    expect(screen.getByRole('heading', { name: 'Escreva do seu jeito' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Escrever no diário' })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('Skeleton é decorativo e anuncia carregamento uma única vez', () => {
    render(<Skeleton label="Carregando seu dia" lines={3} />);
    expect(screen.getByRole('status', { name: 'Carregando seu dia' })).toBeInTheDocument();
  });

  it('ArchFrame usa o arco e o gradiente da marca', () => {
    render(<ArchFrame data-testid="arco">conteúdo</ArchFrame>);
    const outer = screen.getByTestId('arco');
    expect(outer.className).toContain('rounded-arch');
    expect(outer.firstElementChild?.className).toContain('bg-aurora');
  });
});
