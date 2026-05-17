import { useEffect, useState } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { minLength } from '../../helpers/validators';
import groupService from '../../services/group.service';
import type { Group } from '../../services/group.service';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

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

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GroupFormValues>({
    defaultValues: {
      name: '',
      description: '',
    },
  });

  useEffect(() => {
    const loadGroup = async () => {
      if (!id) return;

      try {
        setIsLoadingGroup(true);
        setSubmitError(null);

        const group = await groupService.getGroupById(id);
        reset({ name: group.name, description: group.description ?? '' });
      } catch {
        setSubmitError('No se pudo cargar la información del grupo.');
      } finally {
        setIsLoadingGroup(false);
      }
    };

    loadGroup();
  }, [id, reset]);

  const onSubmit: SubmitHandler<GroupFormValues> = async (data) => {
    try {
      setSubmitError(null);

      if (isEditMode && id) {
        await groupService.updateGroup(id, data);
      } else {
        await groupService.createGroup(data);
      }

      navigate('/groups');
    } catch (error: any) {
      const backendMessage =
        error?.response?.data?.message ||
        error?.response?.data?.errors?.message ||
        error?.response?.data?.errors?.[0]?.message ||
        error?.message ||
        'No se pudo guardar el grupo.';

      setSubmitError(backendMessage);
    }
  };

  return (
    <DashboardLayout
      title={isEditMode ? 'Editar grupo' : 'Crear grupo'}
      subtitle="Registra o actualiza los datos del grupo"
      actions={
        <Button variant="secondary" size="sm" onClick={() => navigate('/groups')}>
          Volver a grupos
        </Button>
      }
    >
      {isLoadingGroup ? (
        <Card padding="md" className="border-slate-200">
          <p className="text-slate-600">Cargando grupo...</p>
        </Card>
      ) : (
        <div className="w-full">
          <Card padding="lg" className="border-slate-200">
            <div className="mb-6">
              <p className="text-sm font-medium text-sky-600">{isEditMode ? 'Editar grupo' : 'Crear grupo'}</p>
              <h1 className="mt-2 text-2xl font-bold text-slate-900">
                {isEditMode ? 'Actualiza los detalles del grupo' : 'Registra un nuevo grupo'}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Define el nombre y la descripción para administrar el grupo desde el dashboard.
              </p>
            </div>

            {submitError && (
              <div className="mb-4 rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div>
                <label htmlFor="name" className="mb-1 block text-sm font-medium text-slate-700">
                  Nombre del grupo
                </label>
                <input
                  id="name"
                  type="text"
                  placeholder="Ej: Administradores"
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                  {...register('name', {
                    required: 'El nombre es obligatorio.',
                    validate: (value) =>
                      minLength(value.trim(), 3) || 'El nombre debe tener al menos 3 caracteres.',
                  })}
                />
                {errors.name && <p className="mt-1 text-sm text-rose-600">{errors.name.message}</p>}
              </div>

              <div>
                <label htmlFor="description" className="mb-1 block text-sm font-medium text-slate-700">
                  Descripción
                </label>
                <textarea
                  id="description"
                  rows={4}
                  placeholder="Describe brevemente el propósito del grupo"
                  maxLength={500}
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                  {...register('description')}
                />
                <p className="mt-1 text-sm text-slate-400">Opcional. Máximo 500 caracteres.</p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button type="submit" variant="primary" size="md" disabled={isSubmitting}>
                  {isSubmitting ? 'Guardando...' : 'Guardar grupo'}
                </Button>
                <Button type="button" variant="secondary" size="md" onClick={() => navigate('/groups')}>
                  Cancelar
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
}
