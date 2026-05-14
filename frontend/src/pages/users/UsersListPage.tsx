import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserTable } from '../../components/users/UserTable';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import type { User, UserRole, UserStatus } from '../../types/user';
import { getUsers } from '../../services/user.service';

export const UsersListPage: React.FC = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<UserRole | ''>('');
  const [filterStatus, setFilterStatus] = useState<UserStatus | ''>('');

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        const data = await getUsers();
        setUsers(data);
      } catch (err) {
        setError('No se pudo cargar la lista de usuarios. Inténtalo de nuevo.');
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const normalized = searchTerm.trim().toLowerCase();
      const matchesSearch =
        user.name.toLowerCase().includes(normalized) ||
        user.email.toLowerCase().includes(normalized);

      const matchesRole = filterRole === '' || user.role === filterRole;
      const matchesStatus = filterStatus === '' || user.status === filterStatus;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchTerm, filterRole, filterStatus]);

  const stats = useMemo(
    () => ({
      total: filteredUsers.length,
      active: filteredUsers.filter((item) => item.status === 'active').length,
      blocked: filteredUsers.filter((item) => item.status === 'blocked').length,
      deactivated: filteredUsers.filter((item) => item.status === 'deactivated').length,
    }),
    [filteredUsers]
  );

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
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Total usuarios</p>
            <p className="mt-4 text-3xl font-semibold text-slate-900">{stats.total}</p>
          </Card>
          <Card padding="md" className="border-slate-200">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Activos</p>
            <p className="mt-4 text-3xl font-semibold text-slate-900">{stats.active}</p>
          </Card>
          <Card padding="md" className="border-slate-200">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Bloqueados</p>
            <p className="mt-4 text-3xl font-semibold text-slate-900">{stats.blocked}</p>
          </Card>
          <Card padding="md" className="border-slate-200">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Inactivos</p>
            <p className="mt-4 text-3xl font-semibold text-slate-900">{stats.deactivated}</p>
          </Card>
        </div>

        <Card padding="lg" className="border-slate-200">
          <CardHeader
            title="Filtro rápido"
            subtitle="Busca y filtra usuarios por nombre, rol o estado de manera rápida."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearchTerm('');
                  setFilterRole('');
                  setFilterStatus('');
                }}
              >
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
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Rol</label>
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value as UserRole | '')}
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
                onChange={(e) => setFilterStatus(e.target.value as UserStatus | '')}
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
                <p className="text-sm text-slate-500">Mostrando {filteredUsers.length} usuarios</p>
              </div>
              <Button variant="primary" size="sm" onClick={() => navigate('/users/create')}>
                + Crear Usuario
              </Button>
            </div>
            <div className="p-6">
              <UserTable users={filteredUsers} />
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};
