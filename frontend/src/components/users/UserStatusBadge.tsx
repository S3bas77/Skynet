import React from 'react';
import type { UserStatus } from '../../types/user';

interface UserStatusBadgeProps {
  status: UserStatus;
}

export const UserStatusBadge: React.FC<UserStatusBadgeProps> = ({ status }) => {
  const baseClasses = "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset";
  
  let statusClasses = "";
  let displayStatus = "";
  
  switch (status) {
    case 'active':
      statusClasses = "bg-emerald-50 text-emerald-700 ring-emerald-200";
      displayStatus = "Activo";
      break;
    case 'deactivated':
      statusClasses = "bg-slate-100 text-slate-700 ring-slate-200";
      displayStatus = "Inactivo"; 
      break;
    case 'blocked':
      statusClasses = "bg-rose-50 text-rose-700 ring-rose-200";
      displayStatus = "Bloqueado";
      break;
    case 'pending_deletion':
      statusClasses = "bg-amber-50 text-amber-700 ring-amber-200";
      displayStatus = "En eliminación";
      break;
    default:
      statusClasses = "bg-gray-100 text-gray-800";
      displayStatus = "Desconocido";
  }

  return (
    <span className={`${baseClasses} ${statusClasses}`}>
      {displayStatus}
    </span>
  );
};