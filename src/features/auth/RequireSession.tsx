import { Navigate, Outlet, useLocation } from 'react-router';
import { Skeleton } from '../../ui/Skeleton';
import { useAuth } from './AuthContext';

/** Telas que exigem conta: sem sessão, vai para /entrar lembrando de onde veio. */
export function RequireSession() {
  const auth = useAuth();
  const location = useLocation();
  if (auth.status === 'loading') {
    return (
      <div className="pt-16">
        <Skeleton label="Abrindo seu espaço" />
      </div>
    );
  }
  if (auth.status === 'signed_out') {
    return <Navigate to="/entrar" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}
