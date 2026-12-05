import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../test/axe';
import { BarChart } from './BarChart';
import { ProgressBar } from './ProgressBar';
import { ProgressRing } from './ProgressRing';
import { StreakDots } from './StreakDots';

describe('indicadores de progresso', () => {
  it('ProgressBar expõe valor e texto para leitores de tela', async () => {
    const { container } = render(
      <ProgressBar value={0.57} label="Trilha Reconhecer" valueText="12 de 21 dias" />,
    );
    const bar = screen.getByRole('progressbar', { name: 'Trilha Reconhecer' });
    expect(bar).toHaveAttribute('aria-valuenow', '57');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
    expect(bar).toHaveAttribute('aria-valuetext', '12 de 21 dias');
    expect(await axeViolations(container)).toEqual([]);
  });

  it.each([
    [-0.2, '0'],
    [1.7, '100'],
    [Number.NaN, '0'],
  ])('ProgressBar limita %s a %s', (value, expected) => {
    render(<ProgressBar value={value} label="x" />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', expected);
  });

  it('ProgressRing mostra o percentual e descreve o que mede', async () => {
    const { container } = render(<ProgressRing value={0.6} label="da trilha Reconhecer" />);
    expect(screen.getByRole('img', { name: '60% da trilha Reconhecer' })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('StreakDots descreve quantos dos últimos dias tiveram prática', async () => {
    const { container } = render(
      <StreakDots days={[true, true, true, true, true, false, false]} />,
    );
    expect(screen.getByRole('img', { name: '5 dos últimos 7 dias' })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('BarChart tem tabela acessível com todos os valores e destaca a semana atual', async () => {
    const data = [
      { label: '9 nov', value: 2 },
      { label: '16 nov', value: 3 },
      { label: '23 nov', value: 5 },
    ];
    const { container } = render(
      <BarChart title="Atividades por semana" data={data} unit="dias" />,
    );
    const table = screen.getByRole('table', { name: 'Atividades por semana' });
    expect(table).toHaveTextContent('23 nov');
    expect(table).toHaveTextContent('5 dias');
    expect(container.querySelectorAll('[data-bar]')).toHaveLength(3);
    expect(
      container.querySelector('[data-bar][data-current="true"]')?.getAttribute('data-label'),
    ).toBe('23 nov');
    expect(await axeViolations(container)).toEqual([]);
  });

  it('BarChart sem dados mostra um estado vazio acolhedor', () => {
    render(<BarChart title="Atividades por semana" data={[]} unit="dias" />);
    expect(screen.getByText('Sua primeira semana aparece aqui.')).toBeInTheDocument();
  });
});
