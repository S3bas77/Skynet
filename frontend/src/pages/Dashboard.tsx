import { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout } from '../store/slices/authSlice';
import { authService } from '../services/auth.service';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';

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

const statCards = [
  { label: 'Usuarios', value: '133', from: '#6ea8fe', to: '#4361ee' },
  { label: 'Grupos', value: '137', from: '#c084fc', to: '#7c3aed' },
  { label: 'Logueados', value: '64', from: '#6ee7b7', to: '#059669' },
  { label: 'Registros', value: '5,268', from: '#fcd34d', to: '#d97706' },
];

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
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

const Avatar = ({ name, size = 32 }: { name: string; size?: number }) => {
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <div
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      className="rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-semibold shrink-0"
    >
      {initials}
    </div>
  );
};

const Dashboard = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const now = useClock();

  const handleLogout = () => {
    authService.logout();
    dispatch(logout());
    navigate('/login');
  };

  return (
    <DashboardLayout
      title="Tablero"
      subtitle="Resumen del sistema SkyNet"
      actions={
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => navigate('/users/create')}>
            + Usuario
          </Button>
          <Button variant="danger" size="sm" onClick={handleLogout}>
            Salir
          </Button>
        </div>
      }
    >
      <div className="w-full space-y-6">
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-4">
          {statCards.map(({ label, value }) => (
            <Card key={label} padding="md" className="border-slate-200">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.24em] text-slate-500">{label}</p>
                  <p className="mt-3 text-2xl font-semibold text-slate-900">{value}</p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-base text-slate-700">{label.charAt(0)}</div>
              </div>
            </Card>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card padding="md" className="border-slate-200">
            <div className="flex items-center gap-2 mb-3 text-slate-700">
              <span>≡</span>
              <h3 className="text-sm font-semibold">Servidor</h3>
            </div>
            <p className="text-sm text-indigo-500 font-medium mb-2">skynet.upb.edu</p>
            <div className="space-y-1 text-[12px] text-slate-500">
              <p>Apache</p>
              <p>PHP versión 7.4.33</p>
              <p>DB versión 5.5.68-MariaDB</p>
            </div>
          </Card>
          <Card padding="md" className="border-slate-200">
            <div className="flex items-center gap-2 mb-3 text-slate-700">
              <span>📅</span>
              <h3 className="text-sm font-semibold">Fecha y Hora</h3>
            </div>
            <p className="text-sm font-mono text-slate-700 mb-3">[{fmt(now)}]</p>
            <div className="flex items-center gap-2 text-xs text-indigo-500 font-medium mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
              Conectado desde
            </div>
            <p className="text-[11px] text-slate-400 font-mono">190.128.xxx.xxxx ████████</p>
          </Card>
          <Card padding="md" className="border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-slate-700">
                <span>👤</span>
                <h3 className="text-sm font-semibold">Usuario</h3>
              </div>
              <Button variant="ghost" size="sm">+ Crear Usuario</Button>
            </div>
            <p className="text-sm font-semibold text-slate-900 mb-1">{user?.name ?? 'Usuario'}</p>
            <p className="text-xs text-slate-500 mb-2">Docente Administrador</p>
            <p className="text-xs text-indigo-500 hover:underline">Bitácora de Cambios</p>
          </Card>
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
          <Card padding="md" className="border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">Últimos Registros</p>
              </div>
              <button className="text-xs text-slate-500 border border-slate-200 rounded-lg px-3 py-1 hover:bg-slate-50 transition-colors">
                Ver todos ▾
              </button>
            </div>
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-slate-500 uppercase text-[11px] tracking-[0.12em] border-b border-slate-100">
                  <th className="text-left pb-2 font-semibold">Evento</th>
                  <th className="text-left pb-2 font-semibold">Usuario</th>
                  <th className="text-left pb-2 font-semibold">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentLogs.map(({ id, user: u, action }) => (
                  <tr key={id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-500 text-sm">👤</div>
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <Avatar name={u} size={24} />
                        <span className="text-slate-700 font-medium">{u}</span>
                      </div>
                    </td>
                    <td className="py-3 text-slate-500">{action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-center gap-2 mt-4 text-xs text-slate-400">
              {['«', '‹', '1', '›', '»'].map((c, idx) => (
                <button key={idx} className={`w-8 h-8 rounded-lg transition-colors ${c === '1' ? 'bg-slate-100 text-slate-700 font-semibold' : 'hover:bg-slate-50'}`}>
                  {c}
                </button>
              ))}
            </div>
          </Card>

          <Card padding="md" className="border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">Usuarios Recientes</p>
              </div>
              <Button size="sm">+ Crear Usuario</Button>
            </div>
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-slate-500 uppercase text-[11px] tracking-[0.12em] border-b border-slate-100">
                  {['Nombre', 'Email', 'Rol', 'Estado'].map((header) => (
                    <th key={header} className="text-left pb-2 font-semibold">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentUsers.map(({ id, name, email, role, active }) => (
                  <tr key={id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <Avatar name={name} size={24} />
                        <span className="text-slate-700 font-medium">{name}</span>
                      </div>
                    </td>
                    <td className="py-3 text-slate-400 truncate max-w-[100px]">{email}</td>
                    <td className="py-3 text-slate-500">{role}</td>
                    <td className="py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                        {active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-end gap-2 mt-4 text-xs text-slate-400">
              {['‹', '›'].map((c, idx) => (
                <button key={idx} className="w-8 h-8 rounded-lg hover:bg-slate-50 transition-colors">{c}</button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
