import { Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';

const Home = () => (
  <div>
    <h2>SkyNet - Home</h2>
    <p>Bienvenido al dashboard.</p>
  </div>
);

const Login = () => (
  <div>
    <h2>SkyNet - Login</h2>
    <p>Inicia sesión aquí.</p>
  </div>
);

export const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        path="/" element={<ProtectedRoute><Home /></ProtectedRoute>}
      />

      <Route path="*" element={<div>404 - No encontrado</div>} />
    </Routes>
  );
};