import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthState } from '../features/auth/AuthContext';
import { routes } from './routes';

const fetchConsentStatus = vi.fn();
vi.mock('../features/auth/api', () => ({
  fetchConsentStatus: () => fetchConsentStatus() as unknown,
  fetchConsentVersions: () => Promise.resolve({ terms: 'v1', privacy: 'v1' }),
  signIn: vi.fn(),
  signOut: vi.fn(),
  signUp: vi.fn(),
  requestPasswordReset: vi.fn(),
  updatePassword: vi.fn(),
  acceptConsents: vi.fn(),
}));

// A tela Hoje tem testes próprios (TodayPage.test.tsx); aqui só importa o roteamento
vi.mock('../features/today/TodayPage', () => ({
  TodayPage: () => <h1>Hoje</h1>,
}));

const SIGNED_IN: AuthState = {
  status: 'signed_in',
  userId: 'u-1',
  email: 'ana@teste.local',
  displayName: null,
};

function renderAt(path: string, auth: AuthState = SIGNED_IN) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <AuthContext.Provider value={auth}>
      <RouterProvider router={router} />
    </AuthContext.Provider>,
  );
  return router;
}

beforeEach(() => {
  fetchConsentStatus.mockReset();
  fetchConsentStatus.mockResolvedValue({ versions: { terms: 'v1', privacy: 'v1' }, pending: [] });
});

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
    renderAt('/entrar', { status: 'signed_out' });
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Que bom te ver' }),
    ).toBeInTheDocument();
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

describe('proteção das telas (S1-11)', () => {
  it('sem sessão, as telas da usuária levam para /entrar lembrando a origem', async () => {
    const router = renderAt('/diario', { status: 'signed_out' });
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Que bom te ver' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/entrar');
    expect(router.state.location.state).toEqual({ from: '/diario' });
  });

  it('enquanto a sessão carrega, mostra o esqueleto (sem piscar a tela de entrar)', () => {
    renderAt('/hoje', { status: 'loading' });
    expect(screen.getByRole('status', { name: 'Abrindo seu espaço' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Que bom te ver' })).not.toBeInTheDocument();
  });

  it('aceite pendente leva para /consentimento', async () => {
    fetchConsentStatus.mockResolvedValue({
      versions: { terms: 'v2', privacy: 'v1' },
      pending: ['terms'],
    });
    const router = renderAt('/hoje');
    await vi.waitFor(() => {
      expect(router.state.location.pathname).toBe('/consentimento');
    });
  });

  it('sem internet, o aceite não bloqueia o app', async () => {
    fetchConsentStatus.mockRejectedValue(new TypeError('Failed to fetch'));
    renderAt('/hoje');
    expect(await screen.findByRole('heading', { level: 1, name: 'Hoje' })).toBeInTheDocument();
  });

  it('quando a internet volta, confere o aceite de novo sem desmontar a tela', async () => {
    fetchConsentStatus.mockRejectedValue(new TypeError('Failed to fetch'));
    const router = renderAt('/hoje');
    const heading = await screen.findByRole('heading', { level: 1, name: 'Hoje' });

    // Conexão de volta, aceite em dia: a tela continua a mesma (sem esqueleto no meio)
    fetchConsentStatus.mockResolvedValue({ versions: { terms: 'v1', privacy: 'v1' }, pending: [] });
    window.dispatchEvent(new Event('online'));
    await vi.waitFor(() => {
      expect(fetchConsentStatus).toHaveBeenCalledTimes(2);
    });
    expect(screen.queryByRole('status', { name: 'Abrindo seu espaço' })).not.toBeInTheDocument();
    expect(heading).toBeInTheDocument();

    // Termos novos publicados enquanto ela estava offline: leva para o aceite
    fetchConsentStatus.mockResolvedValue({
      versions: { terms: 'v2', privacy: 'v1' },
      pending: ['terms'],
    });
    window.dispatchEvent(new Event('online'));
    await vi.waitFor(() => {
      expect(router.state.location.pathname).toBe('/consentimento');
    });
  });

  it('outro erro na verificação mostra mensagem acolhedora e "Tentar de novo"', async () => {
    fetchConsentStatus.mockRejectedValue({
      message: 'permission denied for table consents',
      code: '42501',
    });
    renderAt('/hoje');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Você não tem acesso a essa parte do app.',
    );
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });
});

describe('estrutura acessível', () => {
  it('as telas da usuária ficam dentro de uma região principal', async () => {
    renderAt('/evolucao');
    await screen.findByRole('heading', { level: 1, name: 'Evolução' });
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
