export const PASSWORD_MIN_LENGTH = 8;

export const passwordValidationRules = {
  required: 'La contraseña nueva es obligatoria',
  minLength: {
    value: PASSWORD_MIN_LENGTH,
    message: `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`,
  },
};

export const confirmPasswordValidationRules = (password: string) => ({
  required: 'Debes confirmar la contraseña',
  validate: (value: string) =>
    value === password || 'Las contraseñas no coinciden',
});