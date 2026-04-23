export const validators = {
  required: (value: string) => {
    if (!value || !value.trim()) return 'Campo obligatorio';
    return true;
  },

  minLength: (length: number) => (value: string) => {
    if (value.trim().length < length) {
      return `Debe tener al menos ${length} caracteres`;
    }
    return true;
  },

  email: (value: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) return 'Correo inválido';
    return true;
  },
};