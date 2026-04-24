import { BrowserRouter, Routes, Route } from 'react-router-dom';

const Home = () => <div><h2>SkyNet - Home</h2><p>Bienvenido al dashboard.</p></div>;
const Login = () => <div><h2>SkyNet - Login</h2><p>Inicia sesión aquí.</p></div>;

export const AppRoutes = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<div>404 - No encontrado</div>} />
      </Routes>
    </BrowserRouter>
  );
};