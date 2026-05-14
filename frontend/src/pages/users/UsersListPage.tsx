import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserTable } from '../../components/users/UserTable';
import type { User, UserRole, UserStatus } from '../../types/user';

export const UsersListPage: React.FC = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<UserRole | ''>('');
  const [filterStatus, setFilterStatus] = useState<UserStatus | ''>('');

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        await new Promise((resolve) => setTimeout(resolve, 1000));
        
        const mockData: User[] = [
          { id: '1', name: 'Julio Oliva', email: 'julio@pro.upb.edu', role: 'admin', status: 'active' },
          { id: '2', name: 'Fabricio Pinto', email: 'fabricio@oso.com', role: 'teacher', status: 'deactivated' },
          { id: '3', name: 'PapaLM', email: 'papaLM@hacker.com', role: 'student', status: 'blocked' },
        ];
        
        setUsers(mockData);
      } catch (err) {
        setError('No se pudo cargar la lista de usuarios. Inténtalo de nuevo.');
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch = 
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesRole = filterRole === '' || user.role === filterRole;
      const matchesStatus = filterStatus === '' || user.status === filterStatus;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchTerm, filterRole, filterStatus]);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/*  */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gestión de Usuarios</h1>
          <p className="text-slate-500">Administra los accesos y roles del sistema SkyNet.</p>
        </div>
        <button
          onClick={() => navigate('/users/create')}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          + Nuevo Usuario
        </button>
      </div>

      {/* Barra de Filtros */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <input
          type="text"
          placeholder="Buscar por nombre o email..."
          className="border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        
        <select
          className="border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none bg-white"
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value as UserRole | '')}
        >
          <option value="">Todos los Roles</option>
          <option value="admin">Administrador</option>
          <option value="teacher">Docente</option>
          <option value="student">Estudiante</option>
        </select>

        <select
          className="border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none bg-white"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as UserStatus | '')}
        >
          <option value="">Todos los Estados</option>
          <option value="active">Activo</option>
          <option value="deactivated">Inactivo</option>
          <option value="blocked">Bloqueado</option>
          <option value="pending_deletion">En eliminación</option>
        </select>
      </div>

      {/* Contenido Dinamico: Loading, Error o Tabla */}
      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      ) : (
        <UserTable users={filteredUsers} />
      )}
    </div>
  );
};