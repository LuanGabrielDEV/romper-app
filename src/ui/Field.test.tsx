import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../test/axe';
import { TextArea, TextField } from './Field';

describe('campos', () => {
  it('rótulo real ligado ao campo, com dica', async () => {
    const { container } = render(<TextField label="Seu nome" hint="Como você quer ser chamada" />);
    const input = screen.getByLabelText('Seu nome');
    expect(input).toHaveAccessibleDescription('Como você quer ser chamada');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(await axeViolations(container)).toEqual([]);
  });

  it('erro: aria-invalid e a mensagem ligada ao campo', async () => {
    const { container } = render(
      <TextField label="E-mail" type="email" error="Confira o e-mail digitado." />,
    );
    const input = screen.getByLabelText('E-mail');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Confira o e-mail digitado.');
    expect(await axeViolations(container)).toEqual([]);
  });

  it('TextArea com rótulo secundário ("só você lê") e contador', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <TextArea
        label="Sua resposta"
        labelNote="só você lê"
        maxLength={500}
        value="Voltar a estudar"
        onChange={onChange}
      />,
    );
    const area = screen.getByRole('textbox', { name: /Sua resposta/ });
    expect(screen.getByText('16/500')).toBeInTheDocument();
    fireEvent.change(area, { target: { value: 'Voltar a estudar.' } });
    expect(onChange).toHaveBeenCalled();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('ids únicos: dois campos iguais não colidem', () => {
    render(
      <>
        <TextField label="Nome" />
        <TextField label="Nome" />
      </>,
    );
    const [a, b] = screen.getAllByLabelText('Nome');
    expect(a?.id).toBeTruthy();
    expect(a?.id).not.toBe(b?.id);
  });
});
