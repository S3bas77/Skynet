import apiClient from './apiClient';

export interface DashboardResponse {
  total_users: number | null;
  active_users: number | null;
  total_groups: number | null;

  server_status: string;

  ram_used_percent: number | null;
  swap_used_percent: number | null;
  disk_used_percent: number | null;

  process_count: number | null;
  mounted_filesystems_count: number | null;

  server_time: string;
  captured_at: string;

  client_ip?: string;

  web_server?: string;
  runtime_version?: string;
  database_version?: string;
}

export const dashboardService = {
  async getDashboard(): Promise<DashboardResponse> {
    const response = await apiClient.get('/dashboard');

    return response.data.data ?? response.data;
  },
};