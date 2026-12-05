import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../test/axe';
import { Card } from './Card';
import { Eyebrow } from './Eyebrow';
import { StatTile } from './StatTile';

describe('Card, Eyebrow e StatTile', () => {
  it.each(['card', 'sand', 'clay', 'olive', 'terra'] as const)(
    'tom %s usa a utilidade tone-* da marca',
    (tone) => {
      render(
        <Card tone={tone} data-testid="c">
          conteúdo
        </Card>,
      );
      expect(screen.getByTestId('c').className).toContain(`tone-${tone}`);
    },
  );

  it('só o card claro tem sombra (os coloridos não)', () => {
    render(
      <>
        <Card data-testid="claro">a</Card>
        <Card tone="olive" data-testid="oliva">
          b
        </Card>
      </>,
    );
    expect(screen.getByTestId('claro').className).toContain('shadow-raised');
    expect(screen.getByTestId('oliva').className).not.toContain('shadow-raised');
  });

  it('renderiza como o elemento pedido', () => {
    render(
      <Card as="article" data-testid="c">
        x
      </Card>,
    );
    expect(screen.getByTestId('c').tagName).toBe('ARTICLE');
  });

  it('StatTile mostra rótulo e número com nome acessível completo', async () => {
    const { container } = render(<StatTile tone="sand" label="Vitórias" value={32} />);
    expect(screen.getByText('Vitórias').className).toContain('eyebrow');
    expect(screen.getByText('32').className).toContain('tabular-nums');
    expect(await axeViolations(container)).toEqual([]);
  });

  it('Eyebrow usa a classe de rótulo', () => {
    render(<Eyebrow>Pergunta do dia</Eyebrow>);
    expect(screen.getByText('Pergunta do dia').className).toContain('eyebrow');
  });
});
