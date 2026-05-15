import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { UserStatusBadge } from '../../components/users/UserStatusBadge';
import type { User } from '../../types/user';
import { blockUser, deleteUser, getUserById, unblockUser } from '../../services/user.service';

const recentActivity = [
  { id: 1, date: 'Hoy, 09:18', action: 'Inicio de sesión', detail: 'Desde IP 190.128.x.x' },
  { id: 2, date: 'Ayer, 17:41', action: 'Cambio de rol', detail: 'Actualizado a Docente' },
  { id: 3, date: 'Ayer, 14:09', action: 'Actualización de email', detail: 'Correo modificado' },
  { id: 4, date: 'Hace 3 días', action: 'Bloqueo manual', detail: 'Bloqueado por seguridad' },
];

const statusLabel = (status: User['status']) => {
  switch (status) {
    case 'active':
      return 'Activo';
    case 'blocked':
      return 'Bloqueado';
    case 'deactivated':
      return 'Inactivo';
    case 'pending_deletion':
      return 'Pendiente de eliminación';
    default:
      return 'Desconocido';
  }
};

export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const isBlocked = user?.status === 'blocked';

  const loadUser = async () => {
    if (!id) return;

    try {
      setLoading(true);
      setError(null);
      const fetched = await getUserById(id);
      setUser(fetched);
    } catch {
      setError('No se pudo cargar el detalle del usuario.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
  }, [id]);

  const handleToggleBlock = async () => {
    if (!user || !id) return;

    try {
      setActionLoading(true);

      if (isBlocked) {
        await unblockUser(id);
      } else {
        await blockUser(id);
      }

      await loadUser();
    } catch {
      setError('No se pudo actualizar el estado del usuario.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !id) return;

    const confirmed = window.confirm(
      `¿Eliminar al usuario ${user.name}? Esta acción marcará la cuenta para eliminación.`
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);
      await deleteUser(id);
      navigate('/users');
    } catch {
      setError('No se pudo eliminar el usuario.');
    } finally {
      setActionLoading(false);
    }
  };

  const infoRows = useMemo(
    () => [
      { label: 'Nombre', value: user?.name ?? '—' },
      { label: 'Email', value: user?.email ?? '—' },
      { label: 'Rol', value: user?.role ?? '—' },
      { label: 'Estado', value: statusLabel(user?.status ?? 'active') },
      { label: 'Grupo', value: user?.group ?? 'Sin grupo asignado' },
    ],
    [user]
  );

  return (
    <DashboardLayout
      title="Detalle de usuario"
      subtitle="Visualiza la información completa y administra esta cuenta"
      actions={
        <Button variant="secondary" size="sm" onClick={() => navigate('/users')}>
          Volver a usuarios
        </Button>
      }
    >
      <div className="w-full space-y-6">
        {loading ? (
          <Card padding="md" className="border-slate-200">
            <p className="text-slate-600">Cargando detalle del usuario...</p>
          </Card>
        ) : error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {error}
          </div>
        ) : (
          <div className="space-y-6">
            <Card padding="lg" className="border-slate-200">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-sm font-medium uppercase tracking-[0.24em] text-indigo-600">
                    Perfil
                  </p>
                  <h1 className="mt-2 text-2xl font-semibold text-slate-900">{user?.name}</h1>
                  <p className="mt-1 text-sm text-slate-500">
                    Cuenta de usuario administrada dentro de SkyNet.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <UserStatusBadge status={user?.status ?? 'active'} />
                  <span className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
                    {user?.role}
                  </span>
                </div>
              </div>
            </Card>

            <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
              <Card padding="lg" className="border-slate-200">
                <div className="grid gap-4 sm:grid-cols-2">
                  {infoRows.map((row) => (
                    <div key={row.label} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                      <p className="text-xs uppercase tracking-[0.24em] text-slate-500">
                        {row.label}
                      </p>
                      <p className="mt-2 text-sm font-medium text-slate-900">{row.value}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 rounded-3xl border border-slate-200 bg-slate-50 p-5">
                  <p className="text-sm font-semibold text-slate-900">Notas</p>
                  <p className="mt-2 text-sm text-slate-600">
                    Esta pantalla muestra estado, roles y datos administrativos clave. Utiliza los
                    botones de acción para administrar el usuario.
                  </p>
                </div>
              </Card>

              <Card padding="lg" className="border-slate-200">
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Acciones</p>
                    <p className="text-sm text-slate-500">
                      Acciones rápidas para administrar este usuario.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <Button
                      variant="secondary"
                      size="sm"
                      fullWidth
                      onClick={() => navigate(`/users/${id}/edit`)}
                    >
                      Editar usuario
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      fullWidth
                      onClick={() => navigate('/force-change-password')}
                    >
                      Cambiar contraseña
                    </Button>

                    <Button
                      variant={isBlocked ? 'secondary' : 'ghost'}
                      size="sm"
                      fullWidth
                      onClick={handleToggleBlock}
                      disabled={actionLoading}
                    >
                      {isBlocked ? 'Desbloquear usuario' : 'Bloquear usuario'}
                    </Button>

                    <Button
                      variant="danger"
                      size="sm"
                      fullWidth
                      onClick={handleDelete}
                      disabled={actionLoading}
                    >
                      Eliminar usuario
                    </Button>
                  </div>
                </div>
              </Card>
            </div>

            <Card padding="lg" className="border-slate-200">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Actividad reciente</p>
                  <p className="text-sm text-slate-500">
                    Últimas acciones relacionadas a este usuario.
                  </p>
                </div>

                <Button variant="ghost" size="sm" onClick={loadUser}>
                  Refrescar
                </Button>
              </div>

              <div className="mt-5 space-y-3">
                {recentActivity.map((item) => (
                  <div key={item.id} className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm font-semibold text-slate-900">{item.action}</p>
                      <p className="text-xs text-slate-500">{item.date}</p>
                    </div>
                    <p className="mt-2 text-sm text-slate-500">{item.detail}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}