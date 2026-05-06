import React from 'react';

// Exportamos el tipo para poder reutilizarlo en la tabla
export type UserStatus = 'activo' | 'inactivo' | 'bloqueado';

interface UserStatusBadgeProps {
  status: UserStatus;
}

export const UserStatusBadge: React.FC<UserStatusBadgeProps> = ({ status }) => {
  // Clases base de Tailwind compartidas por todos los badges
  const baseClasses = "px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full";
  
  // Asignación dinámica de colores según el estado
  let statusClasses = "";
  
  switch (status) {
    case 'activo':
      statusClasses = "bg-green-100 text-green-800";
      break;
    case 'inactivo':
      statusClasses = "bg-gray-100 text-gray-800";
      break;
    case 'bloqueado':
      statusClasses = "bg-red-100 text-red-800";
      break;
    default:
      statusClasses = "bg-gray-100 text-gray-800";
  }

  // Capitalizamos la primera letra (ej. "activo" -> "Activo")
  const displayStatus = status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <span className={`${baseClasses} ${statusClasses}`}>
      {displayStatus}
    </span>
  );
};