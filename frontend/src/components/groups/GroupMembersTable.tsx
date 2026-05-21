import React from 'react';
import { Button } from '../ui/Button';

// Definimos qué estructura tiene un miembro
export interface GroupMember {
  id: string;
  name: string;
  email: string;
  role: string;
}

// Definimos las props que recibirá el componente
interface GroupMembersTableProps {
  members: GroupMember[];
  onRemove?: (id: string) => void;
}

export const GroupMembersTable: React.FC<GroupMembersTableProps> = ({ members, onRemove }) => {
  // Manejo de estado vacío (cuando no hay miembros)
  if (!members || members.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-8 text-center mt-4">
        <p className="text-slate-500 font-medium">No hay miembros en este grupo todavía.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto bg-white rounded-lg shadow-sm border border-slate-200 mt-4">
      <table className="min-w-full divide-y divide-slate-200">
        <thead className="bg-slate-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Nombre</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Email</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Rol</th>
            {onRemove ? (
              <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Acción</th>
            ) : null}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-slate-200">
          {members.map((member) => (
            <tr key={member.id} className="hover:bg-slate-50 transition-colors">
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                {member.name}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                {member.email}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 capitalize">
                {member.role}
              </td>
              {onRemove ? (
                <td className="px-6 py-4 whitespace-nowrap text-sm text-right">
                  <Button variant="ghost" size="sm" onClick={() => onRemove(member.id)}>
                    Quitar
                  </Button>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};