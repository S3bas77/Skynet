import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import groupService from '../../services/group.service';
import type { Group, GroupMember } from '../../services/group.service';

export default function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [group, setGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [memberId, setMemberId] = useState('');
  const [memberError, setMemberError] = useState<string | null>(null);

  const loadGroup = async () => {
    if (!id) return;

    try {
      setLoading(true);
      setError(null);
      const fetched = await groupService.getGroupById(id);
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

  const handleAddMember = async () => {
    if (!id) return;
    if (!memberId.trim()) {
      setMemberError('Ingresa el ID del usuario.');
      return;
    }

    try {
      setActionLoading(true);
      setMemberError(null);
      await groupService.addMember(id, { userId: memberId.trim() });
      setMemberId('');
      await loadGroup();
    } catch {
      setMemberError('No se pudo agregar al miembro. Verifica el ID.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveMember = async (member: GroupMember) => {
    if (!id) return;

    const confirmed = window.confirm(
      `¿Remover a ${member.name} del grupo?`
    );
    if (!confirmed) return;

    try {
      setActionLoading(true);
      await groupService.removeMember(id, member.id);
      await loadGroup();
    } catch {
      setError('No se pudo remover al miembro.');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusLabel = () => {
    const status = (group as Group & { status?: string })?.status;
    if (!status) return 'Sin estado';
    if (status === 'active') return 'Activo';
    if (status === 'blocked') return 'Bloqueado';
    if (status === 'deactivated') return 'Inactivo';
    return status;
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
            <p className="text-slate-600">Cargando grupo...</p>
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
                  <p className="text-sm font-medium uppercase tracking-[0.24em] text-sky-600">
                    {group.name}
                  </p>
                  <h1 className="mt-2 text-2xl font-semibold text-slate-900">Información del grupo</h1>
                  <p className="mt-1 text-sm text-slate-500">Detalles y miembros del grupo.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => navigate(`/groups/${id}/edit`)}>
                    Editar grupo
                  </Button>
                  <Button variant="danger" size="sm" onClick={handleDelete} disabled={actionLoading}>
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
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Estado</p>
                  <p className="mt-2 text-xl font-semibold text-slate-900">{getStatusLabel()}</p>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Descripción</p>
                  <p className="mt-2 text-sm text-slate-600">{group.description || 'Sin descripción'}</p>
                </div>
              </div>
            </Card>

            <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
              <Card padding="lg" className="border-slate-200">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Miembros</p>
                    <p className="text-sm text-slate-500">Gestiona el acceso y la lista de usuarios.</p>
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  {group.members && group.members.length > 0 ? (
                    <div className="space-y-3">
                      {group.members.map((member) => (
                        <div
                          key={member.id}
                          className="flex flex-col rounded-3xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{member.name}</p>
                            <p className="text-sm text-slate-500">{member.email}</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveMember(member)}
                            disabled={actionLoading}
                          >
                            Remover
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
                      Este grupo no tiene miembros aún.
                    </div>
                  )}
                </div>
              </Card>

              <Card padding="lg" className="border-slate-200">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Agregar miembro</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Añade un miembro por su ID para incluirlo en el grupo.
                  </p>
                </div>

                <div className="mt-5 space-y-3">
                  <div>
                    <label htmlFor="memberId" className="mb-1 block text-sm font-medium text-slate-700">
                      ID del usuario
                    </label>
                    <input
                      id="memberId"
                      type="text"
                      value={memberId}
                      onChange={(event) => setMemberId(event.target.value)}
                      placeholder="Ej: 12345"
                      className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                    />
                    {memberError && <p className="mt-1 text-sm text-rose-600">{memberError}</p>}
                  </div>

                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    fullWidth
                    onClick={handleAddMember}
                    disabled={actionLoading}
                  >
                    {actionLoading ? 'Guardando...' : 'Agregar miembro'}
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
