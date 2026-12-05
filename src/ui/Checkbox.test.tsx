import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../test/axe';
import { Checkbox } from './Checkbox';
import { TextLink } from './TextLink';

describe('Checkbox e TextLink', () => {
  it('rótulo com link, nunca pré-marcado, marca ao clicar', async () => {
    const { container } = render(
      <MemoryRouter>
        <Checkbox
          label={
            <>
              Li e aceito os <TextLink to="/termos">termos de uso</TextLink>
            </>
          }
        />
      </MemoryRouter>,
    );
    const box = screen.getByRole('checkbox', { name: /Li e aceito os termos de uso/ });
    expect(box).not.toBeChecked();
    fireEvent.click(box);
    expect(box).toBeChecked();
    expect(screen.getByRole('link', { name: 'termos de uso' })).toHaveAttribute('href', '/termos');
    expect(await axeViolations(container)).toEqual([]);
  });

  it('erro ligado ao campo', () => {
    render(<Checkbox label="Aceito" error="Para criar a conta, aceite os termos e a política." />);
    const box = screen.getByRole('checkbox', { name: 'Aceito' });
    expect(box).toHaveAttribute('aria-invalid', 'true');
    expect(box).toHaveAccessibleDescription('Para criar a conta, aceite os termos e a política.');
  });
});
