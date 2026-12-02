import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useAuth } from '../../modules/auth/AuthContext';
import { subscribeToAuditoria } from '../../services/realestateService';
import type { AuditoriaEvento } from '../../types/domain';
import { formatTimestampEs } from '../../utils/formatters';

export function AuditLogPage() {
  const { account } = useAuth();
  const [events, setEvents] = useState<AuditoriaEvento[]>([]);
  const [search, setSearch] = useState<string>('');
  const [entidadFilter, setEntidadFilter] = useState<string>('todas');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!account || account.rol !== 'superadmin') return;
    const unsub = subscribeToAuditoria(setEvents, (err) => {
      setErrorMsg(err.message);
    });
    return () => unsub();
  }, [account]);

  const entidades = useMemo(() => {
    const set = new Set<string>();
    events.forEach((e) => set.add(e.entidad));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [events]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      if (entidadFilter !== 'todas' && e.entidad !== entidadFilter) return false;
      if (q) {
        return (
          e.usuarioNombre.toLowerCase().includes(q) ||
          e.accion.toLowerCase().includes(q) ||
          e.detalle.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [events, search, entidadFilter]);

  if (!account) return null;

  return (
    <AdminLayout title="Registro de Auditoría">
      <div className="bg-white border border-stone-200 rounded-xl p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar por usuario, acción o detalle..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
          />
        </div>

        <select
          value={entidadFilter}
          onChange={(e) => setEntidadFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
        >
          <option value="todas">Todas las entidades</option>
          {entidades.map((ent) => (
            <option key={ent} value={ent}>
              {ent}
            </option>
          ))}
        </select>
      </div>

      {errorMsg && (
        <div className="mb-4 p-3.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl">
          {errorMsg}
        </div>
      )}

      <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200 text-xs font-medium text-stone-500">
                <th className="py-3 px-4">Fecha</th>
                <th className="py-3 px-4">Usuario / Rol</th>
                <th className="py-3 px-4">Acción</th>
                <th className="py-3 px-4">Entidad</th>
                <th className="py-3 px-4">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 px-4 text-center text-sm text-stone-500"
                  >
                    No hay eventos de auditoría registrados todavía.
                  </td>
                </tr>
              ) : (
                filtered.map((ev) => (
                  <tr key={ev.id} className="hover:bg-stone-50/70">
                    <td className="py-3 px-4 font-mono text-stone-500 whitespace-nowrap">
                      {formatTimestampEs(ev.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-stone-900">
                        {ev.usuarioNombre}
                      </p>
                      <p className="text-stone-400">{ev.rol}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-emerald-900 whitespace-nowrap">
                      {ev.accion}
                    </td>
                    <td className="py-3 px-4 font-mono text-stone-600 whitespace-nowrap">
                      {ev.entidad}
                    </td>
                    <td className="py-3 px-4 text-stone-700">{ev.detalle}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
