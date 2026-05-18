import React, { useEffect, useMemo, useState } from 'react';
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
  const [searchTerm, setSearchTerm] = useState('');
  const [deletingGroupId, setDeletingGroupId] = useState<string | null>(null);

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

  const filteredGroups = useMemo(() => {
    const filter = searchTerm.trim().toLowerCase();
    if (!filter) {
      return groups;
    }

    return groups.filter((group) => {
      return (
        group.name.toLowerCase().includes(filter) ||
        group.description?.toLowerCase().includes(filter)
      );
    });
  }, [groups, searchTerm]);

  const getMembersCount = (group: Group) => group.members?.length ?? 0;

  const formatDate = (value?: string) => {
    if (!value) {
      return 'Fecha no disponible';
    }

    return new Date(value).toLocaleDateString('es-PE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const getAvatarLabel = (name: string) => {
    const safeName = name || 'Usuario';
    return (
      safeName
        .split(' ')
        .map((part) => part[0]?.toUpperCase())
        .slice(0, 2)
        .join('') || 'GR'
    );
  };

  const handleDeleteGroup = async (group: Group) => {
    const confirmed = window.confirm(
      `¿Eliminar el grupo ${group.name}? Esta acción no se puede deshacer.`
    );
    if (!confirmed) return;

    try {
      setDeletingGroupId(group.id);
      await groupService.deleteGroup(group.id);
      await fetchGroups();
    } catch {
      setError('No se pudo eliminar el grupo. Intenta nuevamente.');
    } finally {
      setDeletingGroupId(null);
    }
  };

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
        <div className="grid gap-4 xl:grid-cols-[1.6fr_1.2fr]">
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
        </div>

        <Card padding="lg" className="border-slate-200">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">Lista de grupos</p>
              <p className="text-sm text-slate-500">Busca, revisa y administra los grupos activos.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative w-full min-w-[220px] sm:w-[320px]">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Buscar grupo..."
                  className="w-full rounded-2xl border border-slate-300 bg-white px-10 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </div>
              <Button variant="secondary" size="sm" onClick={() => setSearchTerm('')}>
                Limpiar
              </Button>
            </div>
          </div>
        </Card>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="animate-pulse rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-5 h-4 w-3/4 rounded-full bg-slate-200" />
                <div className="mb-4 h-3 w-1/2 rounded-full bg-slate-200" />
                <div className="mb-5 h-3 rounded-full bg-slate-200" />
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-slate-200" />
                  <div className="h-8 w-8 rounded-full bg-slate-200" />
                  <div className="h-8 w-8 rounded-full bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
            {error}
          </div>
        ) : filteredGroups.length === 0 ? (
          <Card padding="lg" className="border-slate-200 text-center">
            <p className="mb-3 text-lg font-semibold text-slate-900">No encontramos grupos</p>
            <p className="mb-5 text-sm text-slate-500">Prueba con otro término o crea un nuevo grupo.</p>
            <Button variant="primary" size="sm" onClick={() => navigate('/groups/create')}>
              Crear grupo
            </Button>
          </Card>
        ) : (
          <div className="grid gap-4 xl:grid-cols-3">
            {filteredGroups.map((group) => {
              const membersCount = getMembersCount(group);
              return (
                <Card key={group.id} padding="none" className="border-slate-200 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-3.5 w-3.5 rounded-full bg-sky-500" />
                      <h2 className="text-sm font-semibold text-slate-900">{group.name}</h2>
                      <span className="ml-auto rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-600">
                        {group.createdAt ? formatDate(group.createdAt) : 'Sin fecha'}
                      </span>
                    </div>
                  </div>
                  <div className="px-5 py-5">
                    <p className="mb-4 min-h-[3rem] text-sm leading-6 text-slate-600">{group.description || 'Sin descripción registrada'}</p>
                    <div className="mb-4 flex items-center justify-between rounded-3xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                      <span>Miembros</span>
                      <span className="font-semibold text-slate-900">{membersCount}</span>
                    </div>
                    <div className="mb-5 flex -space-x-2">
                      {(group.members ?? []).slice(0, 4).map((member) => {
                        const displayName = member.user?.name || 'Usuario';
                        return (
                          <div
                            key={member.userId}
                            className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-slate-100 text-[11px] font-semibold text-slate-700 shadow-sm"
                          >
                            {getAvatarLabel(displayName)}
                          </div>
                        );
                      })}
                      {membersCount > 4 ? (
                        <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-slate-100 text-[11px] font-semibold text-slate-700 shadow-sm">
                          +{membersCount - 4}
                        </div>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        className="flex-1 min-w-[100px]"
                        onClick={() => navigate(`/groups/${group.id}/edit`)}
                      >
                        Editar
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="flex-1 min-w-[100px]"
                        onClick={() => navigate(`/groups/${group.id}`)}
                      >
                        Ver
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        className="flex-1 min-w-[100px]"
                        onClick={() => handleDeleteGroup(group)}
                        disabled={deletingGroupId === group.id}
                        isLoading={deletingGroupId === group.id}
                      >
                        Eliminar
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
