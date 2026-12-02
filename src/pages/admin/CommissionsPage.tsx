import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, Lock, X } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useAuth } from '../../modules/auth/AuthContext';
import { useEmpresaConfig } from '../../modules/config/ConfigContext';
import {
  createComision,
  subscribeToAsesoresPublicos,
  subscribeToComisiones,
  subscribeToStaffPropiedades,
  updateComisionEstado,
} from '../../services/realestateService';
import type {
  AsesorPublico,
  Comision,
  EstadoLiquidacion,
  OperacionTipo,
  Propiedad,
} from '../../types/domain';
import {
  formatCOP,
  getEstadoLiquidacionLabel,
  getOperacionLabel,
} from '../../utils/formatters';

export function CommissionsPage() {
  const { account } = useAuth();
  const { config } = useEmpresaConfig();
  const [comisiones, setComisiones] = useState<Comision[]>([]);
  const [propiedades, setPropiedades] = useState<Propiedad[]>([]);
  const [asesores, setAsesores] = useState<AsesorPublico[]>([]);
  const [estadoFilter, setEstadoFilter] = useState<'todos' | EstadoLiquidacion>('todos');

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [propiedadId, setPropiedadId] = useState<string>('');
  const [asesorId, setAsesorId] = useState<string>('');
  const [operacion, setOperacion] = useState<OperacionTipo>('venta');
  const [valorNegocio, setValorNegocio] = useState<string>('');
  const [porcentajeComision, setPorcentajeComision] = useState<string>(
    String(config.porcentajeComisionDefault || 3),
  );
  const [porcentajeAsesor, setPorcentajeAsesor] = useState<string>(
    String(config.porcentajeAsesorDefault || 50),
  );
  const [fechaCierre, setFechaCierre] = useState<string>(
    new Date().toISOString().slice(0, 10),
  );
  const [observaciones, setObservaciones] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isSuperAdmin = account?.rol === 'superadmin';

  useEffect(() => {
    if (!account) return;
    const u1 = subscribeToComisiones(account, setComisiones, (err) => {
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

  const filtered = useMemo(() => {
    if (estadoFilter === 'todos') return comisiones;
    return comisiones.filter((c) => c.estadoLiquidacion === estadoFilter);
  }, [comisiones, estadoFilter]);

  const totals = useMemo(() => {
    return comisiones.reduce(
      (acc, c) => {
        acc.bruto += c.valorTotalComision;
        acc.asesor += c.valorAsesor;
        acc.inmobiliaria += c.valorInmobiliaria;
        if (c.estadoLiquidacion === 'liquidada') acc.liquidadas += c.valorAsesor;
        return acc;
      },
      { bruto: 0, asesor: 0, inmobiliaria: 0, liquidadas: 0 },
    );
  }, [comisiones]);

  const calcPreview = useMemo(() => {
    const base = Math.max(0, Number(valorNegocio) || 0);
    const pctCom = Math.min(100, Math.max(0, Number(porcentajeComision) || 0));
    const pctAse = Math.min(100, Math.max(0, Number(porcentajeAsesor) || 0));
    const totalCom = Math.round((base * pctCom) / 100);
    const valAsesor = Math.round((totalCom * pctAse) / 100);
    const valInmob = Math.max(0, totalCom - valAsesor);
    return { totalCom, valAsesor, valInmob };
  }, [valorNegocio, porcentajeComision, porcentajeAsesor]);

  if (!account) return null;

  const actor = { uid: account.uid, nombre: account.nombre, rol: account.rol };

  const openModal = () => {
    const firstProp = propiedades[0];
    setPropiedadId(firstProp?.id ?? '');
    setAsesorId(firstProp?.asesorId || account.uid);
    setOperacion(firstProp?.operacion ?? 'venta');
    setValorNegocio(firstProp ? String(firstProp.precio) : '');
    setPorcentajeComision(String(config.porcentajeComisionDefault || 3));
    setPorcentajeAsesor(String(config.porcentajeAsesorDefault || 50));
    setFechaCierre(new Date().toISOString().slice(0, 10));
    setObservaciones('');
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handlePropSelect = (id: string) => {
    setPropiedadId(id);
    const found = propiedades.find((p) => p.id === id);
    if (found) {
      setAsesorId(found.asesorId || account.uid);
      setOperacion(found.operacion);
      setValorNegocio(String(found.precio));
    }
  };

  const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const prop = propiedades.find((p) => p.id === propiedadId);
    const numVal = Number(valorNegocio);
    if (!propiedadId || !prop) {
      setErrorMsg('Selecciona una propiedad válida.');
      return;
    }
    if (!Number.isFinite(numVal) || numVal <= 0) {
      setErrorMsg('El valor del negocio debe ser mayor a 0 COP.');
      return;
    }
    const chosenAsesor =
      asesores.find((a) => a.uid === asesorId) ??
      (asesorId === account.uid
        ? { uid: account.uid, nombre: account.nombre }
        : null);

    setSaving(true);
    try {
      await createComision(
        {
          propiedadId: prop.id,
          propiedadCodigo: prop.codigo,
          asesorId: chosenAsesor?.uid ?? account.uid,
          asesorNombre: chosenAsesor?.nombre ?? prop.asesorNombre,
          operacion,
          valorNegocio: numVal,
          porcentajeComision: Number(porcentajeComision) || 0,
          valorTotalComision: calcPreview.totalCom,
          porcentajeAsesor: Number(porcentajeAsesor) || 0,
          valorAsesor: calcPreview.valAsesor,
          valorInmobiliaria: calcPreview.valInmob,
          fechaCierre,
          estadoLiquidacion: 'pendiente',
          observaciones: observaciones.trim(),
          esDemo: false,
        },
        actor,
      );
      setModalOpen(false);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo registrar la comisión.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (
    com: Comision,
    nextStatus: EstadoLiquidacion,
  ) => {
    if (!isSuperAdmin || com.estadoLiquidacion === 'liquidada') return;
    setErrorMsg(null);
    try {
      await updateComisionEstado(com.id, nextStatus, actor);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el estado de liquidación.',
      );
    }
  };

  return (
    <AdminLayout
      title={isSuperAdmin ? 'Comisiones y Liquidaciones' : 'Mis Comisiones'}
      actionLabel={isSuperAdmin ? 'Registrar comisión' : undefined}
      onAction={isSuperAdmin ? openModal : undefined}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <p className="text-xs text-stone-500">
            {isSuperAdmin ? 'Comisiones brutas generadas' : 'Mis comisiones generadas'}
          </p>
          <p className="text-xl font-bold text-stone-900 font-mono tabular-nums mt-1">
            {formatCOP(isSuperAdmin ? totals.bruto : totals.asesor)}
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <p className="text-xs text-stone-500">
            {isSuperAdmin ? 'Participación inmobiliaria' : 'Comisiones liquidadas'}
          </p>
          <p className="text-xl font-bold text-emerald-900 font-mono tabular-nums mt-1">
            {formatCOP(isSuperAdmin ? totals.inmobiliaria : totals.liquidadas)}
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <p className="text-xs text-stone-500">
            {isSuperAdmin ? 'Participación asesores' : 'Operaciones registradas'}
          </p>
          <p className="text-xl font-bold text-stone-900 font-mono tabular-nums mt-1">
            {isSuperAdmin ? formatCOP(totals.asesor) : comisiones.length}
          </p>
        </div>
      </div>

      <div className="bg-white border border-stone-200 rounded-xl p-4 mb-6 flex items-center justify-between gap-4">
        <select
          value={estadoFilter}
          onChange={(e) =>
            setEstadoFilter(e.target.value as 'todos' | EstadoLiquidacion)
          }
          className="px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
        >
          <option value="todos">Todos los estados de liquidación</option>
          <option value="pendiente">Pendiente</option>
          <option value="aprobada">Aprobada</option>
          <option value="liquidada">Liquidada</option>
        </select>

        <span className="text-xs text-stone-500 font-mono tabular-nums">
          {filtered.length} registros
        </span>
      </div>

      {errorMsg && (
        <div className="mb-4 p-3.5 text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
          {errorMsg}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-12 text-center text-sm text-stone-500">
          No hay comisiones registradas bajo este criterio.
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-xs font-medium text-stone-500">
                  <th className="py-3 px-4">Código / Cierre</th>
                  <th className="py-3 px-4">Asesor</th>
                  <th className="py-3 px-4 text-right">Valor negocio</th>
                  <th className="py-3 px-4 text-right">Comisión total</th>
                  <th className="py-3 px-4 text-right">Asesor</th>
                  <th className="py-3 px-4">Estado</th>
                  {isSuperAdmin && <th className="py-3 px-4 text-right">Liquidación</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {filtered.map((c) => {
                  const locked = c.estadoLiquidacion === 'liquidada';
                  return (
                    <tr key={c.id} className="hover:bg-stone-50/70">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-mono text-xs font-semibold text-stone-900">
                          {c.propiedadCodigo}
                        </p>
                        <p className="text-[11px] text-stone-500">
                          {getOperacionLabel(c.operacion)} · {c.fechaCierre}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-800">
                        {c.asesorNombre}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-stone-700 whitespace-nowrap">
                        {formatCOP(c.valorNegocio)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-stone-900 whitespace-nowrap">
                        {formatCOP(c.valorTotalComision)} ({c.porcentajeComision}%)
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums text-emerald-900 whitespace-nowrap">
                        {formatCOP(c.valorAsesor)} ({c.porcentajeAsesor}%)
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            locked
                              ? 'text-emerald-900'
                              : c.estadoLiquidacion === 'aprobada'
                                ? 'text-amber-700'
                                : 'text-stone-600'
                          }`}
                        >
                          {locked ? (
                            <Lock className="w-3 h-3" aria-hidden="true" />
                          ) : null}
                          <span>
                            {getEstadoLiquidacionLabel(c.estadoLiquidacion)}
                          </span>
                        </span>
                      </td>
                      {isSuperAdmin && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {locked ? (
                            <span className="text-[11px] text-stone-400">
                              Cerrada
                            </span>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              {c.estadoLiquidacion === 'pendiente' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleStatusChange(c, 'aprobada')
                                  }
                                  className="px-2.5 py-1 text-xs font-medium text-stone-700 bg-stone-50 border border-stone-200 rounded-lg hover:bg-stone-100"
                                >
                                  Aprobar
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  void handleStatusChange(c, 'liquidada')
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-emerald-900 rounded-lg hover:opacity-90"
                              >
                                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                <span>Liquidar</span>
                              </button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && isSuperAdmin && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="com-modal-title"
        >
          <div className="bg-white border border-stone-200 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2
                id="com-modal-title"
                className="text-base font-semibold text-stone-900"
              >
                Registrar comisión inmobiliaria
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

            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Propiedad cerrada *
                </label>
                <select
                  required
                  value={propiedadId}
                  onChange={(e) => handlePropSelect(e.target.value)}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Asesor participante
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
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Fecha de cierre *
                  </label>
                  <input
                    type="date"
                    required
                    value={fechaCierre}
                    onChange={(e) => setFechaCierre(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>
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
                    Valor negocio (COP) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={valorNegocio}
                    onChange={(e) => setValorNegocio(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    % Comisión total
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    required
                    value={porcentajeComision}
                    onChange={(e) => setPorcentajeComision(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    % Participación asesor
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    required
                    value={porcentajeAsesor}
                    onChange={(e) => setPorcentajeAsesor(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-stone-600">Comisión bruta total:</span>
                  <span className="font-mono font-semibold text-stone-900 tabular-nums">
                    {formatCOP(calcPreview.totalCom)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">Valor para el asesor:</span>
                  <span className="font-mono font-semibold text-emerald-900 tabular-nums">
                    {formatCOP(calcPreview.valAsesor)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">Valor para la inmobiliaria:</span>
                  <span className="font-mono font-semibold text-stone-900 tabular-nums">
                    {formatCOP(calcPreview.valInmob)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Observaciones
                </label>
                <textarea
                  rows={2}
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                />
              </div>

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
                  {saving ? 'Registrando...' : 'Guardar comisión'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
