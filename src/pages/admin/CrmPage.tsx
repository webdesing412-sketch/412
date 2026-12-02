import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Columns3,
  Inbox,
  List,
  MessageSquarePlus,
  Pencil,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { ConfirmModal } from '../../components/ConfirmModal';
import { useAuth } from '../../modules/auth/AuthContext';
import {
  createClienteCRM,
  createVisita,
  deleteClienteCRM,
  findDuplicateCliente,
  markConsultaProcesada,
  subscribeToAsesoresPublicos,
  subscribeToClientesCRM,
  subscribeToConsultasPublicas,
  subscribeToStaffPropiedades,
  updateClienteCRM,
} from '../../services/realestateService';
import type {
  AsesorPublico,
  ClienteCRM,
  ConsultaPublica,
  EstadoClienteCRM,
  OperacionTipo,
  Propiedad,
  TipoCliente,
} from '../../types/domain';
import {
  formatCOP,
  formatDateTimeIsoEs,
  getEstadoClienteLabel,
  getOperacionLabel,
} from '../../utils/formatters';
import { isValidEmail, isValidPhone } from '../../utils/validation';

const ESTADOS_CRM: EstadoClienteCRM[] = [
  'nuevo',
  'contactado',
  'interesado',
  'visita_programada',
  'en_negociacion',
  'cerrado',
  'descartado',
];

const TIPOS_CLIENTE: TipoCliente[] = [
  'Comprador',
  'Arrendatario',
  'Inversionista',
  'Propietario',
];

export function CrmPage() {
  const { account } = useAuth();
  const [clientes, setClientes] = useState<ClienteCRM[]>([]);
  const [consultas, setConsultas] = useState<ConsultaPublica[]>([]);
  const [propiedades, setPropiedades] = useState<Propiedad[]>([]);
  const [asesores, setAsesores] = useState<AsesorPublico[]>([]);

  const [viewMode, setViewMode] = useState<'kanban' | 'list' | 'inbox'>('kanban');
  const [search, setSearch] = useState<string>('');
  const [estadoFilter, setEstadoFilter] = useState<'todos' | EstadoClienteCRM>('todos');
  const [asesorFilter, setAsesorFilter] = useState<string>('todos');

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<ClienteCRM | null>(null);
  const [toDelete, setToDelete] = useState<ClienteCRM | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Form states
  const [nombreCompleto, setNombreCompleto] = useState<string>('');
  const [telefono, setTelefono] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [ciudad, setCiudad] = useState<string>('Bogotá D.C.');
  const [tipoCliente, setTipoCliente] = useState<TipoCliente>('Comprador');
  const [propiedadId, setPropiedadId] = useState<string>('');
  const [presupuesto, setPresupuesto] = useState<string>('0');
  const [operacionDeseada, setOperacionDeseada] = useState<OperacionTipo>('venta');
  const [asesorId, setAsesorId] = useState<string>('');
  const [fuente, setFuente] = useState<string>('Portal web');
  const [estado, setEstado] = useState<EstadoClienteCRM>('nuevo');
  const [observaciones, setObservaciones] = useState<string>('');
  const [newNote, setNewNote] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!account) return;
    const u1 = subscribeToClientesCRM(account, setClientes, (err) => {
      setErrorMsg(err.message);
    });
    const u2 = subscribeToConsultasPublicas(account, setConsultas);
    const u3 = subscribeToStaffPropiedades(account, setPropiedades, () => {});
    const u4 = subscribeToAsesoresPublicos(setAsesores);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, [account]);

  const pendingConsultas = useMemo(
    () => consultas.filter((c) => !c.procesada),
    [consultas],
  );

  const filteredClientes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clientes.filter((c) => {
      if (estadoFilter !== 'todos' && c.estado !== estadoFilter) return false;
      if (asesorFilter !== 'todos' && c.asesorId !== asesorFilter) return false;
      if (q) {
        return (
          c.nombreCompleto.toLowerCase().includes(q) ||
          c.telefono.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.ciudad.toLowerCase().includes(q) ||
          c.propiedadCodigo.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [clientes, search, estadoFilter, asesorFilter]);

  const duplicateWarning = useMemo(() => {
    if (!modalOpen) return null;
    if (!telefono.trim() && !email.trim()) return null;
    return findDuplicateCliente(clientes, telefono, email, editing?.id);
  }, [modalOpen, clientes, telefono, email, editing]);

  if (!account) return null;

  const actor = { uid: account.uid, nombre: account.nombre, rol: account.rol };

  const openModal = (item: ClienteCRM | null) => {
    setEditing(item);
    setErrorMsg(null);
    setNewNote('');
    if (item) {
      setNombreCompleto(item.nombreCompleto);
      setTelefono(item.telefono);
      setEmail(item.email);
      setCiudad(item.ciudad);
      setTipoCliente(item.tipoCliente);
      setPropiedadId(item.propiedadId);
      setPresupuesto(String(item.presupuesto || 0));
      setOperacionDeseada(item.operacionDeseada);
      setAsesorId(item.asesorId);
      setFuente(item.fuente);
      setEstado(item.estado);
      setObservaciones(item.observaciones);
    } else {
      setNombreCompleto('');
      setTelefono('');
      setEmail('');
      setCiudad('Bogotá D.C.');
      setTipoCliente('Comprador');
      setPropiedadId('');
      setPresupuesto('0');
      setOperacionDeseada('venta');
      setAsesorId(account.uid);
      setFuente('Portal web');
      setEstado('nuevo');
      setObservaciones('');
    }
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    if (nombreCompleto.trim().length < 2) {
      setErrorMsg('El nombre completo debe tener al menos 2 caracteres.');
      return;
    }
    if (!isValidPhone(telefono)) {
      setErrorMsg('Ingresa un teléfono válido (7 a 15 dígitos).');
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMsg('El correo electrónico no tiene un formato válido.');
      return;
    }

    const selectedProp = propiedades.find((p) => p.id === propiedadId);
    const updatedHistorial = editing ? [...editing.historial] : [];
    if (newNote.trim()) {
      updatedHistorial.unshift({
        fechaIso: new Date().toISOString(),
        usuarioNombre: account.nombre,
        nota: newNote.trim(),
      });
    }

    const targetAsesorId =
      account.rol === 'superadmin' && asesorId ? asesorId : account.uid;

    setSaving(true);
    try {
      if (editing) {
        await updateClienteCRM(editing.id, {
          nombreCompleto: nombreCompleto.trim(),
          telefono: telefono.trim(),
          email: email.trim(),
          ciudad: ciudad.trim(),
          tipoCliente,
          propiedadId: selectedProp?.id ?? '',
          propiedadCodigo: selectedProp?.codigo ?? editing.propiedadCodigo,
          presupuesto: Math.max(0, Number(presupuesto) || 0),
          operacionDeseada,
          asesorId: targetAsesorId,
          fuente: fuente.trim() || 'Portal web',
          estado,
          observaciones: observaciones.trim(),
          historial: updatedHistorial,
        });
      } else {
        await createClienteCRM(
          {
            nombreCompleto: nombreCompleto.trim(),
            telefono: telefono.trim(),
            email: email.trim(),
            ciudad: ciudad.trim(),
            tipoCliente,
            propiedadId: selectedProp?.id ?? '',
            propiedadCodigo: selectedProp?.codigo ?? '',
            presupuesto: Math.max(0, Number(presupuesto) || 0),
            operacionDeseada,
            asesorId: targetAsesorId,
            fuente: fuente.trim() || 'Portal web',
            estado,
            observaciones: observaciones.trim(),
            historial: updatedHistorial,
            esDemo: false,
          },
          actor,
        );
      }
      setModalOpen(false);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo guardar el cliente.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleMoveStage = async (cliente: ClienteCRM, nextEstado: EstadoClienteCRM) => {
    if (cliente.estado === nextEstado) return;
    const nextHistorial = [
      {
        fechaIso: new Date().toISOString(),
        usuarioNombre: account.nombre,
        nota: `Etapa actualizada de ${getEstadoClienteLabel(cliente.estado)} a ${getEstadoClienteLabel(nextEstado)}.`,
      },
      ...cliente.historial,
    ];
    await updateClienteCRM(cliente.id, {
      estado: nextEstado,
      historial: nextHistorial,
    });
  };

  const handleConvertConsulta = async (consulta: ConsultaPublica) => {
    setErrorMsg(null);
    setFeedback(null);
    try {
      const duplicate = findDuplicateCliente(
        clientes,
        consulta.telefono,
        consulta.email,
      );
      const tipoClienteDerived: TipoCliente =
        consulta.tipoSolicitud === 'vender_propiedad'
          ? 'Propietario'
          : 'Comprador';

      let clienteId = duplicate?.id ?? '';
      if (!duplicate) {
        clienteId = await createClienteCRM(
          {
            nombreCompleto: consulta.nombreCompleto,
            telefono: consulta.telefono,
            email: consulta.email,
            ciudad: consulta.ciudad || 'Colombia',
            tipoCliente: tipoClienteDerived,
            propiedadId: consulta.propiedadId,
            propiedadCodigo: consulta.propiedadCodigo,
            presupuesto: 0,
            operacionDeseada: 'venta',
            asesorId:
              consulta.asesorId && consulta.asesorId !== 'sin_asignar'
                ? consulta.asesorId
                : account.uid,
            fuente:
              consulta.tipoSolicitud === 'vender_propiedad'
                ? 'Consignación web'
                : 'Solicitud portal web',
            estado:
              consulta.tipoSolicitud === 'visita'
                ? 'visita_programada'
                : 'nuevo',
            observaciones: consulta.mensaje,
            historial: [
              {
                fechaIso: new Date().toISOString(),
                usuarioNombre: account.nombre,
                nota: `Convertido desde solicitud web (${consulta.tipoSolicitud}).`,
              },
            ],
            esDemo: false,
          },
          actor,
        );
      }

      if (consulta.tipoSolicitud === 'visita' && consulta.propiedadId) {
        const matchedProp = propiedades.find((p) => p.id === consulta.propiedadId);
        await createVisita({
          propiedadId: consulta.propiedadId,
          propiedadTitulo:
            matchedProp?.titulo || `Inmueble ${consulta.propiedadCodigo}`,
          clienteId,
          clienteNombre: consulta.nombreCompleto,
          asesorId:
            consulta.asesorId && consulta.asesorId !== 'sin_asignar'
              ? consulta.asesorId
              : account.uid,
          fecha:
            consulta.fechaPreferida || new Date().toISOString().slice(0, 10),
          hora: consulta.horaPreferida || '10:00',
          direccion: matchedProp?.direccion || 'Por confirmar con el asesor',
          estado: 'programada',
          observaciones: consulta.mensaje,
          resultado: '',
          esDemo: false,
        });
      }

      await markConsultaProcesada(consulta.id);
      setFeedback(
        duplicate
          ? `Solicitud procesada. El contacto ya existía en el CRM (${duplicate.nombreCompleto}).`
          : `Solicitud de ${consulta.nombreCompleto} convertida al CRM${consulta.tipoSolicitud === 'visita' ? ' y agendada en Visitas' : ''}.`,
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo convertir la solicitud.',
      );
    }
  };

  return (
    <AdminLayout
      title="CRM Clientes y Solicitudes"
      actionLabel="Nuevo cliente"
      onAction={() => openModal(null)}
    >
      <div className="bg-white border border-stone-200 rounded-xl p-4 mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search
              className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, teléfono, código..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
            />
          </div>

          <select
            value={estadoFilter}
            onChange={(e) =>
              setEstadoFilter(e.target.value as 'todos' | EstadoClienteCRM)
            }
            className="px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
          >
            <option value="todos">Todas las etapas</option>
            {ESTADOS_CRM.map((est) => (
              <option key={est} value={est}>
                {getEstadoClienteLabel(est)}
              </option>
            ))}
          </select>

          {account.rol === 'superadmin' && asesores.length > 0 && (
            <select
              value={asesorFilter}
              onChange={(e) => setAsesorFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
            >
              <option value="todos">Todos los asesores</option>
              {asesores.map((a) => (
                <option key={a.uid} value={a.uid}>
                  {a.nombre}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="inline-flex items-center p-1 bg-stone-100 rounded-lg self-start xl:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('kanban')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md ${
              viewMode === 'kanban'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600'
            }`}
          >
            <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kanban</span>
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
          <button
            type="button"
            onClick={() => setViewMode('inbox')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md ${
              viewMode === 'inbox'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Solicitudes portal ({pendingConsultas.length})
            </span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-4 p-3.5 text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
          {errorMsg}
        </div>
      )}
      {feedback && (
        <div className="mb-4 p-3.5 text-xs sm:text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl">
          {feedback}
        </div>
      )}

      {viewMode === 'kanban' && (
        <div className="overflow-x-auto pb-4">
          <div className="grid grid-cols-7 gap-4 min-w-[1260px]">
            {ESTADOS_CRM.map((colEstado) => {
              const colItems = filteredClientes.filter(
                (c) => c.estado === colEstado,
              );
              return (
                <div
                  key={colEstado}
                  className="bg-stone-100/80 border border-stone-200 rounded-xl p-3 flex flex-col min-h-[420px]"
                >
                  <div className="flex items-center justify-between mb-3 px-1">
                    <h2 className="text-xs font-semibold text-stone-800">
                      {getEstadoClienteLabel(colEstado)}
                    </h2>
                    <span className="text-xs font-mono text-stone-500 tabular-nums">
                      {colItems.length}
                    </span>
                  </div>

                  <div className="space-y-2.5 flex-1">
                    {colItems.map((c) => (
                      <div
                        key={c.id}
                        className="bg-white border border-stone-200 rounded-lg p-3 space-y-2 shadow-2xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => openModal(c)}
                            className="text-left text-xs font-semibold text-stone-900 hover:text-emerald-900 leading-snug"
                          >
                            {c.nombreCompleto}
                          </button>
                          <span className="text-[11px] font-mono text-stone-500 shrink-0">
                            {c.propiedadCodigo || '—'}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-600">
                          {c.tipoCliente} · {getOperacionLabel(c.operacionDeseada)}
                        </p>
                        {c.presupuesto > 0 && (
                          <p className="text-[11px] font-mono text-emerald-900 tabular-nums">
                            {formatCOP(c.presupuesto)}
                          </p>
                        )}
                        <p className="text-[11px] text-stone-500 truncate">
                          {c.telefono} · {c.ciudad}
                        </p>
                        <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
                          <select
                            aria-label={`Etapa de ${c.nombreCompleto}`}
                            value={c.estado}
                            onChange={(e) =>
                              void handleMoveStage(
                                c,
                                e.target.value as EstadoClienteCRM,
                              )
                            }
                            className="w-full text-[11px] bg-stone-50 border border-stone-200 rounded px-1.5 py-1"
                          >
                            {ESTADOS_CRM.map((opt) => (
                              <option key={opt} value={opt}>
                                {getEstadoClienteLabel(opt)}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === 'list' && (
        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-xs font-medium text-stone-500">
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Contacto</th>
                  <th className="py-3 px-4">Interés</th>
                  <th className="py-3 px-4 text-right">Presupuesto</th>
                  <th className="py-3 px-4">Etapa</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {filteredClientes.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 px-4 text-center text-sm text-stone-500"
                    >
                      Sin clientes registrados para este filtro.
                    </td>
                  </tr>
                ) : (
                  filteredClientes.map((c) => (
                    <tr key={c.id} className="hover:bg-stone-50/70">
                      <td className="py-3 px-4">
                        <p className="font-medium text-stone-900">
                          {c.nombreCompleto}
                        </p>
                        <p className="text-xs text-stone-500">
                          {c.tipoCliente} · {c.fuente}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-600">
                        <p>{c.telefono}</p>
                        <p className="text-stone-400">{c.email || c.ciudad}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-600">
                        <p>{getOperacionLabel(c.operacionDeseada)}</p>
                        <p className="font-mono text-stone-500">
                          {c.propiedadCodigo || 'Búsqueda general'}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-stone-900">
                        {c.presupuesto > 0 ? formatCOP(c.presupuesto) : '—'}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={c.estado}
                          onChange={(e) =>
                            void handleMoveStage(
                              c,
                              e.target.value as EstadoClienteCRM,
                            )
                          }
                          className="px-2 py-1 text-xs bg-stone-50 border border-stone-200 rounded-lg"
                        >
                          {ESTADOS_CRM.map((est) => (
                            <option key={est} value={est}>
                              {getEstadoClienteLabel(est)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openModal(c)}
                            className="p-1.5 text-stone-400 hover:text-stone-900"
                            aria-label={`Editar ${c.nombreCompleto}`}
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setToDelete(c)}
                            className="p-1.5 text-stone-400 hover:text-red-600"
                            aria-label={`Eliminar ${c.nombreCompleto}`}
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

      {viewMode === 'inbox' && (
        <div className="space-y-3">
          {consultas.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-10 text-center text-sm text-stone-500">
              No hay solicitudes públicas recibidas todavía.
            </div>
          ) : (
            consultas.map((q) => (
              <div
                key={q.id}
                className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-emerald-900">
                      {q.tipoSolicitud === 'visita'
                        ? 'Solicitud de visita'
                        : q.tipoSolicitud === 'vender_propiedad'
                          ? 'Consignación de inmueble'
                          : 'Solicitud de información'}
                    </span>
                    <span className="text-stone-400">·</span>
                    <span className="font-mono text-stone-600">
                      {q.propiedadCodigo || 'General'}
                    </span>
                    <span className="text-stone-400">·</span>
                    <span
                      className={
                        q.procesada ? 'text-stone-400' : 'text-amber-700 font-medium'
                      }
                    >
                      {q.procesada ? 'Procesada' : 'Pendiente por atender'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-stone-900">
                    {q.nombreCompleto} — {q.telefono}
                    {q.email ? ` · ${q.email}` : ''}
                  </p>
                  {q.mensaje && (
                    <p className="text-xs text-stone-600 leading-relaxed">
                      {q.mensaje}
                    </p>
                  )}
                  {q.fechaPreferida && (
                    <p className="text-xs text-stone-500 font-mono">
                      Fecha sugerida: {q.fechaPreferida} {q.horaPreferida}
                    </p>
                  )}
                </div>

                {!q.procesada && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleConvertConsulta(q)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-900 rounded-lg hover:opacity-90"
                    >
                      <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Convertir a CRM</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void markConsultaProcesada(q.id)}
                      className="px-3 py-2 text-xs font-medium text-stone-700 bg-stone-50 border border-stone-200 rounded-lg hover:bg-stone-100"
                    >
                      Marcar atendida
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="crm-modal-title"
        >
          <div className="bg-white border border-stone-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2
                id="crm-modal-title"
                className="text-base font-semibold text-stone-900"
              >
                {editing ? `Ficha CRM: ${editing.nombreCompleto}` : 'Nuevo cliente CRM'}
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

            {duplicateWarning && (
              <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Posible cliente duplicado detectado</p>
                  <p>
                    Ya existe «{duplicateWarning.nombreCompleto}» con teléfono{' '}
                    {duplicateWarning.telefono}
                    {duplicateWarning.email ? ` y correo ${duplicateWarning.email}` : ''}.
                  </p>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="mb-3 p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Nombre completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={nombreCompleto}
                    onChange={(e) => setNombreCompleto(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Teléfono / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Ciudad
                  </label>
                  <input
                    type="text"
                    value={ciudad}
                    onChange={(e) => setCiudad(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Tipo de cliente
                  </label>
                  <select
                    value={tipoCliente}
                    onChange={(e) => setTipoCliente(e.target.value as TipoCliente)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  >
                    {TIPOS_CLIENTE.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Operación deseada
                  </label>
                  <select
                    value={operacionDeseada}
                    onChange={(e) =>
                      setOperacionDeseada(e.target.value as OperacionTipo)
                    }
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  >
                    <option value="venta">Compra / Venta</option>
                    <option value="arriendo">Arriendo</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Propiedad de interés
                  </label>
                  <select
                    value={propiedadId}
                    onChange={(e) => setPropiedadId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  >
                    <option value="">Búsqueda general / sin inmueble</option>
                    {propiedades.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.codigo} — {p.titulo}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Presupuesto (COP)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={presupuesto}
                    onChange={(e) => setPresupuesto(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Etapa comercial
                  </label>
                  <select
                    value={estado}
                    onChange={(e) =>
                      setEstado(e.target.value as EstadoClienteCRM)
                    }
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  >
                    {ESTADOS_CRM.map((est) => (
                      <option key={est} value={est}>
                        {getEstadoClienteLabel(est)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Fuente de captación
                  </label>
                  <input
                    type="text"
                    value={fuente}
                    onChange={(e) => setFuente(e.target.value)}
                    placeholder="Portal web, WhatsApp, Referido..."
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>

                {account.rol === 'superadmin' && asesores.length > 0 && (
                  <div className="sm:col-span-2">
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
                            {a.nombre} ({a.ciudad})
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Observaciones generales
                  </label>
                  <textarea
                    rows={2}
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-stone-700 mb-1">
                    <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Agregar nota al historial de seguimiento</span>
                  </label>
                  <input
                    type="text"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Ej. Llamada realizada, interesado en segunda visita el sábado..."
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>
              </div>

              {editing && editing.historial.length > 0 && (
                <div className="pt-3 border-t border-stone-200">
                  <p className="text-xs font-semibold text-stone-700 mb-2">
                    Historial de interacciones
                  </p>
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {editing.historial.map((h, idx) => (
                      <div
                        key={`${h.fechaIso}-${idx}`}
                        className="p-2.5 bg-stone-50 border border-stone-200 rounded-lg text-xs"
                      >
                        <div className="flex justify-between text-stone-400 mb-0.5">
                          <span className="font-medium text-stone-600">
                            {h.usuarioNombre}
                          </span>
                          <span>{formatDateTimeIsoEs(h.fechaIso)}</span>
                        </div>
                        <p className="text-stone-700">{h.nota}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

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
                  {saving ? 'Guardando...' : 'Guardar en CRM'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(toDelete)}
        title="Eliminar cliente del CRM"
        description={`Se eliminará la ficha de «${toDelete?.nombreCompleto ?? ''}» y su historial.`}
        confirmLabel="Eliminar cliente"
        isSubmitting={isDeleting}
        onConfirm={() => {
          if (!toDelete) return;
          setIsDeleting(true);
          deleteClienteCRM(toDelete.id)
            .then(() => setToDelete(null))
            .finally(() => setIsDeleting(false));
        }}
        onCancel={() => setToDelete(null)}
      />
    </AdminLayout>
  );
}
