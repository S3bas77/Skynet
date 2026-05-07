import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import {
  confirmPasswordValidationRules,
  passwordValidationRules,
} from '../../utils/passwordValidators';

type ForceChangePasswordFormValues = {
  newPassword: string;
  confirmPassword: string;
};

export default function ForceChangePasswordPage() {
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<ForceChangePasswordFormValues>({
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  const newPasswordValue = watch('newPassword');

  const onSubmit = async (data: ForceChangePasswordFormValues) => {
    try {
      setIsLoading(true);
      setSubmitError(null);

      console.log('Nueva contraseña preparada para backend:', data.newPassword);

      // Mock temporal para simular conexión futura con backend.
      // Después aquí se podrá integrar algo como:
      // await authService.forceChangePassword(data.newPassword);
      await new Promise((resolve) => setTimeout(resolve, 1000));

      reset();

      // Navegación mock posterior al cambio exitoso.
      navigate('/login');
    } catch {
      setSubmitError('No se pudo cambiar la contraseña. Intenta nuevamente.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-md">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-semibold text-gray-800">
            Cambio obligatorio de contraseña
          </h1>

          <p className="mt-2 text-sm text-gray-600">
            Por seguridad, debes crear una nueva contraseña antes de continuar.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label
              htmlFor="newPassword"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Contraseña nueva
            </label>

            <input
              id="newPassword"
              type="password"
              disabled={isLoading}
              placeholder="Ingresa tu nueva contraseña"
              {...register('newPassword', passwordValidationRules)}
              className={`w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 ${
                errors.newPassword
                  ? 'border-red-500 focus:ring-red-200'
                  : 'border-gray-300 focus:ring-blue-200'
              }`}
            />

            {errors.newPassword && (
              <p className="mt-1 text-sm text-red-600">
                {errors.newPassword.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Confirmar contraseña
            </label>

            <input
              id="confirmPassword"
              type="password"
              disabled={isLoading}
              placeholder="Repite tu nueva contraseña"
              {...register(
                'confirmPassword',
                confirmPasswordValidationRules(newPasswordValue),
              )}
              className={`w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 ${
                errors.confirmPassword
                  ? 'border-red-500 focus:ring-red-200'
                  : 'border-gray-300 focus:ring-blue-200'
              }`}
            />

            {errors.confirmPassword && (
              <p className="mt-1 text-sm text-red-600">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          {submitError && (
            <div className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700">
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoading ? 'Guardando...' : 'Cambiar contraseña'}
          </button>
        </form>
      </div>
    </div>
  );
}