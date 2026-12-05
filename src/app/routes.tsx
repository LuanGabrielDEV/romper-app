import { Navigate, type RouteObject } from 'react-router';
import { EvolutionPage } from '../features/evolution/EvolutionPage';
import { JournalPage } from '../features/journal/JournalPage';
import { SignInPage } from '../features/auth/SignInPage';
import { TodayPage } from '../features/today/TodayPage';
import { TracksPage } from '../features/tracks/TracksPage';
import { AppShell } from './AppShell';
import { NotFoundPage } from './NotFoundPage';

const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/dev/ui',
        lazy: async () => ({ Component: (await import('../features/dev/UiGallery')).default }),
      },
    ]
  : [];

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/hoje" replace /> },
      { path: 'hoje', element: <TodayPage /> },
      { path: 'trilhas', element: <TracksPage /> },
      { path: 'diario', element: <JournalPage /> },
      { path: 'evolucao', element: <EvolutionPage /> },
      { path: 'entrar', element: <SignInPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    // Carregado sob demanda (S4-01): o código do admin não entra no pacote principal
    path: '/admin/*',
    lazy: async () => ({ Component: (await import('../features/admin/AdminPage')).AdminPage }),
  },
  ...devRoutes,
];
