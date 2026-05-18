import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import groupService from '../../services/group.service';
import { getUsers } from '../../services/user.service';
import type { Group, GroupMember } from '../../services/group.service';
import type { User } from '../../types/user';

export default function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [group, setGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [feedbackVariant, setFeedbackVariant] = useState<'success' | 'error' | null>(null);

  const loadGroup = async () => {
    if (!id) return;

    try {
      setLoading(true);
      setError(null);
      const fetched = await groupService.getGroupById(id);
      console.log('GroupDetailPage: loaded group', fetched);
      setGroup(fetched);
    } catch {
      setError('No se pudo cargar el detalle del grupo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGroup();
  }, [id]);

  useEffect(() => {
    if (searchTerm.trim().length < 3) {
      setSearchResults([]);
      setSearchError(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        setSearchLoading(true);
        setSearchError(null);
        const response = await getUsers({ search: searchTerm.trim(), limit: 8 });
        console.log('GroupDetailPage: search results', response.users);
        if (!controller.signal.aborted) {
          setSearchResults(response.users);
        }
      } catch {
        if (!controller.signal.aborted) {
          setSearchError('No se pudieron cargar usuarios. Intenta nuevamente.');
          setSearchResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearchLoading(false);
        }
      }
    }, 300);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [searchTerm]);

  const memberIds = useMemo(
    () => new Set(group?.members?.map((member) => member.userId) ?? []),
    [group?.members]
  );

  const availableSearchResults = useMemo(
    () => searchResults.filter((user) => !memberIds.has(user.id)),
    [searchResults, memberIds]
  );

  const formatDate = (value?: string) => {
    if (!value) return 'Fecha no disponible';
    return new Date(value).toLocaleDateString('es-PE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const getStatusLabel = () => {
    const status = (group as Group & { status?: string })?.status;
    if (!status) return 'Sin estado';
    if (status === 'active') return 'Activo';
    if (status === 'blocked') return 'Bloqueado';
    if (status === 'deactivated') return 'Inactivo';
    return status;
  };

  const handleDelete = async () => {
    if (!id || !group) return;

    const confirmed = window.confirm(
      `¿Eliminar el grupo ${group.name}? Esta acción no se puede deshacer.`
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);
      await groupService.deleteGroup(id);
      navigate('/groups');
    } catch {
      setError('No se pudo eliminar el grupo.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddMember = async (user: User) => {
    if (!id) return;
    if (!user.id) return;

    try {
      setActionLoading(true);
      setFeedbackMessage(null);
      console.log('GroupDetailPage: adding member', { groupId: id, user });
      await groupService.addMember(id, { userId: user.id });
      console.log('GroupDetailPage: add member request completed');
      await loadGroup();
      setSearchTerm('');
      setSearchResults([]);
      setFeedbackVariant('success');
      setFeedbackMessage(`Miembro ${user.name} agregado exitosamente.`);
    } catch (error) {
      console.error('GroupDetailPage: error adding member', error);
      setFeedbackVariant('error');
      setFeedbackMessage('No se pudo agregar al miembro. Intenta nuevamente.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveMember = async (member: GroupMember) => {
    if (!id) return;

    const memberName = member.user?.name || 'Usuario';
    const confirmed = window.confirm(
      `¿Remover a ${memberName} del grupo ${group?.name ?? 'actual'}?`
    );
    if (!confirmed) return;

    try {
      setActionLoading(true);
      setFeedbackMessage(null);
      await groupService.removeMember(id, member.userId);
      await loadGroup();
      setFeedbackVariant('success');
      setFeedbackMessage(`Miembro ${memberName} removido del grupo.`);
    } catch {
      setFeedbackVariant('error');
      setFeedbackMessage('No se pudo remover al miembro. Intenta nuevamente.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <DashboardLayout
      title="Detalle de grupo"
      subtitle="Revisa y administra el grupo y sus miembros"
      actions={
        <Button variant="secondary" size="sm" onClick={() => navigate('/groups')}>
          Volver a grupos
        </Button>
      }
    >
      <div className="w-full space-y-6">
        {loading ? (
          <Card padding="md" className="border-slate-200">
            <div className="space-y-4">
              <div className="h-5 w-1/3 rounded-full bg-slate-200" />
              <div className="h-4 w-full rounded-full bg-slate-200" />
              <div className="h-4 w-5/6 rounded-full bg-slate-200" />
            </div>
          </Card>
        ) : error ? (
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
            {error}
          </div>
        ) : !group ? (
          <Card padding="md" className="border-slate-200">
            <p className="text-slate-600">Grupo no encontrado.</p>
          </Card>
        ) : (
          <div className="space-y-6">
            <Card padding="lg" className="border-slate-200">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-sm font-medium uppercase tracking-[0.24em] text-sky-600">{group.name}</p>
                  <h1 className="mt-2 text-2xl font-semibold text-slate-900">Información del grupo</h1>
                  <p className="mt-1 text-sm text-slate-500">Detalles, creación y miembros del grupo.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => navigate(`/groups/${id}/edit`)}>
                    Editar grupo
                  </Button>
                  <Button variant="danger" size="sm" onClick={handleDelete} disabled={actionLoading} isLoading={actionLoading}>
                    Eliminar grupo
                  </Button>
                </div>
              </div>

              <div className="mt-6 grid gap-4 lg:grid-cols-3">
                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Miembros</p>
                  <p className="mt-2 text-xl font-semibold text-slate-900">{group.members?.length ?? 0}</p>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Creado</p>
                  <p className="mt-2 text-xl font-semibold text-slate-900">{formatDate(group.createdAt)}</p>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Estado</p>
                  <p className="mt-2 text-xl font-semibold text-slate-900">{getStatusLabel()}</p>
                </div>
              </div>
            </Card>

            {feedbackMessage ? (
              <div
                className={`rounded-3xl border px-4 py-3 text-sm ${
                  feedbackVariant === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
                }`}
              >
                {feedbackMessage}
              </div>
            ) : null}

            <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
              <Card padding="lg" className="border-slate-200">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Miembros</p>
                    <p className="text-sm text-slate-500">Lista de miembros activos del grupo.</p>
                  </div>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">
                    {group.members?.length ?? 0} miembros
                  </span>
                </div>

                <div className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                  {group.members && group.members.length > 0 ? (
                    <table className="min-w-full divide-y divide-slate-200">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                            Usuario
                          </th>
                          <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                            Email
                          </th>
                          <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                            Rol
                          </th>
                          <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                            Acción
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {group.members.map((member) => {
                          const displayName = member.user?.name || 'Usuario';
                          const displayEmail = member.user?.email || 'email@desconocido';
                          const getAvatarLabel = (name: string) =>
                            name
                              .split(' ')
                              .map((part) => part[0]?.toUpperCase())
                              .slice(0, 2)
                              .join('');

                          return (
                            <tr key={member.userId} className="transition hover:bg-slate-50">
                              <td className="whitespace-nowrap px-5 py-4">
                                <div className="flex items-center gap-3">
                                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-700">
                                    {getAvatarLabel(displayName)}
                                  </span>
                                  <div>
                                    <p className="text-sm font-semibold text-slate-900">{displayName}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">{displayEmail}</td>
                              <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500 capitalize">{member.role || 'Sin rol'}</td>
                              <td className="whitespace-nowrap px-5 py-4 text-right">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRemoveMember(member)}
                                  disabled={actionLoading}
                                >
                                  Quitar
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  ) : (
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
                      Aún no hay miembros agregados a este grupo.
                    </div>
                  )}
                </div>
              </Card>

              <Card padding="lg" className="border-slate-200">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Agregar miembro</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Busca un usuario por nombre o email y agréalo con un solo clic.
                  </p>
                </div>

                <div className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="member-search" className="mb-2 block text-sm font-medium text-slate-700">
                      Buscar usuario
                    </label>
                    <input
                      id="member-search"
                      type="text"
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      placeholder="Ej. maria.perez@upb.edu"
                      className="w-full rounded-3xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                    />
                  </div>

                  {searchLoading ? (
                    <div className="space-y-3">
                      {Array.from({ length: 3 }).map((_, index) => (
                        <div key={index} className="rounded-3xl border border-slate-200 bg-slate-50 p-4 animate-pulse" />
                      ))}
                    </div>
                  ) : searchError ? (
                    <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                      {searchError}
                    </div>
                  ) : searchTerm.trim().length < 3 ? (
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                      Escribe al menos 3 caracteres para buscar usuarios.
                    </div>
                  ) : availableSearchResults.length === 0 ? (
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                      No se encontraron usuarios disponibles para agregar.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {availableSearchResults.map((user) => (
                        <div key={user.id} className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                            <p className="text-sm text-slate-500">{user.email}</p>
                          </div>
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={() => handleAddMember(user)}
                            disabled={actionLoading}
                          >
                            Agregar
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
