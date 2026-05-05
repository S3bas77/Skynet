import { toLocal } from '../utils/timezone';
import type { ServerSnapshot } from '../types/entities';

/**
 * Servicio de métricas del servidor.
 *
 * Este servicio simula métricas básicas del servidor para el dashboard.
 * En producción, se reemplazaría con llamadas reales al sistema.
 */

/**
 * Recopila métricas simuladas del servidor.
 *
 * @returns Un objeto ServerSnapshot con métricas mockeadas.
 */
export const collectMetrics = (): ServerSnapshot => {
  const now = new Date();

  try {
    // Simular métricas con valores realistas
    const server_status: 'healthy' | 'degraded' | 'offline' = 'healthy'; // Siempre healthy para MVP

    const ram_used_percent = Math.floor(Math.random() * 80) + 10; // 10-90%
    const swap_used_percent = Math.floor(Math.random() * 50); // 0-50%
    const disk_used_percent = Math.floor(Math.random() * 70) + 20; // 20-90%
    const process_count = Math.floor(Math.random() * 200) + 50; // 50-250
    const mounted_filesystems_count = Math.floor(Math.random() * 5) + 1; // 1-5

    const captured_at = toLocal(now);
    const server_time = toLocal(now);

    return {
      server_status,
      ram_used_percent,
      swap_used_percent,
      disk_used_percent,
      process_count,
      mounted_filesystems_count,
      captured_at,
      server_time,
    };
  } catch (error) {
    // En caso de error, devolver valores por defecto
    console.error('Error al recopilar métricas:', error);
    return {
      server_status: 'offline',
      ram_used_percent: null,
      swap_used_percent: null,
      disk_used_percent: null,
      process_count: null,
      mounted_filesystems_count: null,
      captured_at: toLocal(now),
      server_time: toLocal(now),
    };
  }
};