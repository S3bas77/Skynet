import type { FC } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { logout } from '../../store/slices/authSlice';
import { authService } from '../../services/auth.service';
import { Button } from '../ui/Button';

const navItems = [
  { label: 'Tablero', path: '/', icon: '🏠' },
  { label: 'Usuarios', path: '/users', icon: '👤' },
  { label: 'Grupos', path: '/groups', icon: '👥' },
  { label: 'Auditoría', path: '/audit-logs', icon: '📋' },
];

const avatarLetters = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export const Sidebar: FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  const handleLogout = () => {
    authService.logout();
    dispatch(logout());
    navigate('/login');
  };

  return (
    <aside className="w-60 min-w-[16rem] shrink-0 bg-white border-r border-slate-200 px-3 py-5 hidden md:flex md:flex-col">
      <div className="flex items-center gap-3 px-2 mb-8">
        <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-500 flex items-center justify-center text-white text-sm font-semibold">
          S
        </div>
        <div>
          <p className="text-base font-semibold text-slate-900">SkyNet</p>
          <p className="text-[11px] text-slate-500">Panel administrativo</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1.5">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-sky-50 text-sky-700 ring-1 ring-sky-100'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="text-sm">{item.icon}</span>
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="mt-6 flex-1 border-t border-slate-200 pt-5">
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-100 text-sky-700 font-semibold text-sm">
            {avatarLetters(user?.name ?? 'US')}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{user?.name ?? 'Usuario'}</p>
            <p className="text-[11px] text-slate-500">Administrador</p>
          </div>
        </div>
        <div className="mt-5 px-2">
          <Button variant="ghost" size="sm" className="w-full justify-start rounded-2xl text-slate-600 hover:bg-slate-100" onClick={handleLogout}>
            ⏻ Salir
          </Button>
        </div>
      </div>
    </aside>
  );
};
