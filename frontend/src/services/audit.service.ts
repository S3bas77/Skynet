import apiClient from './apiClient';

export interface AuditLog {
  id: string;
  action: string;
  userId: string;
  entity: string;
  entityId: string;
  createdAt: string;
}

export interface AuditLogsResponse {
  data: AuditLog[];
  message?: string;
}

export const getAuditLogs = async (): Promise<AuditLog[]> => {
  try {
    const response = await apiClient.get<AuditLogsResponse>(
      '/audit/logs'
    );

    return response.data.data;
  } catch (error) {
    console.error('Error obteniendo logs de auditoría:', error);

    throw new Error('No se pudieron obtener los logs de auditoría');
  }
};

export const auditService = {
  getAuditLogs,
};