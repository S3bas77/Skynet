import { Navigate, useLocation } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';
import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

export const ProtectedRoute = ({ children }: Props) => {
  const isAuthenticated = useAppSelector(
    (state) => state.auth.isAuthenticated
  );
  const location = useLocation();

  if (!isAuthenticated) {
    // Guarda la ruta original para redirigir después del login
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};