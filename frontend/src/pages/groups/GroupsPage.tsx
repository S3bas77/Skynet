import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import groupService from '../../services/group.service';
import type { Group } from '../../services/group.service';

const GroupsPage: React.FC = () => {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGroups = async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await groupService.getGroups();
      setGroups(data);
    } catch (err) {
      setError('No se pudo cargar los grupos. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  const getStatusLabel = (group: Group) => {
    const status = (group as Group & { status?: string }).status;
    if (!status) return 'Sin estado';

    switch (status) {
      case 'active':
        return 'Activo';
      case 'blocked':
        return 'Bloqueado';
      case 'deactivated':
        return 'Inactivo';
      default:
        return status;
    }
  };

  const getStatusStyle = (status?: string) => {
    switch (status) {
      case 'active':
        return 'bg-emerald-100 text-emerald-700';
      case 'blocked':
        return 'bg-rose-100 text-rose-700';
      case 'deactivated':
        return 'bg-slate-100 text-slate-700';
      default:
        return 'bg-slate-100 text-slate-600';
    }
  };

  const getMembersCount = (group: Group) => group.members?.length ?? 0;

  const getAvatarLabel = (name: string) =>
    name
      .split(' ')
      .map((part) => part[0]?.toUpperCase())
      .slice(0, 2)
      .join('') || 'GR';

  return (
    <DashboardLayout
      title="Administración de Grupos"
      subtitle="Gestiona grupos y membresías del dashboard"
      actions={
        <Button variant="primary" size="sm" onClick={() => navigate('/groups/create')}>
          + Crear grupo
        </Button>
      }
    >
      <div className="w-full space-y-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Card padding="md" className="border-slate-200">
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-500">Grupos registrados</p>
            <p className="mt-3 text-3xl font-semibold text-slate-900">{groups.length}</p>
          </Card>
          <Card padding="md" className="border-slate-200">
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-500">Miembros totales</p>
            <p className="mt-3 text-3xl font-semibold text-slate-900">
              {groups.reduce((total, group) => total + getMembersCount(group), 0)}
            </p>
          </Card>
          <Card padding="md" className="border-slate-200">
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-500">Acciones rápidas</p>
            <Button variant="secondary" size="sm" className="mt-4" onClick={() => navigate('/groups/create')}>
              + Crear grupo
            </Button>
          </Card>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-sky-600" />
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
            {error}
          </div>
        ) : groups.length === 0 ? (
          <Card padding="lg" className="border-slate-200 text-center">
            <div className="mb-4 text-lg font-semibold text-slate-900">No hay grupos registrados</div>
            <p className="mb-6 text-sm text-slate-500">Crea un grupo para comenzar a agrupar usuarios y permisos.</p>
            <Button variant="primary" size="sm" onClick={() => navigate('/groups/create')}>
              Crear grupo
            </Button>
          </Card>
        ) : (
          <div className="grid gap-4 xl:grid-cols-3">
            {groups.map((group) => {
              const status = (group as Group & { status?: string }).status;
              return (
                <Card key={group.id} padding="none" className="border-slate-200">
                  <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-2.5 w-2.5 rounded-full bg-sky-500" />
                      <div className="text-sm font-semibold text-slate-900">{group.name}</div>
                      <span
                        className={`ml-auto rounded-full px-2.5 py-1 text-[11px] font-semibold ${getStatusStyle(status)}`}
                      >
                        {getStatusLabel(group)}
                      </span>
                    </div>
                  </div>
                  <div className="px-5 py-4">
                    <p className="mb-3 text-sm text-slate-500 min-h-[3rem]">{group.description || 'Sin descripción'}</p>
                    <div className="mb-4 flex items-center justify-between text-[12px] text-slate-500">
                      <span>Miembros</span>
                      <span className="font-semibold text-slate-900">{getMembersCount(group)}</span>
                    </div>
                    <div className="mb-4 flex -space-x-2">
                      {(group.members ?? []).slice(0, 4).map((member) => (
                        <div
                          key={member.id}
                          className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-slate-100 text-[10px] font-semibold text-slate-700"
                        >
                          {getAvatarLabel(member.name)}
                        </div>
                      ))}
                      {getMembersCount(group) > 4 ? (
                        <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-slate-100 text-[10px] font-semibold text-slate-700">
                          +{getMembersCount(group) - 4}
                        </div>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="secondary" size="sm" className="flex-1 min-w-[110px]" onClick={() => navigate(`/groups/${group.id}/edit`)}>
                        Editar
                      </Button>
                      <Button variant="ghost" size="sm" className="flex-1 min-w-[110px]" onClick={() => navigate(`/groups/${group.id}/edit`)}>
                        Ver
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default GroupsPage;
