import apiClient from './apiClient';

export interface AuditLog {
  id: string;
  action: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  entity: string;
  entityId: string;
  createdAt: string;
  details?: unknown;
}

interface RawAuditLog {
  id: string;
  actionType: string;
  actor?: {
    id: string;
    fullName: string;
    email: string;
  } | null;
  targetType?: string | null;
  targetId?: string | null;
  createdAt: string;
  detailsJson?: unknown;
}

export type AuditLogsFilter = {
  userId?: string;
  action?: string;
  entityType?: string;
  entity?: string;
  startDate?: string;
  endDate?: string;
};

export type AuditLogsResponse = {
  data: AuditLog[];
  total: number;
  page: number;
  limit: number;
};

export const getAuditLogs = async (
  page = 1,
  limit = 20,
  filter: AuditLogsFilter = {}
): Promise<AuditLogsResponse> => {
  try {
    const params = { page, limit, ...filter };
    const response = await apiClient.get('/audit-logs', { params });

    const payload = response.data?.data || response.data || {};

    const rawList: RawAuditLog[] = (payload && Array.isArray(payload.data) ? payload.data : payload) || [];

    const mapped: AuditLog[] = rawList.map((raw) => ({
      id: raw.id,
      action: raw.actionType,
      userId: raw.actor?.id ?? 'Sistema',
      userName: raw.actor?.fullName ?? 'Sistema',
      userEmail: raw.actor?.email ?? '',
      entity: raw.targetType ?? 'Sistema',
      entityId: raw.targetId ?? '',
      createdAt: raw.createdAt,
      details: raw.detailsJson,
    }));

    return {
      data: mapped,
      total: payload.total ?? mapped.length,
      page: payload.page ?? page,
      limit: payload.limit ?? limit,
    };
  } catch (error) {
    console.error('Error obteniendo logs de auditoría:', error);
    throw new Error('No se pudieron obtener los logs de auditoría');
  }
};

export const auditService = {
  getAuditLogs,
};
