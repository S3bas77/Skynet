import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './routes/AppRoutes';
import { t } from './i18n';

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-container">
        {/* Ejemplo de uso de i18n */}
        <h1>{t('auth.login')}</h1>

        {/* Rutas de la app */}
        <AppRoutes />
      </div>
    </BrowserRouter>
  );
}