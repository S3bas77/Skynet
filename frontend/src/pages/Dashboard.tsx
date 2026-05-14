import { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout } from '../store/slices/authSlice';
import { authService } from '../services/auth.service';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useNavigate, useLocation } from 'react-router-dom';

// ── Mock data ────────────────────────────────────────────────────────────────

const recentLogs = [
  { id: 1, user: 'John Doe', action: 'Inicio de sesión' },
  { id: 2, user: 'Alice Smith', action: 'Inicio de sesión' },
  { id: 3, user: 'Bob Johnson', action: 'Inicio de sesión' },
  { id: 4, user: 'Carol Clark', action: 'Inicio de sesión' },
];

const recentUsers = [
  { id: 1, name: 'John Doe', email: 'john.doe@email.com', role: 'Administrador', active: true },
  { id: 2, name: 'Alice Smith', email: 'alice.smith@email.com', role: 'Administrador', active: true },
  { id: 3, name: 'Bob Johnson', email: 'bob.johnson@email.com', role: 'Estudiante', active: true },
  { id: 4, name: 'Carol Clark', email: 'carol.clark@email.com', role: 'Estudiante', active: true },
];

const navItems = [
  { label: 'Tablero', icon: '⊕', path: '/' },
  { label: 'Usuarios', icon: '👤', path: '/users' },
  { label: 'Grupos', icon: '👥', path: '/groups' },
  { label: 'Registros', icon: '🗒', path: '/audit-logs' },
];

// ── Stat card colors ─────────────────────────────────────────────────────────

const statCards = [
  { label: 'Usuarios', value: '133', from: '#6ea8fe', to: '#4361ee' },
  { label: 'Grupos', value: '137', from: '#c084fc', to: '#7c3aed' },
  { label: 'Logueados', value: '64', from: '#6ee7b7', to: '#059669' },
  { label: 'Registros', value: '5,268', from: '#fcd34d', to: '#d97706' },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

const useClock = () => {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
};

const fmt = (d: Date) =>
  d.toLocaleString('es-BO', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });

// ── Avatar placeholder ───────────────────────────────────────────────────────

const Avatar = ({ name, size = 32 }: { name: string; size?: number }) => {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      className="rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-semibold shrink-0"
    >
      {initials}
    </div>
  );
};

// ── Main component ────────────────────────────────────────────────────────────

const Dashboard = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const location = useLocation();
  const user = useAppSelector((state) => state.auth.user);
  const now = useClock();

  const handleLogout = () => {
    authService.logout();
    dispatch(logout());
  };

  return (
    <div className="min-h-screen bg-slate-100 flex" style={{ fontFamily: "'DM Sans', sans-serif" }}>

      {/* ── Sidebar ── */}
      <aside className="w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col py-6 px-4">
        {/* Logo */}
        <div className="flex items-center gap-2 px-2 mb-10">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-indigo-600 flex items-center justify-center">
            <span className="text-white text-xs font-bold">S</span>
          </div>
          <span className="text-lg font-bold text-slate-800">SkyNet</span>
        </div>

        {/* Nav */}
        <nav className="flex flex-col gap-1 flex-1">
          {navItems.map(({ label, icon, path }) => {
            const isActive = location.pathname === path;
            return (
              <button
                key={label}
                onClick={() => navigate(path)}
                className={[
                  'flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors text-left w-full',
                  isActive
                    ? 'bg-indigo-50 text-indigo-600'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700',
                ].join(' ')}
              >
                <span className="text-base">{icon}</span>
                {label}
              </button>
            );
          })}

          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:bg-red-50 hover:text-red-500 transition-colors text-left w-full mt-1"
          >
            <span className="text-base">⏻</span>
            Salir
          </button>
        </nav>

        {/* User footer */}
        <div className="flex items-center gap-3 px-2 pt-4 border-t border-slate-100">
          <Avatar name={user?.name ?? 'Usuario'} size={40} />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-800 truncate">{user?.name ?? 'Usuario'}</p>
            <p className="text-xs text-slate-400">Administrador</p>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Top bar */}
        <header className="bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Bienvenido nuevamente, {user?.name ?? 'Usuario'}
            </h2>
            <p className="text-sm text-slate-400">Aquí puedes ver el resumen del sistema.</p>
          </div>
          <div className="flex items-center gap-3">
            {['🔍', '🔔', '🔄'].map((icon, i) => (
              <button key={i} className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-sm transition-colors">
                {icon}
              </button>
            ))}
            <Avatar name={user?.name ?? 'Usuario'} size={36} />
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 px-8 py-6 space-y-6 overflow-auto">

          {/* Stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map(({ label, value, from, to }) => (
              <div
                key={label}
                style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
                className="rounded-2xl p-5 text-white shadow-sm"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm">👤</div>
                    <span className="text-sm font-medium opacity-90">{label}</span>
                  </div>
                  <span className="text-white/60 text-lg leading-none">−</span>
                </div>
                <p className="text-4xl font-bold tracking-tight">{value}</p>
              </div>
            ))}
          </div>

          {/* Info row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Servidor */}
            <Card padding="md">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-slate-400">≡</span>
                <h3 className="text-sm font-semibold text-slate-700">Servidor</h3>
              </div>
              <p className="text-sm text-indigo-500 font-medium mb-2">skynet.upb.edu</p>
              <div className="space-y-1 text-xs text-slate-500">
                <p>Apache</p>
                <p>PHP versión 7.4.33</p>
                <p>DB versión 5.5.68-MariaDB</p>
              </div>
            </Card>

            {/* Fecha y hora */}
            <Card padding="md">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-slate-400">📅</span>
                <h3 className="text-sm font-semibold text-slate-700">Fecha y Hora</h3>
              </div>
              <p className="text-sm font-mono text-slate-700 mb-3">[{fmt(now)}]</p>
              <div className="flex items-center gap-2 text-xs text-indigo-500 font-medium mb-1">
                <span className="w-2 h-2 rounded-full bg-green-400 inline-block animate-pulse" />
                Conectado desde
              </div>
              <p className="text-xs text-slate-400 font-mono">190.128.xxx.xxxx ████████</p>
            </Card>

            {/* Usuario */}
            <Card padding="md">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">👤</span>
                  <h3 className="text-sm font-semibold text-slate-700">Usuario</h3>
                </div>
                <Button variant="ghost" size="sm">+ Crear Usuario</Button>
              </div>
              <p className="text-sm font-semibold text-slate-800 mb-1">{user?.name ?? 'Usuario'}</p>
              <p className="text-xs text-slate-500 mb-2">Docente Administrador</p>
              <p className="text-xs text-indigo-500 cursor-pointer hover:underline">Bitácora de Cambios</p>
            </Card>
          </div>

          {/* Tables row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Últimos registros */}
            <Card padding="md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-slate-700">Últimos Registros</h3>
                <button className="text-xs text-slate-500 border border-slate-200 rounded-lg px-3 py-1 hover:bg-slate-50 transition-colors">
                  Ver todos ▾
                </button>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-100">
                    <th className="text-left pb-2 font-medium">Evento</th>
                    <th className="text-left pb-2 font-medium">Usuario</th>
                    <th className="text-left pb-2 font-medium">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {recentLogs.map(({ id, user: u, action }) => (
                    <tr key={id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5">
                        <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-400 text-sm">👤</div>
                      </td>
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <Avatar name={u} size={24} />
                          <span className="text-slate-700 font-medium">{u}</span>
                        </div>
                      </td>
                      <td className="py-2.5 text-slate-500">{action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {/* Paginación */}
              <div className="flex items-center justify-center gap-2 mt-4 text-xs text-slate-400">
                {['«', '‹', '1', '›', '»'].map((c, i) => (
                  <button key={i} className={`w-6 h-6 rounded flex items-center justify-center hover:bg-slate-100 transition-colors ${c === '1' ? 'bg-slate-100 text-slate-700 font-medium' : ''}`}>{c}</button>
                ))}
              </div>
            </Card>

            {/* Usuarios recientes */}
            <Card padding="md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-slate-700">Usuarios Recientes</h3>
                <Button size="sm">+ Crear Usuario</Button>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-100">
                    {['Nombre', 'Email', 'Rol', 'Estado'].map(h => (
                      <th key={h} className="text-left pb-2 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {recentUsers.map(({ id, name, email, role, active }) => (
                    <tr key={id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <Avatar name={name} size={24} />
                          <span className="text-slate-700 font-medium">{name}</span>
                        </div>
                      </td>
                      <td className="py-2.5 text-slate-400 truncate max-w-[100px]">{email}</td>
                      <td className="py-2.5 text-slate-500">{role}</td>
                      <td className="py-2.5">
                        <span className={`px-2 py-0.5 rounded-full font-medium ${active ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'}`}>
                          {active ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {/* Paginación */}
              <div className="flex items-center justify-end gap-2 mt-4 text-xs text-slate-400">
                {['‹', '›'].map((c, i) => (
                  <button key={i} className="w-6 h-6 rounded flex items-center justify-center hover:bg-slate-100 transition-colors">{c}</button>
                ))}
              </div>
            </Card>
          </div>

        </main>
      </div>
    </div>
  );
};

export default Dashboard;