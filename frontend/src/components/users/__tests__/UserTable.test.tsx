import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { UserTable } from '../UserTable'; 

describe('UserTable Component', () => {
  // 1. Mocks de datos. Usa "as any" por si tu interfaz User tiene más campos obligatorios
  const mockUsers: any[] = [
    { id: '1', name: 'Admin Supremo', email: 'admin@skynet.com', role: 'admin', status: 'activo' },
    { id: '2', name: 'Operador Base', email: 'operador@skynet.com', role: 'operador', status: 'bloqueado' }
  ];

  // 2. Callbacks adaptados a tu interfaz
  const mockOnEdit = vi.fn();
  const mockOnView = vi.fn();
  const mockOnToggleBlock = vi.fn(); // Cambiado a onToggleBlock
  const mockOnDelete = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('1. Renderiza correctamente la tabla vacía', () => {
    render(
      <UserTable 
        users={[]} 
        onEdit={mockOnEdit} 
        onView={mockOnView} 
        onToggleBlock={mockOnToggleBlock}
        onDelete={mockOnDelete}
      />
    );
    // Cambiamos el texto para que coincida con tu componente real
    expect(screen.getByText(/No hay usuarios para mostrar/i)).toBeInTheDocument();
  });

  it('2. Renderiza usuarios, columnas y badges correctamente', () => {
    render(
      <UserTable 
        users={mockUsers} 
        onEdit={mockOnEdit} 
        onView={mockOnView} 
        onToggleBlock={mockOnToggleBlock}
        onDelete={mockOnDelete}
      />
    );
    
    expect(screen.getByText(/Nombre/i)).toBeInTheDocument();
    expect(screen.getByText(/Email/i)).toBeInTheDocument();
    expect(screen.getByText(/Rol/i)).toBeInTheDocument();
    
    expect(screen.getByText('Admin Supremo')).toBeInTheDocument();
    expect(screen.getByText('operador@skynet.com')).toBeInTheDocument();
  });

  it('3. Ejecuta callback de Editar correctamente', async () => {
    const user = userEvent.setup();
    render(
      <UserTable 
        users={mockUsers} 
        onEdit={mockOnEdit} 
        onView={mockOnView} 
        onToggleBlock={mockOnToggleBlock}
        onDelete={mockOnDelete}
      />
    );
    
    const editButtons = screen.getAllByRole('button', { name: /editar/i });
    await user.click(editButtons[0]);
    
    // Ahora espera el objeto completo en lugar de un string
    expect(mockOnEdit).toHaveBeenCalledWith(mockUsers[0]);
  });

  it('4. Ejecuta callback de Ver Detalle correctamente', async () => {
    const user = userEvent.setup();
    render(
      <UserTable 
        users={mockUsers} 
        onEdit={mockOnEdit} 
        onView={mockOnView} 
        onToggleBlock={mockOnToggleBlock}
        onDelete={mockOnDelete}
      />
    );
    
    const viewButtons = screen.getAllByRole('button', { name: /detalle|ver/i });
    await user.click(viewButtons[0]);
    
    expect(mockOnView).toHaveBeenCalledWith(mockUsers[0]);
  });

  it('5. Ejecuta callback de Bloqueo/Desbloqueo correctamente', async () => {
    const user = userEvent.setup();
    render(
      <UserTable 
        users={mockUsers} 
        onEdit={mockOnEdit} 
        onView={mockOnView} 
        onToggleBlock={mockOnToggleBlock}
        onDelete={mockOnDelete}
      />
    );
    
    // Cambiamos la búsqueda para que detecte el texto "Bloq."
    const blockButtons = screen.getAllByRole('button', { name: /bloq/i });
    await user.click(blockButtons[1]); 
    
    expect(mockOnToggleBlock).toHaveBeenCalledWith(mockUsers[1]);
  });
});