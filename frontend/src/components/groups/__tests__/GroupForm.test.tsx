import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GroupForm } from '../GroupForm';

describe('GroupForm Component', () => {
  // Función falsa (mock) para comprobar si el formulario envía los datos
  const mockOnSubmit = vi.fn();

  // Limpiar el historial del espía antes de cada prueba
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('1. Renderiza correctamente los campos mínimos en modo create', () => {
    render(<GroupForm mode="create" onSubmit={mockOnSubmit} />);
    
    // Validar etiquetas (labels) y campos de texto (inputs)
    expect(screen.getByLabelText(/Nombre del Grupo/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Ej. Desarrolladores Frontend')).toBeInTheDocument();
    
    expect(screen.getByLabelText(/Descripción/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Describe el propósito de este grupo...')).toBeInTheDocument();
    
    // Validar que el botón diga lo correcto en creación
    expect(screen.getByRole('button', { name: /Crear Grupo/i })).toBeInTheDocument();
  });

  it('2. Precarga datos y cambia el botón en modo edit', () => {
    const initialData = { name: 'Backend Team', description: 'Equipo de APIs' };
    render(<GroupForm mode="edit" initialValues={initialData} onSubmit={mockOnSubmit} />);
    
    // Comprobar que los campos de texto muestren la información inicial
    expect(screen.getByDisplayValue('Backend Team')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Equipo de APIs')).toBeInTheDocument();
    
    // Validar que el botón cambie su texto a edición
    expect(screen.getByRole('button', { name: /Guardar Cambios/i })).toBeInTheDocument();
  });

  it('3. Ejecuta validaciones visuales y muestra mensajes de error', async () => {
    render(<GroupForm mode="create" onSubmit={mockOnSubmit} />);
    
    // Simular clic en enviar con el formulario vacío
    const submitButton = screen.getByRole('button', { name: /Crear Grupo/i });
    fireEvent.click(submitButton);

    // Esperar a que los mensajes de error de React Hook Form se pinten en pantalla
    await waitFor(() => {
      expect(screen.getByText('El nombre del grupo es obligatorio')).toBeInTheDocument();
      expect(screen.getByText('La descripción es obligatoria')).toBeInTheDocument();
    });
    
    // Asegurar que NO se enviaron datos al backend
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('4. Ejecuta el callback onSubmit con los datos correctos', async () => {
    render(<GroupForm mode="create" onSubmit={mockOnSubmit} />);
    
    // Simular escritura en el formulario
    fireEvent.change(screen.getByLabelText(/Nombre del Grupo/i), { target: { value: 'Nuevo Grupo' } });
    fireEvent.change(screen.getByLabelText(/Descripción/i), { target: { value: 'Descripción válida' } });
    
    // Simular clic en enviar
    fireEvent.click(screen.getByRole('button', { name: /Crear Grupo/i }));

    // Comprobar que el componente intente guardar la información correcta
    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith(
        {
          name: 'Nuevo Grupo',
          description: 'Descripción válida'
        },
        expect.anything() // <--- ¡Esta es la clave! Le decimos que ignore el evento extra de React
      );
    });
  });

  it('5. Maneja estados loading/disabled correctamente', () => {
    // Renderizar pasándole la prop isLoading activa
    render(<GroupForm mode="create" onSubmit={mockOnSubmit} isLoading={true} />);
    
    const button = screen.getByRole('button', { name: /Guardando.../i });
    
    // Comprobar que el texto del botón cambie y esté bloqueado para evitar clics dobles
    expect(button).toBeInTheDocument();
    expect(button).toBeDisabled();
  });
});