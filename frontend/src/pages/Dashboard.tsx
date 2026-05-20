import { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout } from '../store/slices/authSlice';
import { authService } from '../services/auth.service';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { dashboardService, type DashboardResponse } from '../services/dashboard.service';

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

const maskIp = (ip?: string | null) => {
  if (!ip) {
    return 'IP no disponible';
  }

  const parts = ip.split('.');

  if (parts.length !== 4) {
    return ip;
  }

  return `${parts[0]}.${parts[1]}.xxx.xxxx`;
};
  
const Dashboard = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const now = useClock();

  const [dashboardData, setDashboardData] =
  useState<DashboardResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const statCards = [
  {
    label: 'Usuarios',
    value: dashboardData?.total_users === 0
    ? 'Sin usuarios'
    : dashboardData?.total_users ?? 0,
    route: '/users',
  },
  {
    label: 'Grupos',
    value: dashboardData?.total_groups === 0
    ? 'Sin grupos'
    : dashboardData?.total_groups ?? 0,
    route: '/groups',
  },
  {
    label: 'Logueados',
    value: dashboardData?.active_users === 0
    ? 'Sin activos'
    : dashboardData?.active_users ?? 0,
  },
  {
    label: 'Registros',
    value: dashboardData?.process_count === 0
      ? 'Sin registros'
      : dashboardData?.process_count ?? 'Sin registros',
  }
];

  const handleLogout = () => {
    authService.logout();
    dispatch(logout());
    navigate('/login');
  };

const fetchDashboard = async () => {
  try {
    setLoading(true);

    const data = await dashboardService.getDashboard();

    setDashboardData(data);
  } catch (error) {
    console.error(error);
    setError('Error al cargar dashboard');
  } finally {
    setLoading(false);
  }
};

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <DashboardLayout
        title="Tablero"
        subtitle="Cargando dashboard..."
      >
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card
              key={i}
              padding="md"
              className="h-32 animate-pulse bg-slate-100"
            >
              <div />
            </Card>
          ))}
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout
        title="Tablero"
        subtitle="Error"
      >
        <Card padding="md" className="border-red-200 bg-red-50">
          <p className="text-red-600 font-medium">
            {error}
          </p>

          <Button
            className="mt-4"
            onClick={fetchDashboard}
          >
            Reintentar
          </Button>
        </Card>
      </DashboardLayout>
    );
  }
  
  return (
    <DashboardLayout
      title="Tablero"
      subtitle="Resumen del sistema SkyNet"
      actions={
        <div className="flex items-center gap-2">
          <Button variant="danger" size="sm" onClick={handleLogout}>
            Salir
          </Button>
        </div>
      }
    >
      <div className="w-full space-y-6">
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-4">
          {statCards.map(({ label, value, route }) => (
            <Card
              key={label}
              padding="md"
              onClick={() => route && navigate(route)}
              className="
                border-slate-200
                cursor-pointer
                transition
                hover:-translate-y-1
                hover:shadow-md
                hover:border-indigo-300
              "
            >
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

            <div className="space-y-2 text-[12px] text-slate-500">
              <p>
                Estado:
                <span className="ml-1 font-medium text-slate-700">
                  {dashboardData?.server_status ?? 'offline'}
                </span>
              </p>

              <p>
                RAM usada:
                <span className="ml-1 font-medium text-slate-700">
                  {dashboardData?.ram_used_percent ?? 0}%
                </span>
              </p>

              <p>
                Swap usada:
                <span className="ml-1 font-medium text-slate-700">
                  {dashboardData?.swap_used_percent ?? 0}%
                </span>
              </p>

              <p>
                Disco usado:
                <span className="ml-1 font-medium text-slate-700">
                  {dashboardData?.disk_used_percent ?? 0}%
                </span>
              </p>

              <p>
                Sistemas montados:
                <span className="ml-1 font-medium text-slate-700">
                  {dashboardData?.mounted_filesystems_count ?? 0}
                </span>
              </p>

              <p>
                Última captura:
                <span className="ml-1 font-medium text-slate-700">
                  {dashboardData?.captured_at ?? 'No disponible'}
                </span>
              </p>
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
            <p className="text-[11px] text-slate-400 font-mono">{maskIp(dashboardData?.client_ip)}</p>
          </Card>
          <Card padding="md" className="border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-slate-700">
                <span>👤</span>
                <h3 className="text-sm font-semibold">Usuario</h3>
              </div>
            </div>
            <p className="text-sm font-semibold text-slate-900 mb-1">
              {user?.name ?? user?.email ?? 'Usuario'}
            </p>
            <p className="text-xs text-slate-500 mb-2">
              {user?.role ?? 'Sin rol'}
            </p>
            <p className="text-xs text-indigo-500 hover:underline cursor-pointer">
              Bitácora de Cambios
            </p>
          </Card>
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
