import React, { useEffect, useMemo, useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { getAuditLogs, type AuditLog, type AuditLogsResponse } from '../../services/audit.service';

const formatTimestamp = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getSeverityBadge = (action: string) => {
  const a = (action || '').toLowerCase();
  if (/delete|remove|block|unblock/.test(a)) return { label: 'DELETE', className: 'bg-rose-100 text-rose-700' };
  if (/create|add|register|reset|unlock/.test(a)) return { label: 'CREATE', className: 'bg-emerald-100 text-emerald-800' };
  if (/update|edit|modify/.test(a)) return { label: 'UPDATE', className: 'bg-amber-100 text-amber-800' };
  if (/login/.test(a)) return { label: 'LOGIN', className: 'bg-sky-100 text-sky-800' };
  if (/logout/.test(a)) return { label: 'LOGOUT', className: 'bg-slate-100 text-slate-800' };
  return { label: 'ACTION', className: 'bg-slate-50 text-slate-700' };
};

const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(20);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterEvent, setFilterEvent] = useState('');
  const [filterUser, setFilterUser] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const fetchLogs = async (p = page) => {
    try {
      setLoading(true);
      setError(null);

      const endDateParam = dateTo ? `${dateTo}T23:59:59` : undefined;

      const filter = {
        action: filterEvent || undefined,
        userId: filterUser || undefined,
        startDate: dateFrom || undefined,
        endDate: endDateParam,
      };

      const res: AuditLogsResponse = await getAuditLogs(p, limit, filter);
      setLogs(res.data);
      setTotal(res.total);
      setPage(res.page);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error fetching audit logs';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchLogs(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const eventOptions = useMemo(() => Array.from(new Set(logs.map((l) => l.action))).sort(), [logs]);

  const userOptions = useMemo(() => {
    const map = new Map<string, string>();
    logs.forEach((l) => map.set(l.userId, l.userName ?? l.userId));
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return logs;
    return logs.filter((log) => [log.action, log.userName ?? '', log.userId, log.entity, log.entityId]
      .join(' ')
      .toLowerCase()
      .includes(term));
  }, [logs, searchTerm]);

  const resetFilters = () => {
    setSearchTerm('');
    setFilterEvent('');
    setFilterUser('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  return (
    <DashboardLayout
      title="Registros de Auditoría"
      subtitle="Monitorea las acciones y recursos del sistema SkyNet"
      actions={<Button variant="secondary" size="sm" onClick={() => void fetchLogs()} disabled={loading}>Actualizar</Button>}
    >
      <div className="w-full space-y-6">
        <Card padding="lg" className="border-slate-200">
          <CardHeader
            title="Filtros básicos"
            subtitle="Filtra los registros por acción, usuario o fecha para encontrar resultados rápidamente."
            action={<Button variant="ghost" size="sm" onClick={resetFilters}>Limpiar</Button>}
          />

          <div className="grid gap-4 lg:grid-cols-5 mt-2">
            <div className="space-y-2 lg:col-span-2">
              <label className="text-sm font-medium text-slate-700">Buscar</label>
              <Input placeholder="Buscar acción, usuario o entidad" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Tipo de evento</label>
              <select value={filterEvent} onChange={(e) => setFilterEvent(e.target.value)} className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100">
                <option value="">Todos los eventos</option>
                {eventOptions.map((ev) => <option key={ev} value={ev}>{ev}</option>)}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Usuario</label>
              <select value={filterUser} onChange={(e) => setFilterUser(e.target.value)} className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100">
                <option value="">Todos los usuarios</option>
                {userOptions.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Fecha desde</label>
              <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Fecha hasta</label>
              <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
            </div>
          </div>
        </Card>

        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
            <div className="animate-pulse space-y-3">
              <div className="h-4 w-1/3 mx-auto rounded bg-slate-200" />
              <div className="h-6 w-full rounded bg-slate-100" />
              <div className="h-6 w-full rounded bg-slate-100" />
              <div className="h-6 w-full rounded bg-slate-100" />
            </div>
            <div className="mt-3">Cargando registros de auditoría...</div>
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">{error}</div>
        ) : filteredLogs.length === 0 ? (
          <Card padding="lg" className="border-dashed border-slate-300 text-center text-slate-700">
            <div className="py-8">
              <svg className="mx-auto h-12 w-12 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 13l3 3L22 4" />
              </svg>
              <p className="text-base font-semibold mt-4">No se encontraron logs</p>
              <p className="mt-2 text-sm text-slate-500">Ajusta los filtros o actualiza para ver registros disponibles.</p>
            </div>
          </Card>
        ) : (
          <Card padding="none" className="overflow-hidden border-slate-200 shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-left text-sm text-slate-700">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="border-b border-slate-200 px-4 py-3 font-semibold uppercase tracking-[0.12em]">Acción</th>
                    <th className="border-b border-slate-200 px-4 py-3 font-semibold uppercase tracking-[0.12em]">Usuario</th>
                    <th className="border-b border-slate-200 px-4 py-3 font-semibold uppercase tracking-[0.12em]">Fecha</th>
                    <th className="border-b border-slate-200 px-4 py-3 font-semibold uppercase tracking-[0.12em]">Entidad</th>
                    <th className="border-b border-slate-200 px-4 py-3 font-semibold uppercase tracking-[0.12em]">Detalles</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {filteredLogs.map((log) => {
                    const severity = getSeverityBadge(log.action);
                    return (
                      <tr key={log.id} className="border-b border-slate-200 last:border-b-0 hover:bg-slate-50">
                        <td className="px-4 py-4 align-top">
                          <div className="flex items-center gap-3">
                            <span role="status" aria-label={`Acción ${severity.label}`} className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${severity.className}`}>{severity.label}</span>
                          </div>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <div>
                            <p className="font-medium text-slate-900">{log.userName ?? 'Desconocido'}</p>
                            <p className="text-xs text-slate-500">{log.userEmail ? log.userEmail : log.userId}</p>
                          </div>
                        </td>

                        <td className="px-4 py-4 text-slate-500 align-top">{formatTimestamp(log.createdAt)}</td>

                        <td className="px-4 py-4 align-top">
                          <div className="space-y-1 max-w-[260px]">
                            <p className="font-medium text-slate-900 truncate">{log.entity}</p>
                            <p className="text-xs text-slate-500 truncate">ID {log.entityId}</p>
                          </div>
                        </td>

                        <td className="px-4 py-4 align-top">
                          {log.details ? (
                            <details className="group">
                              <summary className="cursor-pointer text-xs font-medium text-sky-600 hover:text-sky-700">Ver detalles</summary>
                              <pre className="mt-2 max-w-[420px] overflow-auto rounded-2xl bg-slate-900 p-3 text-[11px] text-slate-100">{JSON.stringify(log.details, null, 2)}</pre>
                            </details>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">Sin detalles</span>
                          )}
                        </td>


                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 bg-white p-4">
              <div className="text-sm text-slate-600">Mostrando página {page} — {total} registros</div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" onClick={() => { if (page > 1) setPage(page - 1); }} disabled={page <= 1}>Anterior</Button>
                <div className="text-sm text-slate-600">Página {page} / {Math.max(1, Math.ceil(total / limit))}</div>
                <Button size="sm" variant="ghost" onClick={() => { if (page * limit < total) setPage(page + 1); }} disabled={page * limit >= total}>Siguiente</Button>
              </div>
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AuditLogsPage;
