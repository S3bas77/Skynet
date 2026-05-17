import React, { useEffect, useMemo, useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { getAuditLogs, type AuditLog } from '../../services/audit.service';

const formatTimestamp = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getSeverityBadge = (action: string) => {
  const normalized = action.toLowerCase();

  if (/delete|remove|block|unblock/i.test(normalized)) {
    return {
      label: 'Crítica',
      className: 'bg-rose-100 text-rose-700',
    };
  }

  if (/create|add|register|reset|unlock/i.test(normalized)) {
    return {
      label: 'Alta',
      className: 'bg-amber-100 text-amber-700',
    };
  }

  if (/update|edit|modify|login|logout|auth|password/i.test(normalized)) {
    return {
      label: 'Media',
      className: 'bg-sky-100 text-sky-700',
    };
  }

  return {
    label: 'General',
    className: 'bg-slate-100 text-slate-700',
  };
};

const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEvent, setFilterEvent] = useState('');
  const [filterUser, setFilterUser] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getAuditLogs();
      setLogs(response);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudieron obtener los logs de auditoría';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchLogs();
  }, []);

  const eventOptions = useMemo(
    () => Array.from(new Set(logs.map((log) => log.action))).sort(),
    [logs]
  );

  const userOptions = useMemo(
    () => Array.from(new Set(logs.map((log) => log.userId))).sort(),
    [logs]
  );

  const filteredLogs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return logs.filter((log) => {
      const matchesSearch =
        !term ||
        [log.action, log.userId, log.entity, log.entityId]
          .join(' ')
          .toLowerCase()
          .includes(term);

      const matchesEvent = !filterEvent || log.action === filterEvent;
      const matchesUser = !filterUser || log.userId === filterUser;

      const logDate = new Date(log.createdAt);
      const startDate = dateFrom ? new Date(dateFrom) : null;
      const endDate = dateTo ? new Date(dateTo) : null;

      const matchesDateFrom = !startDate || logDate >= startDate;
      const matchesDateTo = !endDate || logDate <= endDate;

      return matchesSearch && matchesEvent && matchesUser && matchesDateFrom && matchesDateTo;
    });
  }, [logs, searchTerm, filterEvent, filterUser, dateFrom, dateTo]);

  const resetFilters = () => {
    setSearchTerm('');
    setFilterEvent('');
    setFilterUser('');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <DashboardLayout
      title="Registros de Auditoría"
      subtitle="Monitorea las acciones y recursos del sistema SkyNet"
      actions={
        <Button variant="secondary" size="sm" onClick={fetchLogs} disabled={loading}>
          Actualizar
        </Button>
      }
    >
      <div className="w-full space-y-6">
        <Card padding="lg" className="border-slate-200">
          <CardHeader
            title="Filtros básicos"
            subtitle="Filtra los registros por acción, usuario o fecha para encontrar resultados rápidamente."
            action={
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Limpiar
              </Button>
            }
          />

          <div className="grid gap-4 lg:grid-cols-5">
            <div className="space-y-2 lg:col-span-2">
              <label className="text-sm font-medium text-slate-700">Buscar</label>
              <Input
                placeholder="Buscar acción, usuario o entidad"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Tipo de evento</label>
              <select
                value={filterEvent}
                onChange={(event) => setFilterEvent(event.target.value)}
                className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              >
                <option value="">Todos los eventos</option>
                {eventOptions.map((eventType) => (
                  <option key={eventType} value={eventType}>
                    {eventType}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Usuario</label>
              <select
                value={filterUser}
                onChange={(event) => setFilterUser(event.target.value)}
                className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              >
                <option value="">Todos los usuarios</option>
                {userOptions.map((userId) => (
                  <option key={userId} value={userId}>
                    {userId}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Fecha desde</label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(event) => setDateFrom(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Fecha hasta</label>
              <Input
                type="date"
                value={dateTo}
                onChange={(event) => setDateTo(event.target.value)}
              />
            </div>
          </div>
        </Card>

        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
            Cargando registros de auditoría...
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
            {error}
          </div>
        ) : filteredLogs.length === 0 ? (
          <Card padding="lg" className="border-dashed border-slate-300 text-center text-slate-700">
            <p className="text-base font-semibold">No se encontraron logs</p>
            <p className="mt-2 text-sm text-slate-500">
              Ajusta los filtros o actualiza para ver los registros disponibles.
            </p>
          </Card>
        ) : (
          <Card padding="none" className="overflow-hidden border-slate-200">
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-left text-sm text-slate-700">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="border-b border-slate-200 px-4 py-3 font-semibold uppercase tracking-[0.12em]">Acción</th>
                    <th className="border-b border-slate-200 px-4 py-3 font-semibold uppercase tracking-[0.12em]">Usuario</th>
                    <th className="border-b border-slate-200 px-4 py-3 font-semibold uppercase tracking-[0.12em]">Fecha</th>
                    <th className="border-b border-slate-200 px-4 py-3 font-semibold uppercase tracking-[0.12em]">Entidad / Recurso</th>
                    <th className="border-b border-slate-200 px-4 py-3 font-semibold uppercase tracking-[0.12em]">Tipo</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {filteredLogs.map((log) => {
                    const severity = getSeverityBadge(log.action);
                    return (
                      <tr key={log.id} className="border-b border-slate-200 last:border-b-0 hover:bg-slate-50">
                        <td className="px-4 py-4 text-slate-900 font-medium">{log.action}</td>
                        <td className="px-4 py-4">{log.userId}</td>
                        <td className="px-4 py-4 text-slate-500">{formatTimestamp(log.createdAt)}</td>
                        <td className="px-4 py-4">
                          <div className="space-y-1">
                            <p className="font-medium text-slate-900">{log.entity}</p>
                            <p className="text-xs text-slate-500">ID {log.entityId}</p>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`inline-flex rounded-full px-3 py-1 text-[11px] font-semibold ${severity.className}`}>
                            {severity.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AuditLogsPage;