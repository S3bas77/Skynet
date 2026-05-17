import apiClient from './apiClient';

export interface AuditLog {
  id: string;
  action: string;
  userId: string;
  entity: string;
  entityId: string;
  createdAt: string;
}

interface RawAuditLog {
  id: string;
  actionType: string;
  actorUserId?: string | null;
  targetType?: string | null;
  targetId?: string | null;
  createdAt: string;
}

interface AuditLogsResponse {
  data: RawAuditLog[];
  message?: string;
}

export const getAuditLogs = async (): Promise<AuditLog[]> => {
  try {
    const response = await apiClient.get('/audit-logs');

    const logs = response.data?.data?.data || [];

    return logs.map((raw: RawAuditLog) => ({
      id: raw.id,
      action: raw.actionType,
      userId: raw.actorUserId ?? 'Desconocido',
      entity: raw.targetType ?? 'Desconocido',
      entityId: raw.targetId ?? '',
      createdAt: raw.createdAt,
    }));
  } catch (error) {
    console.error('Error obteniendo logs de auditoría:', error);

    throw new Error('No se pudieron obtener los logs de auditoría');
  }
};

export const auditService = {
  getAuditLogs,
};