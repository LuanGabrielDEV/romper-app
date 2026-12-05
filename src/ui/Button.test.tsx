import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../test/axe';
import { MemoryRouter } from 'react-router';
import { Button, ButtonLink } from './Button';

describe('Button', () => {
  it('é type="button" por padrão (não envia formulário sem querer)', () => {
    render(<Button>Salvar minha resposta</Button>);
    expect(screen.getByRole('button', { name: 'Salvar minha resposta' })).toHaveAttribute(
      'type',
      'button',
    );
  });

  it('dispara o clique', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Fiz a atividade</Button>);
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('carregando: aria-busy, mostra o texto de progresso e não dispara de novo', () => {
    const onClick = vi.fn();
    render(
      <Button loading loadingLabel="Salvando…" onClick={onClick}>
        Salvar minha resposta
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Salvando…' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('carregando sem texto próprio mantém o rótulo', () => {
    render(<Button loading>Continuar</Button>);
    expect(screen.getByRole('button', { name: 'Continuar' })).toHaveAttribute('aria-busy', 'true');
  });

  it('desabilitado não dispara', () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Continuar
      </Button>,
    );
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).not.toHaveBeenCalled();
  });

  it.each(['primary', 'secondary', 'danger'] as const)(
    'variante %s sem violações de acessibilidade',
    async (variant) => {
      const { container } = render(<Button variant={variant}>Ação</Button>);
      expect(await axeViolations(container)).toEqual([]);
    },
  );

  it('tamanhos respeitam o alvo de toque (44 e 56 px)', () => {
    render(
      <>
        <Button size="md">Pequeno</Button>
        <Button size="lg">Grande</Button>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Pequeno' }).className).toContain('h-11');
    expect(screen.getByRole('button', { name: 'Grande' }).className).toContain('h-14');
  });
});

describe('ButtonLink', () => {
  it('é um link de verdade, com a pílula da marca', async () => {
    const { container } = render(
      <MemoryRouter>
        <ButtonLink to="/diario">Abrir meu diário</ButtonLink>
      </MemoryRouter>,
    );
    const link = screen.getByRole('link', { name: 'Abrir meu diário' });
    expect(link).toHaveAttribute('href', '/diario');
    expect(link.className).toContain('rounded-pill');
    expect(link.className).toContain('bg-action');
    expect(link.className).toContain('focus-ring');
    expect(await axeViolations(container)).toEqual([]);
  });

  it('variante secundária usa o contorno', () => {
    render(
      <MemoryRouter>
        <ButtonLink to="/trilhas" variant="secondary" size="md">
          Rever minha trilha
        </ButtonLink>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link').className).toContain('border-control');
  });
});
