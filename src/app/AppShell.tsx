import { Outlet, useLocation } from 'react-router';
import { BottomNav } from './BottomNav';
import { isNavVisible } from './navigation';

/** Moldura das telas da usuária: coluna de 480 px, safe areas e barra inferior quando cabe. */
export function AppShell() {
  const { pathname } = useLocation();
  const showNav = isNavVisible(pathname);
  return (
    <>
      <main
        className={`mx-auto min-h-dvh max-w-app px-gutter pt-safe ${showNav ? 'pb-nav' : 'pb-safe'}`}
      >
        <Outlet />
      </main>
      {showNav && <BottomNav />}
    </>
  );
}
