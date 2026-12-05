import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe';
import { ConfidenceScale } from './ConfidenceScale';
import { LikertScale } from './LikertScale';

function Likert({ start = null }: { start?: number | null }) {
  const [value, setValue] = useState<number | null>(start);
  return <LikertScale labelledBy="pergunta" value={value} onChange={setValue} />;
}

function Confidence() {
  const [value, setValue] = useState<number | null>(null);
  return <ConfidenceScale labelledBy="confianca" value={value} onChange={setValue} />;
}

function nth(list: HTMLElement[], index: number): HTMLElement {
  const element = list[index];
  if (!element) throw new Error(`sem elemento na posição ${String(index)}`);
  return element;
}

function renderWithLabel(ui: React.ReactElement, id: string, text: string) {
  return render(
    <>
      <p id={id}>{text}</p>
      {ui}
    </>,
  );
}

describe('LikertScale (radiogroup 1–5)', () => {
  it('é um grupo de rádio nomeado pela pergunta, com rótulos nas pontas', async () => {
    const { container } = renderWithLabel(<Likert />, 'pergunta', 'Sei dizer não.');
    const group = screen.getByRole('radiogroup', { name: 'Sei dizer não.' });
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(screen.getByRole('radio', { name: '1, Discordo totalmente' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '5, Concordo totalmente' })).toBeInTheDocument();
    expect(group).toHaveTextContent('Discordo totalmente');
    expect(await axeViolations(container)).toEqual([]);
  });

  it('sem escolha, só o primeiro entra no Tab; depois, só o escolhido', () => {
    renderWithLabel(<Likert />, 'pergunta', 'P');
    const radios = screen.getAllByRole('radio');
    expect(radios.map((r) => r.tabIndex)).toEqual([0, -1, -1, -1, -1]);
    fireEvent.click(nth(radios, 3));
    expect(radios[3]).toHaveAttribute('aria-checked', 'true');
    expect(radios.map((r) => r.tabIndex)).toEqual([-1, -1, -1, 0, -1]);
  });

  it('setas mudam a escolha e o foco (com volta nas pontas); Home e End vão aos extremos', () => {
    renderWithLabel(<Likert start={3} />, 'pergunta', 'P');
    const radio = (n: number) => screen.getByRole('radio', { name: new RegExp(`^${String(n)}`) });
    radio(3).focus();
    fireEvent.keyDown(radio(3), { key: 'ArrowRight' });
    expect(radio(4)).toHaveAttribute('aria-checked', 'true');
    expect(radio(4)).toHaveFocus();
    fireEvent.keyDown(radio(4), { key: 'ArrowDown' });
    fireEvent.keyDown(radio(5), { key: 'ArrowRight' });
    expect(radio(1)).toHaveAttribute('aria-checked', 'true');
    fireEvent.keyDown(radio(1), { key: 'ArrowLeft' });
    expect(radio(5)).toHaveFocus();
    fireEvent.keyDown(radio(5), { key: 'Home' });
    expect(radio(1)).toHaveAttribute('aria-checked', 'true');
    fireEvent.keyDown(radio(1), { key: 'End' });
    expect(radio(5)).toHaveAttribute('aria-checked', 'true');
    fireEvent.keyDown(radio(5), { key: 'ArrowUp' });
    expect(radio(4)).toHaveFocus();
  });

  it('espaço escolhe o que está em foco', () => {
    renderWithLabel(<Likert />, 'pergunta', 'P');
    const first = nth(screen.getAllByRole('radio'), 0);
    first.focus();
    fireEvent.keyDown(first, { key: ' ' });
    expect(first).toHaveAttribute('aria-checked', 'true');
  });
});

describe('ConfidenceScale (radiogroup 0–10)', () => {
  it('tem 11 opções, de "nada" a "totalmente" confiante, e anda pelas setas', async () => {
    const { container } = renderWithLabel(<Confidence />, 'confianca', 'Quão confiante?');
    expect(screen.getByRole('radiogroup', { name: 'Quão confiante?' })).toBeInTheDocument();
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(11);
    expect(screen.getByRole('radio', { name: '0, Nada confiante' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '10, Totalmente confiante' })).toBeInTheDocument();
    const zero = nth(radios, 0);
    zero.focus();
    fireEvent.keyDown(zero, { key: 'ArrowRight' });
    expect(radios[1]).toHaveAttribute('aria-checked', 'true');
    expect(radios[1]).toHaveFocus();
    expect(await axeViolations(container)).toEqual([]);
  });
});
