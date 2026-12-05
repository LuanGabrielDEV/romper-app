import { NotebookPen, Route as RouteIcon, Sprout, Sun, type LucideIcon } from 'lucide-react';
import { NavLink, useLocation } from 'react-router';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

// DS §2.7 (ícones) e §4.6 (barra inferior). O Clube entra aqui na Fase 2.
const ITEMS: readonly NavItem[] = [
  { to: '/hoje', label: 'Hoje', icon: Sun },
  { to: '/trilhas', label: 'Trilhas', icon: RouteIcon },
  { to: '/diario', label: 'Diário', icon: NotebookPen },
  { to: '/evolucao', label: 'Evolução', icon: Sprout },
];

function scrollToTop() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}

export function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-(--z-nav) border-t border-hairline bg-(--c-nav-bg) pt-1 pb-safe backdrop-blur-(--c-nav-blur)"
    >
      <ul className="mx-auto grid max-w-app grid-cols-4 px-gutter">
        {ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              onClick={() => {
                // Tocar no item ativo volta ao topo da tela (DS §4.6)
                if (pathname === to) scrollToTop();
              }}
              className={({ isActive }) =>
                `tap focus-ring flex flex-col items-center justify-center gap-1 rounded-md py-1 text-xs ${
                  isActive ? 'font-bold text-(--c-nav-fg-active)' : 'text-muted'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-pill ${isActive ? 'bg-(--c-nav-indicator-bg)' : 'bg-transparent'}`}
                  />
                  <Icon aria-hidden="true" size={22} strokeWidth={1.75} />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
