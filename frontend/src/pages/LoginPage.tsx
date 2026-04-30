import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm, FormProvider, type SubmitHandler } from 'react-hook-form';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { loginThunk } from '../store/thunks/authThunk';
import { Button } from '../components/ui/Button';
import { FormField } from '../components/ui/FormField';
import { Card, CardHeader } from '../components/ui/Card';

interface LoginFormValues {
  email: string;
  password: string;
}

const LoginPage = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const { isAuthenticated, loading, error } = useAppSelector(
    (state) => state.auth
  );

  // Redirige si ya está autenticado (o después de login exitoso)
  const from = (location.state as { from?: Location })?.from?.pathname ?? '/';
  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  const methods = useForm<LoginFormValues>({
    defaultValues: { email: '', password: '' },
  });

  const { handleSubmit } = methods;

  const onSubmit: SubmitHandler<LoginFormValues> = ({ email, password }) => {
    dispatch(loginThunk({ email, password }));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-indigo-600 tracking-tight">
            SkyNet
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Inicia sesión para continuar
          </p>
        </div>

        <Card padding="lg" shadow>
          <CardHeader
            title="Bienvenido"
            subtitle="Ingresa tus credenciales para acceder"
          />

          {/* Error del servidor */}
          {error && (
            <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600 flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
              </svg>
              {error}
            </div>
          )}

          <FormProvider {...methods}>
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-5"
            >
              <FormField
                name="email"
                label="Correo electrónico"
                rules={{
                  required: 'El correo es requerido',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'Ingresa un correo válido',
                  },
                }}
                inputProps={{
                  type: 'email',
                  placeholder: 'tu@correo.com',
                  autoComplete: 'email',
                  autoFocus: true,
                }}
              />

              <FormField
                name="password"
                label="Contraseña"
                rules={{
                  required: 'La contraseña es requerida',
                  minLength: {
                    value: 6,
                    message: 'Mínimo 6 caracteres',
                  },
                }}
                inputProps={{
                  type: 'password',
                  placeholder: '••••••••',
                  autoComplete: 'current-password',
                }}
              />

              <div className="text-right">
                <a
                  href="/forgot-password"
                  className="text-xs text-indigo-600 hover:underline"
                >
                  ¿Olvidaste tu contraseña?
                </a>
              </div>

              <Button
                type="submit"
                fullWidth
                size="lg"
                isLoading={loading}
              >
                Iniciar sesión
              </Button>
            </form>
          </FormProvider>
        </Card>
      </div>
    </div>
  );
};

export default LoginPage;