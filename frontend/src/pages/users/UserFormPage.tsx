import { useEffect, useMemo, useState } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { isValidEmail, minLength } from '../../helpers/validators';
import { createUser, getUserById, updateUser } from '../../services/user.service';
import type { UserFormValues } from '../../types/user';

export default function UserFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const isEditMode = Boolean(id);

  const [isLoadingUser, setIsLoadingUser] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    defaultValues: {
      name: '',
      email: '',
      role: 'student',
      status: 'active',
    },
  });

  const selectedRole = watch('role');

  const title = isEditMode ? 'Editar usuario' : 'Crear usuario';

  const roleMessage = useMemo(() => {
    if (selectedRole === 'admin') {
      return 'El usuario tendrá permisos administrativos.';
    }

    if (selectedRole === 'teacher') {
      return 'El usuario tendrá permisos de docente.';
    }

    return 'El usuario tendrá permisos básicos de estudiante.';
  }, [selectedRole]);

  useEffect(() => {
    const loadUser = async () => {
      if (!id) return;

      try {
        setIsLoadingUser(true);
        setSubmitError(null);

        const user = await getUserById(id);

        reset({
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
        });
      } catch {
        setSubmitError('No se pudo cargar la información del usuario.');
      } finally {
        setIsLoadingUser(false);
      }
    };

    loadUser();
  }, [id, reset]);

   const onSubmit: SubmitHandler<UserFormValues> = async (data) => {
    try {
      setSubmitError(null);

      if (isEditMode && id) {
        await updateUser(id, data);
      } else {
        await createUser(data);
      }

      navigate('/');
    } catch (error: any) {
      console.error('USER FORM ERROR:', error);

      const backendMessage =
        error?.response?.data?.message ||
        error?.response?.data?.errors?.message ||
        error?.response?.data?.errors?.[0]?.message ||
        error?.message ||
        'No se pudo guardar el usuario.';

      setSubmitError(backendMessage);
    }
  };
  if (isLoadingUser) {
    return (
      <main className="min-h-screen bg-slate-50 p-8">
        <p className="text-slate-600">Cargando usuario...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <section className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow-sm">
        <div className="mb-6">
          <p className="text-sm font-medium text-indigo-600">
            Modo: {isEditMode ? 'edit' : 'create'}
          </p>
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">
            Completa los datos mínimos para registrar o actualizar un usuario.
          </p>
        </div>

        {submitError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label htmlFor="name" className="mb-1 block text-sm font-medium text-slate-700">
              Nombre
            </label>

            <input
              id="name"
              type="text"
              placeholder="Ej: Sebastián Vargas"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500"
              {...register('name', {
                required: 'El nombre es obligatorio.',
                validate: (value) =>
                  minLength(value.trim(), 3) || 'El nombre debe tener al menos 3 caracteres.',
              })}
            />

            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">
              Email
            </label>

            <input
              id="email"
              type="email"
              placeholder="Ej: usuario@test.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500"
              {...register('email', {
                required: 'El email es obligatorio.',
                validate: (value) =>
                  isValidEmail(value) || 'El email no tiene un formato válido.',
              })}
            />

            {errors.email && (
              <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="role" className="mb-1 block text-sm font-medium text-slate-700">
              Rol
            </label>

            <select
              id="role"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500"
              {...register('role', {
                required: 'El rol es obligatorio.',
              })}
            >
              <option value="admin">Administrador</option>
              <option value="teacher">Docente</option>
              <option value="student">Estudiante</option>
            </select>

            <p className="mt-1 text-sm text-slate-500">{roleMessage}</p>

            {errors.role && (
              <p className="mt-1 text-sm text-red-600">{errors.role.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="status" className="mb-1 block text-sm font-medium text-slate-700">
              Estado
            </label>

            <select
              id="status"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500"
              {...register('status', {
                required: 'El estado es obligatorio.',
              })}
            >
              <option value="active">Activo</option>
              <option value="blocked">Bloqueado</option>
              <option value="deactivated">Desactivado</option>
              <option value="pending_deletion">Pendiente de eliminación</option>
            </select>

            {errors.status && (
              <p className="mt-1 text-sm text-red-600">{errors.status.message}</p>
            )}
          </div>

          <div className="rounded-lg bg-slate-100 p-3 text-sm text-slate-600">
            {isEditMode
              ? 'Estás editando un usuario existente.'
              : 'Estás creando un nuevo usuario del sistema.'}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Guardando...' : 'Guardar'}
            </button>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700"
            >
              Cancelar
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}