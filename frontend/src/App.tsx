import { t } from './i18n';

export default function App() {
  return (
    <div>
      <h1>{t('auth.login')}</h1>
      <input placeholder={t('auth.username')} />
    </div>
  );
}
