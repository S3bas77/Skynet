import React from 'react';
import { useForm } from 'react-hook-form';

// Tipado estricto para los datos del formulario
export interface GroupFormData {
  name: string;
  description: string;
}

// Las props definen si estamos creando o editando
interface GroupFormProps {
  mode: 'create' | 'edit';
  initialValues?: GroupFormData;
  onSubmit: (data: GroupFormData) => void;
  isLoading?: boolean;
  onChange?: (values: GroupFormData) => void;
}

export const GroupForm: React.FC<GroupFormProps> = ({ 
  mode, 
  initialValues, 
  onSubmit, 
  isLoading = false,
  onChange
}) => {
  // Configuración de React Hook Form
  const { 
    register, 
    handleSubmit, 
    watch,
    formState: { errors } 
  } = useForm<GroupFormData>({
    defaultValues: initialValues || { name: '', description: '' }
  });

  React.useEffect(() => {
    if (!onChange) return;
    const subscription = watch((value) => {
      onChange(value as GroupFormData);
    });
    return () => subscription.unsubscribe();
  }, [watch, onChange]);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-sm mt-4">
      
      {/* Campo: Nombre del Grupo */}
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-1">
          Nombre del Grupo *
        </label>
        <input
          id="name"
          type="text"
          placeholder="Ej. Desarrolladores Frontend"
          className={`w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 transition-all ${
            errors.name ? 'border-red-500 focus:ring-red-200' : 'border-slate-300 focus:ring-blue-500'
          }`}
          {...register('name', { 
            required: 'El nombre del grupo es obligatorio',
            minLength: { value: 3, message: 'El nombre debe tener al menos 3 caracteres' }
          })}
        />
        {errors.name && (
          <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>
        )}
      </div>

      {/* Campo: Descripción */}
      <div>
        <label htmlFor="description" className="block text-sm font-medium text-slate-700 mb-1">
          Descripción *
        </label>
        <textarea
          id="description"
          rows={4}
          placeholder="Describe el propósito de este grupo..."
          className={`w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 transition-all resize-none ${
            errors.description ? 'border-red-500 focus:ring-red-200' : 'border-slate-300 focus:ring-blue-500'
          }`}
          {...register('description', { 
            required: 'La descripción es obligatoria',
            maxLength: { value: 200, message: 'La descripción no puede superar los 200 caracteres' }
          })}
        />
        {errors.description && (
          <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>
        )}
      </div>

      {/* Botón de Guardar dinámico */}
      <div className="flex justify-end pt-4">
        <button
          type="submit"
          disabled={isLoading}
          className={`px-6 py-2 rounded-lg text-white font-medium transition-colors ${
            isLoading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          {isLoading ? 'Guardando...' : mode === 'create' ? 'Crear Grupo' : 'Guardar Cambios'}
        </button>
      </div>
    </form>
  );
};