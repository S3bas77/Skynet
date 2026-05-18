import { useEffect, useMemo, useState } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { minLength } from '../../helpers/validators';
import groupService, { type GroupMember } from '../../services/group.service';
import { getUsers } from '../../services/user.service';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import type { User } from '../../types/user';

interface GroupFormValues {
  name: string;
  description: string;
}

export default function GroupFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [isLoadingGroup, setIsLoadingGroup] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [memberErrors, setMemberErrors] = useState<string[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<GroupMember[]>([]);
  const [originalMembers, setOriginalMembers] = useState<GroupMember[]>([]);
  const [memberSearchTerm, setMemberSearchTerm] = useState('');
  const [memberSearchResults, setMemberSearchResults] = useState<User[]>([]);
  const [memberSearchLoading, setMemberSearchLoading] = useState(false);
  const [memberSearchError, setMemberSearchError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<GroupFormValues>({
    defaultValues: {
      name: '',
      description: '',
    },
  });

  const descriptionValue = watch('description') ?? '';
  const descriptionCount = descriptionValue.length;

  useEffect(() => {
    const loadGroup = async () => {
      if (!id) return;

      try {
        setIsLoadingGroup(true);
        setSubmitError(null);
        setMemberErrors([]);

        const group = await groupService.getGroupById(id);
        reset({ name: group.name, description: group.description ?? '' });
        const members = group.members ?? [];
        setSelectedMembers(members);
        setOriginalMembers(members);
      } catch {
        setSubmitError('No se pudo cargar la información del grupo.');
      } finally {
        setIsLoadingGroup(false);
      }
    };

    loadGroup();
  }, [id, reset]);

  useEffect(() => {
    if (memberSearchTerm.trim().length < 3) {
      setMemberSearchResults([]);
      setMemberSearchError(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        setMemberSearchLoading(true);
        setMemberSearchError(null);
        const response = await getUsers({ search: memberSearchTerm.trim(), limit: 8 });
        if (!controller.signal.aborted) {
          setMemberSearchResults(response.users);
        }
      } catch {
        if (!controller.signal.aborted) {
          setMemberSearchError('No se pudieron cargar usuarios. Intenta nuevamente.');
          setMemberSearchResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setMemberSearchLoading(false);
        }
      }
    }, 300);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [memberSearchTerm]);

  const selectedMemberIds = useMemo(
    () => new Set(selectedMembers.map((m) => m.userId)),
    [selectedMembers]
  );

  const availableMemberSearchResults = useMemo(
    () => memberSearchResults.filter((user) => !selectedMemberIds.has(user.id)),
    [memberSearchResults, selectedMemberIds]
  );

  const handleAddMember = (user: User) => {
    const newMember: GroupMember = {
      userId: user.id,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    };
    setSelectedMembers([...selectedMembers, newMember]);
    setMemberSearchTerm('');
    setMemberSearchResults([]);
  };

  const handleRemoveMember = (userId: string) => {
    setSelectedMembers(selectedMembers.filter((m) => m.userId !== userId));
  };

  const onSubmit: SubmitHandler<GroupFormValues> = async (data) => {
    try {
      setSubmitError(null);
      setMemberErrors([]);
      console.log('Creating/updating group...');

      let groupId: string;

      if (isEditMode && id) {
        console.log('Editing group:', id);
        await groupService.updateGroup(id, data);
        groupId = id;
      } else {
        console.log('Creating new group...');
        const createdGroup = await groupService.createGroup(data);
        groupId = createdGroup.id;
        console.log('Group created with ID:', groupId);
      }

      // Handle member additions and removals
      if (selectedMembers.length > 0 || originalMembers.length > 0) {
        console.log('Managing members...', {
          selected: selectedMembers.map(m => m.userId),
          original: originalMembers.map(m => m.userId),
        });

        const selectedUserIds = new Set(selectedMembers.map(m => m.userId));
        const originalUserIds = new Set(originalMembers.map(m => m.userId));

        // Find members to add (in selected but not in original)
        const membersToAdd = selectedMembers.filter(m => !originalUserIds.has(m.userId));

        // Find members to remove (in original but not in selected)
        const membersToRemove = originalMembers.filter(m => !selectedUserIds.has(m.userId));

        const errors: string[] = [];

        // Add new members in parallel
        if (membersToAdd.length > 0) {
          console.log('Adding members:', membersToAdd.map(m => m.userId));
          const addPromises = membersToAdd.map(member =>
            groupService
              .addMember(groupId, { userId: member.userId })
              .catch(err => {
                const memberName = member.user?.name || 'Usuario desconocido';
                const msg = `No se pudo agregar a ${memberName}: ${err?.message || 'error desconocido'}`;
                console.error(msg, err);
                errors.push(msg);
              })
          );
          await Promise.all(addPromises);
        }

        // Remove members in parallel
        if (membersToRemove.length > 0) {
          console.log('Removing members:', membersToRemove.map(m => m.userId));
          const removePromises = membersToRemove.map(member =>
            groupService
              .removeMember(groupId, member.userId)
              .catch(err => {
                const memberName = member.user?.name || 'Usuario desconocido';
                const msg = `No se pudo remover a ${memberName}: ${err?.message || 'error desconocido'}`;
                console.error(msg, err);
                errors.push(msg);
              })
          );
          await Promise.all(removePromises);
        }

        if (errors.length > 0) {
          setMemberErrors(errors);
          console.warn('Member operation errors:', errors);
        }
      }

      console.log('Group saved successfully. Navigating...');
      navigate('/groups');
    } catch (error: unknown) {
      const backendMessage =
        (error as any)?.response?.data?.message ||
        (error as any)?.response?.data?.errors?.message ||
        (error as any)?.response?.data?.errors?.[0]?.message ||
        (error as any)?.message ||
        'No se pudo guardar el grupo.';

      console.error('Submit error:', error);
      setSubmitError(backendMessage);
    }
  };

  return (
    <DashboardLayout
      title={isEditMode ? 'Editar grupo' : 'Crear grupo'}
      subtitle={isEditMode ? 'Actualiza los datos y miembros del grupo' : 'Define un nuevo grupo para agrupar usuarios'}
      actions={
        <Button variant="secondary" size="sm" onClick={() => navigate('/groups')}>
          Volver a grupos
        </Button>
      }
    >
      <div className="w-full space-y-6">
        <Card padding="lg" className="border-slate-200">
          <div className="grid gap-6 lg:grid-cols-[1.4fr_0.9fr]">
            <div>
              <p className="text-sm font-semibold text-slate-900">{isEditMode ? 'Editar grupo' : 'Crear grupo'}</p>
              <h1 className="mt-2 text-2xl font-bold text-slate-900">
                {isEditMode ? 'Actualiza los detalles del grupo' : 'Registra un nuevo grupo'}
              </h1>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Crea o modifica el grupo con un nombre claro, una descripción completa y agrega miembros según sea necesario.
              </p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Consejos</p>
              <ul className="mt-4 space-y-3 text-sm text-slate-600">
                <li className="flex gap-2">
                  <span className="mt-0.5 h-2.5 w-2.5 rounded-full bg-sky-500" />
                  Usa un nombre descriptivo para identificar el grupo rápidamente.
                </li>
                <li className="flex gap-2">
                  <span className="mt-0.5 h-2.5 w-2.5 rounded-full bg-sky-500" />
                  La descripción ayuda a diferenciar grupos similares en el dashboard.
                </li>
                <li className="flex gap-2">
                  <span className="mt-0.5 h-2.5 w-2.5 rounded-full bg-sky-500" />
                  Agrega miembros al grupo durante la creación o edición.
                </li>
              </ul>
            </div>
          </div>
        </Card>

        {isLoadingGroup ? (
          <Card padding="lg" className="border-slate-200">
            <div className="space-y-4">
              <div className="h-5 w-1/3 rounded-full bg-slate-200" />
              <div className="h-4 w-full rounded-full bg-slate-200" />
              <div className="h-4 w-full rounded-full bg-slate-200" />
              <div className="h-4 w-5/6 rounded-full bg-slate-200" />
            </div>
          </Card>
        ) : (
          <Card padding="lg" className="border-slate-200">
            <div className="space-y-5">
              {submitError && (
                <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                  {submitError}
                </div>
              )}

              {memberErrors.length > 0 && (
                <div className="rounded-3xl border border-orange-200 bg-orange-50 p-4">
                  <p className="text-sm font-semibold text-orange-700">Advertencia con miembros:</p>
                  <ul className="mt-2 space-y-1 text-sm text-orange-700">
                    {memberErrors.map((err, idx) => (
                      <li key={idx}>• {err}</li>
                    ))}
                  </ul>
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-2">
                  <div>
                    <label htmlFor="name" className="mb-2 block text-sm font-medium text-slate-700">
                      Nombre del grupo
                    </label>
                    <input
                      id="name"
                      type="text"
                      placeholder="Ej: Administradores"
                      className={`w-full rounded-3xl border px-4 py-3 text-sm text-slate-900 outline-none transition focus:ring-2 focus:ring-sky-100 ${
                        errors.name ? 'border-rose-400 focus:border-rose-500' : 'border-slate-300 focus:border-sky-500'
                      }`}
                      {...register('name', {
                        required: 'El nombre es obligatorio.',
                        validate: (value) =>
                          minLength(value.trim(), 3) || 'El nombre debe tener al menos 3 caracteres.',
                      })}
                    />
                    {errors.name && <p className="mt-2 text-sm text-rose-600">{errors.name.message}</p>}
                  </div>

                  <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-slate-50 p-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Longitud de descripción</p>
                      <p className="mt-2 text-sm text-slate-500">{descriptionCount} de 500 caracteres</p>
                    </div>
                    <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-sky-500 transition-all duration-200"
                        style={{ width: `${Math.min(100, (descriptionCount / 500) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="description" className="mb-2 block text-sm font-medium text-slate-700">
                    Descripción
                  </label>
                  <textarea
                    id="description"
                    rows={6}
                    placeholder="Describe brevemente el propósito del grupo"
                    maxLength={500}
                    className={`w-full rounded-3xl border px-4 py-3 text-sm text-slate-900 outline-none transition focus:ring-2 focus:ring-sky-100 resize-none ${
                      errors.description ? 'border-rose-400 focus:border-rose-500' : 'border-slate-300 focus:border-sky-500'
                    }`}
                    {...register('description')}
                  />
                  <div className="mt-2 flex items-center justify-between text-sm text-slate-500">
                    <span>Opcional. Máximo 500 caracteres.</span>
                    <span>{descriptionCount}/500</span>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-6">
                  <div className="mb-6">
                    <p className="text-sm font-semibold text-slate-900">Miembros del grupo</p>
                    <p className="mt-1 text-sm text-slate-500">Busca y agrega usuarios para que formen parte de este grupo.</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label htmlFor="member-search" className="mb-2 block text-sm font-medium text-slate-700">
                        Buscar usuario
                      </label>
                      <input
                        id="member-search"
                        type="text"
                        value={memberSearchTerm}
                        onChange={(event) => setMemberSearchTerm(event.target.value)}
                        placeholder="Ej. maria.perez@upb.edu"
                        className="w-full rounded-3xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                      />
                    </div>

                    {memberSearchLoading ? (
                      <div className="space-y-3">
                        {Array.from({ length: 2 }).map((_, index) => (
                          <div key={index} className="rounded-3xl border border-slate-200 bg-slate-50 p-4 animate-pulse" />
                        ))}
                      </div>
                    ) : memberSearchError ? (
                      <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                        {memberSearchError}
                      </div>
                    ) : memberSearchTerm.trim().length < 3 ? (
                      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                        Escribe al menos 3 caracteres para buscar usuarios.
                      </div>
                    ) : availableMemberSearchResults.length === 0 ? (
                      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                        No se encontraron usuarios disponibles para agregar.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {availableMemberSearchResults.map((user) => (
                          <div
                            key={user.id}
                            className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                              <p className="text-sm text-slate-500">{user.email}</p>
                            </div>
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              onClick={() => handleAddMember(user)}
                            >
                              Agregar
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {selectedMembers.length > 0 && (
                    <div className="mt-6">
                      <p className="mb-4 text-sm font-semibold text-slate-900">
                        Miembros agregados ({selectedMembers.length})
                      </p>
                      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                        <div className="divide-y divide-slate-200">
                          {selectedMembers.map((member) => {
                            const displayName = member.user?.name || 'Usuario';
                            const displayEmail = member.user?.email || 'email@desconocido';
                            const getAvatarLabel = (name: string) =>
                              name
                                .split(' ')
                                .map((part) => part[0]?.toUpperCase())
                                .slice(0, 2)
                                .join('');

                            return (
                              <div
                                key={member.userId}
                                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                              >
                                <div className="flex items-center gap-3">
                                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-700">
                                    {getAvatarLabel(displayName)}
                                  </span>
                                  <div>
                                    <p className="text-sm font-semibold text-slate-900">{displayName}</p>
                                    <p className="text-sm text-slate-500">{displayEmail}</p>
                                  </div>
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRemoveMember(member.userId)}
                                >
                                  Quitar
                                </Button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    className="flex-1"
                    isLoading={isSubmitting}
                  >
                    {isSubmitting ? 'Guardando...' : isEditMode ? 'Guardar cambios' : 'Crear grupo'}
                  </Button>
                  <Button type="button" variant="secondary" size="md" className="flex-1" onClick={() => navigate('/groups')}>
                    Cancelar
                  </Button>
                </div>
              </form>
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
