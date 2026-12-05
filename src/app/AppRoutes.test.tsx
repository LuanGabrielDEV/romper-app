import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { routes } from './routes';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

describe('rotas e barra inferior', () => {
  it('/ leva para /hoje', async () => {
    const router = renderAt('/');
    expect(await screen.findByRole('heading', { level: 1, name: 'Hoje' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/hoje');
  });

  it('a barra tem os 4 destinos, na ordem, com o ativo marcado', async () => {
    renderAt('/trilhas');
    const nav = await screen.findByRole('navigation', { name: 'Navegação principal' });
    const links = Array.from(nav.querySelectorAll('a'));
    expect(links.map((a) => a.textContent)).toEqual(['Hoje', 'Trilhas', 'Diário', 'Evolução']);
    expect(screen.getByRole('link', { name: 'Trilhas' })).toHaveAttribute('aria-current', 'page');
    for (const name of ['Hoje', 'Diário', 'Evolução']) {
      expect(screen.getByRole('link', { name })).not.toHaveAttribute('aria-current');
    }
  });

  it('a barra some na tela de entrar', async () => {
    renderAt('/entrar');
    expect(await screen.findByRole('heading', { level: 1, name: 'Entrar' })).toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: 'Navegação principal' }),
    ).not.toBeInTheDocument();
  });

  it('/admin carrega sob demanda e sem a barra inferior', async () => {
    renderAt('/admin');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Painel administrativo' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: 'Navegação principal' }),
    ).not.toBeInTheDocument();
  });

  it('rota inexistente mostra uma página acolhedora com caminho de volta', async () => {
    renderAt('/nao-existe');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Essa página não existe' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para o Hoje' })).toHaveAttribute(
      'href',
      '/hoje',
    );
  });

  it('cada tela define o título da aba', async () => {
    renderAt('/diario');
    await screen.findByRole('heading', { level: 1, name: 'Diário' });
    expect(document.title).toBe('Diário · Romper por Dentro');
  });
});

describe('estrutura acessível', () => {
  it('as telas da usuária ficam dentro de uma região principal', async () => {
    renderAt('/evolucao');
    await screen.findByRole('heading', { level: 1, name: 'Evolução' });
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
