import { Navigate, type RouteObject } from 'react-router';
import { ConsentPage } from '../features/auth/ConsentPage';
import { LegalPage } from '../features/auth/LegalPage';
import { NewPasswordPage } from '../features/auth/NewPasswordPage';
import { RequireConsent } from '../features/auth/RequireConsent';
import { RequireSession } from '../features/auth/RequireSession';
import { ResetPasswordPage } from '../features/auth/ResetPasswordPage';
import { SignInPage } from '../features/auth/SignInPage';
import { SignUpPage } from '../features/auth/SignUpPage';
import { EvolutionPage } from '../features/evolution/EvolutionPage';
import { JournalPage } from '../features/journal/JournalPage';
import { OnboardingPage } from '../features/onboarding/OnboardingPage';
import { SettingsPage } from '../features/settings/SettingsPage';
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
      // Públicas
      { path: 'entrar', element: <SignInPage /> },
      { path: 'cadastro', element: <SignUpPage /> },
      { path: 'recuperar-senha', element: <ResetPasswordPage /> },
      { path: 'termos', element: <LegalPage kind="terms" /> },
      { path: 'privacidade', element: <LegalPage kind="privacy" /> },
      // Exigem conta
      {
        element: <RequireSession />,
        children: [
          { path: 'nova-senha', element: <NewPasswordPage /> },
          { path: 'consentimento', element: <ConsentPage /> },
          // Exigem conta + aceite da versão vigente dos termos e da política (RN-12)
          {
            element: <RequireConsent />,
            children: [
              { path: 'hoje', element: <TodayPage /> },
              { path: 'onboarding', element: <OnboardingPage /> },
              { path: 'trilhas', element: <TracksPage /> },
              { path: 'diario', element: <JournalPage /> },
              { path: 'evolucao', element: <EvolutionPage /> },
              { path: 'configuracoes', element: <SettingsPage /> },
            ],
          },
        ],
      },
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
