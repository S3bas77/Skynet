import React from 'react';
import type { UserStatus } from '../../types/user';

interface UserStatusBadgeProps {
  status: UserStatus;
}

export const UserStatusBadge: React.FC<UserStatusBadgeProps> = ({ status }) => {
  const baseClasses = "px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full";
  
  let statusClasses = "";
  let displayStatus = "";
  
  switch (status) {
    case 'active':
      statusClasses = "bg-green-100 text-green-800";
      displayStatus = "Activo";
      break;
    case 'deactivated':
      statusClasses = "bg-gray-100 text-gray-800";
      displayStatus = "Inactivo"; 
      break;
    case 'blocked':
      statusClasses = "bg-red-100 text-red-800";
      displayStatus = "Bloqueado";
      break;
    case 'pending_deletion':
      statusClasses = "bg-orange-100 text-orange-800";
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