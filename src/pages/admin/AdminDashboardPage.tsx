import { useEffect, useMemo, useState } from 'react';
import { Database, Trash2 } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useAuth } from '../../modules/auth/AuthContext';
import {
  clearDemoDataFromFirestore,
  seedDemoDataToFirestore,
  subscribeToClientesCRM,
  subscribeToComisiones,
  subscribeToNegociaciones,
  subscribeToStaffPropiedades,
  subscribeToUsers,
  subscribeToVisitas,
} from '../../services/realestateService';
import type {
  ClienteCRM,
  Comision,
  Negociacion,
  Propiedad,
  UserAccount,
  Visita,
} from '../../types/domain';
import { formatCOP } from '../../utils/formatters';

export function AdminDashboardPage() {
  const { account } = useAuth();
  const [propiedades, setPropiedades] = useState<Propiedad[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [clientes, setClientes] = useState<ClienteCRM[]>([]);
  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [negociaciones, setNegociaciones] = useState<Negociacion[]>([]);
  const [comisiones, setComisiones] = useState<Comision[]>([]);
  const [isSeeding, setIsSeeding] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isSuperAdmin = account?.rol === 'superadmin';

  useEffect(() => {
    if (!account) return;
    const unsubs: (() => void)[] = [];

    unsubs.push(
      subscribeToStaffPropiedades(account, setPropiedades, () => {}),
    );
    unsubs.push(subscribeToClientesCRM(account, setClientes, () => {}));
    unsubs.push(subscribeToVisitas(account, setVisitas, () => {}));
    unsubs.push(subscribeToNegociaciones(account, setNegociaciones, () => {}));
    unsubs.push(subscribeToComisiones(account, setComisiones, () => {}));
    if (isSuperAdmin) {
      unsubs.push(subscribeToUsers(setUsers, () => {}));
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [account, isSuperAdmin]);

  const stats = useMemo(() => {
    const disponibles = propiedades.filter(
      (p) => p.estadoComercial === 'disponible',
    ).length;
    const vendidas = propiedades.filter(
      (p) => p.estadoComercial === 'vendido',
    ).length;
    const arrendadas = propiedades.filter(
      (p) => p.estadoComercial === 'arrendado',
    ).length;
    const reservadas = propiedades.filter(
      (p) => p.estadoComercial === 'reservado',
    ).length;
    const asesores = users.filter(
      (u) => u.rol === 'asesor' || u.rol === 'superadmin',
    );
    const asesoresActivos = asesores.filter((a) => a.activo).length;
    const visitasProgramadas = visitas.filter(
      (v) => v.estado === 'programada' || v.estado === 'confirmada',
    ).length;
    const cerrados = negociaciones.filter((n) => n.etapa === 'cerrada').length;
    const totalComisiones = comisiones.reduce(
      (acc, c) =>
        acc + (isSuperAdmin ? c.valorTotalComision : c.valorAsesor),
      0,
    );

    return {
      totalPropiedades: propiedades.length,
      disponibles,
      vendidas,
      arrendadas,
      reservadas,
      totalAsesores: asesores.length,
      asesoresActivos,
      clientesPotenciales: clientes.length,
      visitasProgramadas,
      cerrados,
      totalComisiones,
    };
  }, [
    propiedades,
    users,
    visitas,
    negociaciones,
    comisiones,
    clientes.length,
    isSuperAdmin,
  ]);

  const byDepartamento = useMemo(() => {
    const counts = new Map<string, number>();
    propiedades.forEach((p) => {
      const key = p.departamento || 'Otro';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);
  }, [propiedades]);

  const byTipo = useMemo(() => {
    const counts = new Map<string, number>();
    propiedades.forEach((p) => {
      counts.set(p.tipoInmueble, (counts.get(p.tipoInmueble) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);
  }, [propiedades]);

  const handleSeedDemo = async () => {
    if (!account) return;
    setIsSeeding(true);
    setFeedback(null);
    try {
      await seedDemoDataToFirestore({
        uid: account.uid,
        nombre: account.nombre,
        whatsapp: account.telefono || '573001234567',
        rol: account.rol,
      });
      setFeedback(
        'Se cargaron propiedades, propietarios, leads CRM, visitas y comisiones de demostración en Firestore.',
      );
    } finally {
      setIsSeeding(false);
    }
  };

  const handleClearDemo = async () => {
    if (!account) return;
    setIsSeeding(true);
    setFeedback(null);
    try {
      await clearDemoDataFromFirestore({
        uid: account.uid,
        nombre: account.nombre,
        rol: account.rol,
      });
      setFeedback('Se eliminaron todos los registros marcados como demostración.');
    } finally {
      setIsSeeding(false);
    }
  };

  const hasDemoItems = propiedades.some((p) => p.esDemo);

  return (
    <AdminLayout title={isSuperAdmin ? 'Dashboard Nacional' : 'Mi Resumen Operativo'}>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            {isSuperAdmin
              ? 'Tablero ejecutivo nacional'
              : `Panel de ${account?.nombre ?? 'Asesor'}`}
          </h1>
          <p className="text-sm text-stone-600 mt-0.5">
            Indicadores sincronizados en tiempo real con Cloud Firestore.
          </p>
        </div>

        {isSuperAdmin && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleSeedDemo()}
              disabled={isSeeding}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-stone-800 bg-white border border-stone-200 rounded-lg hover:bg-stone-100 disabled:opacity-60"
            >
              <Database className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cargar datos demo en Firestore</span>
            </button>
            {hasDemoItems && (
              <button
                type="button"
                onClick={() => void handleClearDemo()}
                disabled={isSeeding}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Limpiar datos demo</span>
              </button>
            )}
          </div>
        )}
      </div>

      {feedback && (
        <div className="mb-6 p-3.5 text-xs sm:text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl">
          {feedback}
        </div>
      )}

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <p className="text-xs text-stone-500">Total propiedades</p>
          <p className="text-2xl font-bold text-stone-900 font-mono tabular-nums mt-1.5">
            {stats.totalPropiedades}
          </p>
          <p className="text-xs text-stone-500 mt-1 tabular-nums">
            {stats.disponibles} disponibles · {stats.reservadas} reservadas
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <p className="text-xs text-stone-500">Vendidas y arrendadas</p>
          <p className="text-2xl font-bold text-stone-900 font-mono tabular-nums mt-1.5">
            {stats.vendidas + stats.arrendadas}
          </p>
          <p className="text-xs text-stone-500 mt-1 tabular-nums">
            {stats.vendidas} vendidas · {stats.arrendadas} arrendadas
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <p className="text-xs text-stone-500">Clientes CRM y visitas</p>
          <p className="text-2xl font-bold text-stone-900 font-mono tabular-nums mt-1.5">
            {stats.clientesPotenciales}
          </p>
          <p className="text-xs text-stone-500 mt-1 tabular-nums">
            {stats.visitasProgramadas} visitas activas · {stats.cerrados} cierres
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <p className="text-xs text-stone-500">
            {isSuperAdmin ? 'Comisiones totales' : 'Mis comisiones'}
          </p>
          <p className="text-xl font-bold text-emerald-900 font-mono tabular-nums mt-1.5 truncate">
            {formatCOP(stats.totalComisiones)}
          </p>
          <p className="text-xs text-stone-500 mt-1 tabular-nums">
            {isSuperAdmin
              ? `${stats.asesoresActivos}/${stats.totalAsesores} asesores activos`
              : `${comisiones.length} operaciones registradas`}
          </p>
        </div>
      </section>

      {/* Analytical Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-stone-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-stone-900 mb-4">
            Propiedades por departamento
          </h2>
          {byDepartamento.length === 0 ? (
            <p className="text-sm text-stone-500">Sin propiedades registradas.</p>
          ) : (
            <div className="space-y-3">
              {byDepartamento.map((item) => {
                const pct = Math.round(
                  (item.count / Math.max(1, stats.totalPropiedades)) * 100,
                );
                return (
                  <div key={item.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-stone-700">
                        {item.label}
                      </span>
                      <span className="font-mono text-stone-600 tabular-nums">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-900"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-stone-900 mb-4">
            Distribución por tipo de inmueble y operación
          </h2>
          {byTipo.length === 0 ? (
            <p className="text-sm text-stone-500">Sin propiedades registradas.</p>
          ) : (
            <div className="space-y-3">
              {byTipo.map((item) => {
                const pct = Math.round(
                  (item.count / Math.max(1, stats.totalPropiedades)) * 100,
                );
                return (
                  <div key={item.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-stone-700">
                        {item.label}
                      </span>
                      <span className="font-mono text-stone-600 tabular-nums">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-stone-100 grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-stone-500">En venta</span>
              <p className="text-lg font-bold font-mono text-stone-900 tabular-nums">
                {propiedades.filter((p) => p.operacion === 'venta').length}
              </p>
            </div>
            <div>
              <span className="text-stone-500">En arriendo</span>
              <p className="text-lg font-bold font-mono text-stone-900 tabular-nums">
                {propiedades.filter((p) => p.operacion === 'arriendo').length}
              </p>
            </div>
          </div>
        </div>
      </section>
    </AdminLayout>
  );
}
