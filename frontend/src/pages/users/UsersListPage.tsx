import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserTable } from '../../components/users/UserTable';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import type { User, UserRole, UserStatus } from '../../types/user';
import { deleteUser, blockUser, unblockUser, getUsers } from '../../services/user.service';

const PAGE_SIZE = 10;

export const UsersListPage: React.FC = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<UserRole | ''>('');
  const [filterStatus, setFilterStatus] = useState<UserStatus | ''>('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getUsers({
        page,
        limit: PAGE_SIZE,
        search: searchTerm.trim() || undefined,
        role: filterRole || undefined,
        status: filterStatus || undefined,
      });

      setUsers(response.users);
      setPagination(response.pagination);
    } catch (err) {
      setError('No se pudo cargar la lista de usuarios. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [page, searchTerm, filterRole, filterStatus]);

  const resetFilters = () => {
    setSearchTerm('');
    setFilterRole('');
    setFilterStatus('');
    setPage(1);
  };

  const stats = useMemo(
    () => ({
      total: pagination.total,
      active: users.filter((item) => item.status === 'active').length,
      blocked: users.filter((item) => item.status === 'blocked').length,
      deactivated: users.filter((item) => item.status === 'deactivated').length,
    }),
    [users, pagination.total]
  );

  const handleDelete = async (user: User) => {
    const confirmed = window.confirm(`¿Eliminar al usuario ${user.name}? Esta acción no se puede deshacer.`);
    if (!confirmed) {
      return;
    }

    try {
      await deleteUser(user.id);
      await fetchUsers();
    } catch (err) {
      setError('No se pudo eliminar el usuario. Intenta de nuevo.');
    }
  };

  const handleToggleBlock = async (user: User) => {
    try {
      if (user.status === 'blocked') {
        await unblockUser(user.id);
      } else {
        await blockUser(user.id);
      }
      await fetchUsers();
    } catch (err) {
      setError('No se pudo cambiar el estado. Intenta de nuevo.');
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPage(newPage);
    }
  };

  return (
    <DashboardLayout
      title="Administración de Usuarios"
      subtitle="Gestiona los usuarios del sistema SkyNet"
      actions={
        <Button variant="primary" size="sm" onClick={() => navigate('/users/create')}>
          + Nuevo Usuario
        </Button>
      }
    >
      <div className="w-full space-y-6">
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-4">
          <Card padding="md" className="border-slate-200">
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-500">Total usuarios</p>
            <p className="mt-3 text-2xl font-semibold text-slate-900">{stats.total}</p>
          </Card>
          <Card padding="md" className="border-slate-200">
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-500">Activos</p>
            <p className="mt-3 text-2xl font-semibold text-slate-900">{stats.active}</p>
          </Card>
          <Card padding="md" className="border-slate-200">
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-500">Bloqueados</p>
            <p className="mt-3 text-2xl font-semibold text-slate-900">{stats.blocked}</p>
          </Card>
          <Card padding="md" className="border-slate-200">
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-500">Inactivos</p>
            <p className="mt-3 text-2xl font-semibold text-slate-900">{stats.deactivated}</p>
          </Card>
        </div>

        <Card padding="lg" className="border-slate-200">
          <CardHeader
            title="Filtro rápido"
            subtitle="Busca y filtra usuarios por nombre, rol o estado de manera rápida."
            action={
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                Limpiar
              </Button>
            }
          />

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Buscar</label>
              <input
                type="text"
                placeholder="Buscar por nombre o email"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Rol</label>
              <select
                value={filterRole}
                onChange={(e) => {
                  setFilterRole(e.target.value as UserRole | '');
                  setPage(1);
                }}
                className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              >
                <option value="">Todos los Roles</option>
                <option value="admin">Administrador</option>
                <option value="teacher">Docente</option>
                <option value="student">Estudiante</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Estado</label>
              <select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value as UserStatus | '');
                  setPage(1);
                }}
                className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              >
                <option value="">Todos los Estados</option>
                <option value="active">Activo</option>
                <option value="deactivated">Inactivo</option>
                <option value="blocked">Bloqueado</option>
                <option value="pending_deletion">Pendiente de eliminación</option>
              </select>
            </div>
          </div>
        </Card>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-sky-600" />
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div>
        ) : (
          <Card padding="none" className="overflow-hidden border-slate-200">
            <div className="flex flex-col gap-4 border-b border-slate-200 bg-slate-50 px-6 py-5 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900">Usuarios</p>
                <p className="text-sm text-slate-500">Página {pagination.page} de {pagination.totalPages} — {pagination.total} usuarios</p>
              </div>
              <Button variant="primary" size="sm" onClick={() => navigate('/users/create')}>
                + Crear Usuario
              </Button>
            </div>
            <div className="p-6">
              <UserTable
                users={users}
                onView={(user) => navigate(`/users/${user.id}`)}
                onEdit={(user) => navigate(`/users/${user.id}/edit`)}
                onToggleBlock={handleToggleBlock}
                onDelete={handleDelete}
              />
            </div>
            {pagination.totalPages > 1 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
                <p className="text-sm text-slate-500">Página {pagination.page} de {pagination.totalPages}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="ghost" size="sm" className="px-3 py-1" disabled={pagination.page <= 1} onClick={() => handlePageChange(pagination.page - 1)}>
                    Anterior
                  </Button>
                  <Button variant="ghost" size="sm" className="px-3 py-1" disabled={pagination.page >= pagination.totalPages} onClick={() => handlePageChange(pagination.page + 1)}>
                    Siguiente
                  </Button>
                </div>
              </div>
            ) : null}
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};
