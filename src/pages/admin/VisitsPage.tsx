import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  List,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { ConfirmModal } from '../../components/ConfirmModal';
import { useAuth } from '../../modules/auth/AuthContext';
import {
  createVisita,
  deleteVisita,
  subscribeToAsesoresPublicos,
  subscribeToClientesCRM,
  subscribeToStaffPropiedades,
  subscribeToVisitas,
  updateVisita,
} from '../../services/realestateService';
import type {
  AsesorPublico,
  ClienteCRM,
  EstadoVisita,
  Propiedad,
  Visita,
} from '../../types/domain';
import { getEstadoVisitaLabel } from '../../utils/formatters';

const ESTADOS_VISITA: EstadoVisita[] = [
  'programada',
  'confirmada',
  'reprogramada',
  'realizada',
  'cancelada',
];

const WEEKDAYS_ES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export function VisitsPage() {
  const { account } = useAuth();
  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [propiedades, setPropiedades] = useState<Propiedad[]>([]);
  const [clientes, setClientes] = useState<ClienteCRM[]>([]);
  const [asesores, setAsesores] = useState<AsesorPublico[]>([]);

  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [estadoFilter, setEstadoFilter] = useState<'todos' | EstadoVisita>('todos');
  const [monthCursor, setMonthCursor] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<Visita | null>(null);
  const [toDelete, setToDelete] = useState<Visita | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const [propiedadId, setPropiedadId] = useState<string>('');
  const [clienteId, setClienteId] = useState<string>('');
  const [clienteNombre, setClienteNombre] = useState<string>('');
  const [asesorId, setAsesorId] = useState<string>('');
  const [fecha, setFecha] = useState<string>(new Date().toISOString().slice(0, 10));
  const [hora, setHora] = useState<string>('10:00');
  const [direccion, setDireccion] = useState<string>('');
  const [estado, setEstado] = useState<EstadoVisita>('programada');
  const [observaciones, setObservaciones] = useState<string>('');
  const [resultado, setResultado] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!account) return;
    const u1 = subscribeToVisitas(account, setVisitas, (err) => {
      setErrorMsg(err.message);
    });
    const u2 = subscribeToStaffPropiedades(account, setPropiedades, () => {});
    const u3 = subscribeToClientesCRM(account, setClientes, () => {});
    const u4 = subscribeToAsesoresPublicos(setAsesores);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, [account]);

  const filteredVisitas = useMemo(() => {
    if (estadoFilter === 'todos') return visitas;
    return visitas.filter((v) => v.estado === estadoFilter);
  }, [visitas, estadoFilter]);

  const calendarCells = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const totalDays = new Date(year, month + 1, 0).getDate();
    // Monday-first offset (0=Mon .. 6=Sun)
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells: { dateStr: string | null; dayNum: number | null }[] = [];
    for (let i = 0; i < startOffset; i += 1) {
      cells.push({ dateStr: null, dayNum: null });
    }
    for (let d = 1; d <= totalDays; d += 1) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ dateStr: `${year}-${mm}-${dd}`, dayNum: d });
    }
    return cells;
  }, [monthCursor]);

  if (!account) return null;

  const openModal = (item: Visita | null, presetDate?: string) => {
    setEditing(item);
    setErrorMsg(null);
    if (item) {
      setPropiedadId(item.propiedadId);
      setClienteId(item.clienteId);
      setClienteNombre(item.clienteNombre);
      setAsesorId(item.asesorId);
      setFecha(item.fecha);
      setHora(item.hora);
      setDireccion(item.direccion);
      setEstado(item.estado);
      setObservaciones(item.observaciones);
      setResultado(item.resultado);
    } else {
      const firstProp = propiedades[0];
      setPropiedadId(firstProp?.id ?? '');
      setClienteId('');
      setClienteNombre('');
      setAsesorId(account.uid);
      setFecha(presetDate || new Date().toISOString().slice(0, 10));
      setHora('10:00');
      setDireccion(firstProp?.direccion || '');
      setEstado('programada');
      setObservaciones('');
      setResultado('');
    }
    setModalOpen(true);
  };

  const handleSelectPropiedad = (id: string) => {
    setPropiedadId(id);
    const found = propiedades.find((p) => p.id === id);
    if (found && !direccion) {
      setDireccion(
        found.direccion || `${found.barrio}, ${found.municipio}`,
      );
    }
  };

  const handleSelectCliente = (id: string) => {
    setClienteId(id);
    const found = clientes.find((c) => c.id === id);
    if (found) {
      setClienteNombre(found.nombreCompleto);
    }
  };

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!propiedadId) {
      setErrorMsg('Selecciona una propiedad.');
      return;
    }
    if (clienteNombre.trim().length < 2) {
      setErrorMsg('Ingresa el nombre del cliente.');
      return;
    }
    const prop = propiedades.find((p) => p.id === propiedadId);
    const propTitulo = prop?.titulo || editing?.propiedadTitulo || 'Inmueble';
    const targetAsesor =
      account.rol === 'superadmin' && asesorId ? asesorId : account.uid;

    setSaving(true);
    try {
      if (editing) {
        await updateVisita(editing.id, {
          propiedadId,
          propiedadTitulo: propTitulo,
          clienteId,
          clienteNombre: clienteNombre.trim(),
          asesorId: targetAsesor,
          fecha,
          hora,
          direccion: direccion.trim(),
          estado,
          observaciones: observaciones.trim(),
          resultado: resultado.trim(),
        });
      } else {
        await createVisita({
          propiedadId,
          propiedadTitulo: propTitulo,
          clienteId,
          clienteNombre: clienteNombre.trim(),
          asesorId: targetAsesor,
          fecha,
          hora,
          direccion: direccion.trim(),
          estado,
          observaciones: observaciones.trim(),
          resultado: resultado.trim(),
          esDemo: false,
        });
      }
      setModalOpen(false);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo guardar la visita.',
      );
    } finally {
      setSaving(false);
    }
  };

  const monthLabel = new Intl.DateTimeFormat('es-CO', {
    month: 'long',
    year: 'numeric',
  }).format(monthCursor);

  return (
    <AdminLayout
      title="Agenda de Visitas"
      actionLabel="Programar visita"
      onAction={() => openModal(null)}
    >
      <div className="bg-white border border-stone-200 rounded-xl p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <select
            value={estadoFilter}
            onChange={(e) =>
              setEstadoFilter(e.target.value as 'todos' | EstadoVisita)
            }
            className="px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
          >
            <option value="todos">Todos los estados</option>
            {ESTADOS_VISITA.map((est) => (
              <option key={est} value={est}>
                {getEstadoVisitaLabel(est)}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex items-center p-1 bg-stone-100 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md ${
              viewMode === 'calendar'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Calendario</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md ${
              viewMode === 'list'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600'
            }`}
          >
            <List className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Listado</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-4 p-3.5 text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
          {errorMsg}
        </div>
      )}

      {viewMode === 'calendar' ? (
        <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-stone-900 capitalize">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setMonthCursor(
                    (d) => new Date(d.getFullYear(), d.getMonth() - 1, 1),
                  )
                }
                className="p-2 border border-stone-200 rounded-lg hover:bg-stone-50"
                aria-label="Mes anterior"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setMonthCursor(
                    (d) => new Date(d.getFullYear(), d.getMonth() + 1, 1),
                  )
                }
                className="p-2 border border-stone-200 rounded-lg hover:bg-stone-50"
                aria-label="Mes siguiente"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-px bg-stone-200 border border-stone-200 rounded-lg overflow-hidden">
            {WEEKDAYS_ES.map((day) => (
              <div
                key={day}
                className="bg-stone-50 py-2 text-center text-xs font-medium text-stone-500"
              >
                {day}
              </div>
            ))}
            {calendarCells.map((cell, idx) => {
              const dayVisits = cell.dateStr
                ? filteredVisitas.filter((v) => v.fecha === cell.dateStr)
                : [];
              return (
                <div
                  key={`${cell.dateStr ?? 'empty'}-${idx}`}
                  className={`min-h-[96px] bg-white p-1.5 flex flex-col ${
                    cell.dateStr ? 'hover:bg-stone-50/50' : 'bg-stone-50/40'
                  }`}
                >
                  {cell.dayNum !== null && cell.dateStr && (
                    <>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-mono text-stone-600 tabular-nums">
                          {cell.dayNum}
                        </span>
                        <button
                          type="button"
                          onClick={() => openModal(null, cell.dateStr ?? undefined)}
                          className="text-[10px] text-stone-400 hover:text-emerald-900"
                        >
                          +
                        </button>
                      </div>
                      <div className="space-y-1">
                        {dayVisits.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => openModal(v)}
                            className={`w-full text-left px-1.5 py-1 rounded text-[10px] truncate border ${
                              v.estado === 'cancelada'
                                ? 'bg-stone-100 text-stone-400 border-stone-200 line-through'
                                : v.estado === 'realizada'
                                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                                  : 'bg-amber-50 text-amber-900 border-amber-200'
                            }`}
                          >
                            <span className="font-mono">{v.hora}</span>{' '}
                            {v.clienteNombre}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-xs font-medium text-stone-500">
                  <th className="py-3 px-4">Fecha y hora</th>
                  <th className="py-3 px-4">Inmueble</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {filteredVisitas.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 px-4 text-center text-sm text-stone-500"
                    >
                      No hay visitas programadas.
                    </td>
                  </tr>
                ) : (
                  filteredVisitas.map((v) => (
                    <tr key={v.id} className="hover:bg-stone-50/70">
                      <td className="py-3 px-4 font-mono text-xs text-stone-800 whitespace-nowrap tabular-nums">
                        {v.fecha} · {v.hora}
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <p className="font-medium text-stone-900 truncate">
                          {v.propiedadTitulo}
                        </p>
                        <p className="text-xs text-stone-500 truncate">
                          {v.direccion || 'Dirección por confirmar'}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-700">
                        {v.clienteNombre}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={`Estado de visita ${v.clienteNombre}`}
                          value={v.estado}
                          onChange={(e) =>
                            void updateVisita(v.id, {
                              estado: e.target.value as EstadoVisita,
                            })
                          }
                          className="px-2 py-1 text-xs bg-stone-50 border border-stone-200 rounded-lg"
                        >
                          {ESTADOS_VISITA.map((est) => (
                            <option key={est} value={est}>
                              {getEstadoVisitaLabel(est)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openModal(v)}
                            className="p-1.5 text-stone-400 hover:text-stone-900"
                            aria-label="Editar visita"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setToDelete(v)}
                            className="p-1.5 text-stone-400 hover:text-red-600"
                            aria-label="Eliminar visita"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="visita-modal-title"
        >
          <div className="bg-white border border-stone-200 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2
                id="visita-modal-title"
                className="text-base font-semibold text-stone-900"
              >
                {editing ? 'Editar o reprogramar visita' : 'Programar visita'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-stone-400 hover:text-stone-900"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {errorMsg && (
              <div className="mb-3 p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Propiedad *
                </label>
                <select
                  required
                  value={propiedadId}
                  onChange={(e) => handleSelectPropiedad(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                >
                  <option value="">Selecciona inmueble...</option>
                  {propiedades.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.codigo} — {p.titulo}
                    </option>
                  ))}
                </select>
              </div>

              {clientes.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Vincular cliente del CRM (opcional)
                  </label>
                  <select
                    value={clienteId}
                    onChange={(e) => handleSelectCliente(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  >
                    <option value="">Ingreso manual</option>
                    {clientes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombreCompleto} ({c.telefono})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Nombre del cliente *
                </label>
                <input
                  type="text"
                  required
                  value={clienteNombre}
                  onChange={(e) => setClienteNombre(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Fecha *
                  </label>
                  <input
                    type="date"
                    required
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Hora *
                  </label>
                  <input
                    type="time"
                    required
                    value={hora}
                    onChange={(e) => setHora(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Dirección / Punto de encuentro
                </label>
                <input
                  type="text"
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Estado
                  </label>
                  <select
                    value={estado}
                    onChange={(e) => setEstado(e.target.value as EstadoVisita)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  >
                    {ESTADOS_VISITA.map((est) => (
                      <option key={est} value={est}>
                        {getEstadoVisitaLabel(est)}
                      </option>
                    ))}
                  </select>
                </div>

                {account.rol === 'superadmin' && asesores.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      Asesor asignado
                    </label>
                    <select
                      value={asesorId}
                      onChange={(e) => setAsesorId(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                    >
                      <option value={account.uid}>{account.nombre}</option>
                      {asesores
                        .filter((a) => a.uid !== account.uid)
                        .map((a) => (
                          <option key={a.uid} value={a.uid}>
                            {a.nombre}
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Observaciones previas
                </label>
                <textarea
                  rows={2}
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Resultado de la visita
                </label>
                <input
                  type="text"
                  value={resultado}
                  onChange={(e) => setResultado(e.target.value)}
                  placeholder="Ej. Cliente interesado, presentará oferta escrita"
                  className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-900 rounded-lg hover:opacity-90 disabled:opacity-60"
                >
                  {saving ? 'Guardando...' : 'Guardar visita'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(toDelete)}
        title="Eliminar visita"
        description={`Se eliminará la visita de «${toDelete?.clienteNombre ?? ''}» programada para el ${toDelete?.fecha ?? ''}.`}
        confirmLabel="Eliminar"
        isSubmitting={isDeleting}
        onConfirm={() => {
          if (!toDelete) return;
          setIsDeleting(true);
          deleteVisita(toDelete.id)
            .then(() => setToDelete(null))
            .finally(() => setIsDeleting(false));
        }}
        onCancel={() => setToDelete(null)}
      />
    </AdminLayout>
  );
}
