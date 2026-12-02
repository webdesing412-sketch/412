import { useEffect, useState, type FormEvent } from 'react';
import { Lock, Pencil, X } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useAuth } from '../../modules/auth/AuthContext';
import {
  createNegociacion,
  subscribeToAsesoresPublicos,
  subscribeToNegociaciones,
  subscribeToStaffPropiedades,
  updateNegociacion,
} from '../../services/realestateService';
import type {
  AsesorPublico,
  EtapaNegociacion,
  Negociacion,
  OperacionTipo,
  Propiedad,
} from '../../types/domain';
import {
  formatCOP,
  getEtapaNegociacionLabel,
  getOperacionLabel,
} from '../../utils/formatters';

const ETAPAS: EtapaNegociacion[] = [
  'oferta',
  'revision_documentos',
  'promesa_compraventa',
  'escrituracion',
  'cerrada',
  'cancelada',
];

export function NegotiationsPage() {
  const { account } = useAuth();
  const [negociaciones, setNegociaciones] = useState<Negociacion[]>([]);
  const [propiedades, setPropiedades] = useState<Propiedad[]>([]);
  const [asesores, setAsesores] = useState<AsesorPublico[]>([]);

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<Negociacion | null>(null);

  const [propiedadId, setPropiedadId] = useState<string>('');
  const [clienteNombre, setClienteNombre] = useState<string>('');
  const [asesorId, setAsesorId] = useState<string>('');
  const [operacion, setOperacion] = useState<OperacionTipo>('venta');
  const [valorOferta, setValorOferta] = useState<string>('');
  const [etapa, setEtapa] = useState<EtapaNegociacion>('oferta');
  const [observaciones, setObservaciones] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!account) return;
    const u1 = subscribeToNegociaciones(account, setNegociaciones, (err) => {
      setErrorMsg(err.message);
    });
    const u2 = subscribeToStaffPropiedades(account, setPropiedades, () => {});
    const u3 = subscribeToAsesoresPublicos(setAsesores);
    return () => {
      u1();
      u2();
      u3();
    };
  }, [account]);

  if (!account) return null;

  const openModal = (item: Negociacion | null) => {
    setEditing(item);
    setErrorMsg(null);
    if (item) {
      setPropiedadId(item.propiedadId);
      setClienteNombre(item.clienteNombre);
      setAsesorId(item.asesorId);
      setOperacion(item.operacion);
      setValorOferta(String(item.valorOferta));
      setEtapa(item.etapa);
      setObservaciones(item.observaciones);
    } else {
      const firstProp = propiedades[0];
      setPropiedadId(firstProp?.id ?? '');
      setClienteNombre('');
      setAsesorId(account.uid);
      setOperacion(firstProp?.operacion ?? 'venta');
      setValorOferta(firstProp ? String(firstProp.precio) : '');
      setEtapa('oferta');
      setObservaciones('');
    }
    setModalOpen(true);
  };

  const handlePropChange = (id: string) => {
    setPropiedadId(id);
    const prop = propiedades.find((p) => p.id === id);
    if (prop) {
      setOperacion(prop.operacion);
      if (!valorOferta) setValorOferta(String(prop.precio));
    }
  };

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const prop = propiedades.find((p) => p.id === propiedadId);
    const numValor = Number(valorOferta);
    if (!propiedadId) {
      setErrorMsg('Selecciona una propiedad.');
      return;
    }
    if (clienteNombre.trim().length < 2) {
      setErrorMsg('Ingresa el nombre del comprador o arrendatario.');
      return;
    }
    if (!Number.isFinite(numValor) || numValor <= 0) {
      setErrorMsg('El valor de oferta debe ser mayor a 0 COP.');
      return;
    }

    const targetAsesor =
      account.rol === 'superadmin' && asesorId ? asesorId : account.uid;

    setSaving(true);
    try {
      if (editing) {
        await updateNegociacion(editing.id, {
          propiedadId,
          propiedadCodigo: prop?.codigo ?? editing.propiedadCodigo,
          propiedadTitulo: prop?.titulo ?? editing.propiedadTitulo,
          clienteNombre: clienteNombre.trim(),
          asesorId: targetAsesor,
          operacion,
          valorOferta: numValor,
          etapa,
          observaciones: observaciones.trim(),
        });
      } else {
        await createNegociacion({
          propiedadId,
          propiedadCodigo: prop?.codigo ?? 'SIN-COD',
          propiedadTitulo: prop?.titulo ?? 'Propiedad',
          clienteNombre: clienteNombre.trim(),
          asesorId: targetAsesor,
          operacion,
          valorOferta: numValor,
          etapa,
          observaciones: observaciones.trim(),
          esDemo: false,
        });
      }
      setModalOpen(false);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la negociación.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Negociaciones y Cierres"
      actionLabel="Registrar negociación"
      onAction={() => openModal(null)}
    >
      {errorMsg && (
        <div className="mb-4 p-3.5 text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
          {errorMsg}
        </div>
      )}

      {negociaciones.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-12 text-center">
          <p className="text-base font-semibold text-stone-900">
            No hay negociaciones activas
          </p>
          <p className="text-sm text-stone-500 mt-1 mb-4">
            Registra ofertas formales, estudios de títulos, promesas de compraventa y escrituraciones.
          </p>
          <button
            type="button"
            onClick={() => openModal(null)}
            className="px-4 py-2 text-sm font-semibold text-white bg-emerald-900 rounded-lg"
          >
            Nueva negociación
          </button>
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-xs font-medium text-stone-500">
                  <th className="py-3 px-4">Código</th>
                  <th className="py-3 px-4">Inmueble y cliente</th>
                  <th className="py-3 px-4">Operación</th>
                  <th className="py-3 px-4 text-right">Valor oferta (COP)</th>
                  <th className="py-3 px-4">Etapa actual</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {negociaciones.map((n) => {
                  const isClosed = n.etapa === 'cerrada';
                  return (
                    <tr key={n.id} className="hover:bg-stone-50/70">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-stone-800 whitespace-nowrap">
                        {n.propiedadCodigo}
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <p className="font-medium text-stone-900 truncate">
                          {n.propiedadTitulo}
                        </p>
                        <p className="text-xs text-stone-500">
                          Cliente: {n.clienteNombre}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-600">
                        {getOperacionLabel(n.operacion)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums text-stone-900 whitespace-nowrap">
                        {formatCOP(n.valorOferta)}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {isClosed ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-900">
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            <span>Cerrada (Inmutable)</span>
                          </span>
                        ) : (
                          <select
                            aria-label={`Etapa de negociación ${n.propiedadCodigo}`}
                            value={n.etapa}
                            onChange={(e) =>
                              void updateNegociacion(n.id, {
                                etapa: e.target.value as EtapaNegociacion,
                              })
                            }
                            className="px-2 py-1 text-xs bg-stone-50 border border-stone-200 rounded-lg"
                          >
                            {ETAPAS.map((et) => (
                              <option key={et} value={et}>
                                {getEtapaNegociacionLabel(et)}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {!isClosed ? (
                          <button
                            type="button"
                            onClick={() => openModal(n)}
                            className="p-1.5 text-stone-400 hover:text-stone-900"
                            aria-label="Editar negociación"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                        ) : (
                          <span className="text-[11px] text-stone-400">
                            Archivada
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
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
          aria-labelledby="neg-modal-title"
        >
          <div className="bg-white border border-stone-200 rounded-xl w-full max-w-lg p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2
                id="neg-modal-title"
                className="text-base font-semibold text-stone-900"
              >
                {editing ? 'Actualizar negociación' : 'Nueva negociación'}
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
                  onChange={(e) => handlePropChange(e.target.value)}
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

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Cliente comprador / arrendatario *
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
                    Operación
                  </label>
                  <select
                    value={operacion}
                    onChange={(e) => setOperacion(e.target.value as OperacionTipo)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  >
                    <option value="venta">Venta</option>
                    <option value="arriendo">Arriendo</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Valor oferta (COP) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={valorOferta}
                    onChange={(e) => setValorOferta(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Etapa
                  </label>
                  <select
                    value={etapa}
                    onChange={(e) => setEtapa(e.target.value as EtapaNegociacion)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  >
                    {ETAPAS.map((et) => (
                      <option key={et} value={et}>
                        {getEtapaNegociacionLabel(et)}
                      </option>
                    ))}
                  </select>
                </div>

                {account.rol === 'superadmin' && asesores.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      Asesor responsable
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
                  Observaciones y condiciones
                </label>
                <textarea
                  rows={3}
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                />
              </div>

              <p className="text-[11px] text-stone-500">
                Nota: Al marcar una negociación como «Cerrada», el registro queda bloqueado para modificaciones para proteger el histórico comercial.
              </p>

              <div className="pt-2 flex justify-end gap-2">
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
                  {saving ? 'Guardando...' : 'Guardar negociación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
