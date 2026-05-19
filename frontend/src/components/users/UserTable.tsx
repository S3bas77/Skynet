import React from 'react';
import { Button } from '../ui/Button';
import { UserStatusBadge } from './UserStatusBadge';

import type { User } from '../../types/user';

interface UserTableProps {
  users: User[];
  onView?: (user: User) => void;
  onEdit?: (user: User) => void;
  onToggleBlock?: (user: User) => void;
  onDelete?: (user: User) => void;
}

export const UserTable: React.FC<UserTableProps> = ({
  users,
  onView,
  onEdit,
  onToggleBlock,
  onDelete,
}) => {
  const hasActions = Boolean(onView || onEdit || onToggleBlock || onDelete);

  return (
    <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
      <table className="min-w-full divide-y divide-slate-200">
        <thead className="bg-slate-50">
          <tr>
            <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500 sm:pl-6">Nombre</th>
            <th scope="col" className="px-3 py-3.5 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Email</th>
            <th scope="col" className="px-3 py-3.5 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Rol</th>
            <th scope="col" className="px-3 py-3.5 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Estado</th>
            {hasActions ? (
              <th scope="col" className="px-3 py-3.5 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Acciones</th>
            ) : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 bg-white">
          {users.length > 0 ? (
            users.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                <td className="whitespace-nowrap py-3 pl-4 pr-3 text-sm font-medium text-slate-900 sm:pl-6">{user.name}</td>
                <td className="whitespace-nowrap px-3 py-3 text-sm text-slate-500">{user.email}</td>
                <td className="whitespace-nowrap px-3 py-3 text-sm text-slate-500">{user.role}</td>
                <td className="whitespace-nowrap px-3 py-3 text-sm text-slate-500">
                  <UserStatusBadge status={user.status} />
                </td>
                {hasActions ? (
                  <td className="whitespace-nowrap px-3 py-3 text-right text-sm text-slate-500">
                    <div className="flex flex-wrap justify-end gap-2">
                      {onView ? (
                        <Button type="button" variant="ghost" size="sm" className="px-2 py-1 text-slate-600 hover:bg-slate-100" onClick={() => onView(user)}>
                          Ver
                        </Button>
                      ) : null}
                      {onEdit ? (
                        <Button type="button" variant="secondary" size="sm" className="px-2 py-1" onClick={() => onEdit(user)}>
                          Editar
                        </Button>
                      ) : null}
                      {onToggleBlock ? (
                        <Button
                          type="button"
                          variant={user.status === 'blocked' ? 'secondary' : 'ghost'}
                          size="sm"
                          className="px-2 py-1 text-slate-600 hover:bg-slate-100"
                          onClick={() => onToggleBlock(user)}
                        >
                          {user.status === 'blocked' ? 'Desbloq.' : 'Bloq.'}
                        </Button>
                      ) : null}
                      {onDelete ? (
                        <Button type="button" variant="danger" size="sm" className="px-2 py-1" onClick={() => onDelete(user)}>
                          Eliminar
                        </Button>
                      ) : null}
                    </div>
                  </td>
                ) : null}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={hasActions ? 5 : 4} className="py-8 text-center text-sm text-slate-500">
                No hay usuarios para mostrar.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};