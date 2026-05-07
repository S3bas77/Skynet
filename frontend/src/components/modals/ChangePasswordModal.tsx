import { useState } from 'react';
import { useForm } from 'react-hook-form';

type ChangePasswordFormValues = {
  newPassword: string;
  confirmPassword: string;
};

type ChangePasswordModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSubmitPassword?: (newPassword: string) => Promise<void>;
};

const PASSWORD_MIN_LENGTH = 8;

const passwordValidations = {
  required: 'La contraseña nueva es obligatoria',
  minLength: {
    value: PASSWORD_MIN_LENGTH,
    message: `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`,
  },
};

export default function ChangePasswordModal({
  isOpen,
  onClose,
  onSubmitPassword,
}: ChangePasswordModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  const newPasswordValue = watch('newPassword');

  const handleClose = () => {
    if (isLoading) return;

    reset();
    setSubmitError(null);
    onClose();
  };

  const onSubmit = async (data: ChangePasswordFormValues) => {
    try {
      setIsLoading(true);
      setSubmitError(null);

      if (onSubmitPassword) {
        await onSubmitPassword(data.newPassword);
      } else {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      reset();
      onClose();
    } catch {
      setSubmitError('No se pudo cambiar la contraseña. Intenta nuevamente.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-800">
            Cambiar contraseña
          </h2>

          <button
            type="button"
            onClick={handleClose}
            disabled={isLoading}
            className="text-xl font-bold text-gray-500 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            ×
          </button>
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
              {...register('newPassword', passwordValidations)}
              className={`w-full rounded-md border px-3 py-2 outline-none focus:ring-2 ${
                errors.newPassword
                  ? 'border-red-500 focus:ring-red-200'
                  : 'border-gray-300 focus:ring-blue-200'
              }`}
              placeholder="Ingresa la nueva contraseña"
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
              {...register('confirmPassword', {
                required: 'Debes confirmar la contraseña',
                validate: (value) =>
                  value === newPasswordValue || 'Las contraseñas no coinciden',
              })}
              className={`w-full rounded-md border px-3 py-2 outline-none focus:ring-2 ${
                errors.confirmPassword
                  ? 'border-red-500 focus:ring-red-200'
                  : 'border-gray-300 focus:ring-blue-200'
              }`}
              placeholder="Repite la nueva contraseña"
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

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={isLoading}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={isLoading}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoading ? 'Guardando...' : 'Cambiar contraseña'}
            </button>
          </div>
        </form>
      </div>
    </div>
  ); 
}