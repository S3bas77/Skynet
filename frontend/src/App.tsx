import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './routes/AppRoutes';
import { t } from './i18n';

export default function App() {
  return (
    <BrowserRouter>
      <div className="p-4 space-y-4">
        
        {/* 🔤 TEST i18n */}
        <h1>{t('auth.login')}</h1>
        <p>{t('auth.username')}</p>
        <button>{t('common.save')}</button>

        {/* 🎨 TEST Tailwind */}
        <div className="bg-red-500 text-white p-4">
          TEST TAILWIND
        </div>

        {/* 🧭 TEST Router */}
        <AppRoutes />

      </div>
    </BrowserRouter>
  );
}