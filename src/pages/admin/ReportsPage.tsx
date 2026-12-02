import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useAuth } from '../../modules/auth/AuthContext';
import {
  subscribeToClientesCRM,
  subscribeToComisiones,
  subscribeToStaffPropiedades,
  subscribeToUsers,
  subscribeToVisitas,
} from '../../services/realestateService';
import type {
  ClienteCRM,
  Comision,
  Propiedad,
  UserAccount,
  Visita,
} from '../../types/domain';
import {
  formatCOP,
  getEstadoClienteLabel,
  getEstadoComercialLabel,
  getEstadoLiquidacionLabel,
  getOperacionLabel,
} from '../../utils/formatters';

function downloadCsv(filename: string, headers: string[], rows: string[][]): void {
  const escapeCell = (val: string) =>
    `"${String(val).replace(/"/g, '""')}"`;
  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ];
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ReportsPage() {
  const { account } = useAuth();
  const [propiedades, setPropiedades] = useState<Propiedad[]>([]);
  const [clientes, setClientes] = useState<ClienteCRM[]>([]);
  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [comisiones, setComisiones] = useState<Comision[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);

  useEffect(() => {
    if (!account) return;
    const u1 = subscribeToStaffPropiedades(account, setPropiedades, () => {});
    const u2 = subscribeToClientesCRM(account, setClientes, () => {});
    const u3 = subscribeToVisitas(account, setVisitas, () => {});
    const u4 = subscribeToComisiones(account, setComisiones, () => {});
    const u5 = subscribeToUsers(setUsers, () => {});
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
    };
  }, [account]);

  const byDepartamento = useMemo(() => {
    const map = new Map<string, { count: number; valorTotal: number }>();
    propiedades.forEach((p) => {
      const key = p.departamento || 'Otro';
      const cur = map.get(key) ?? { count: 0, valorTotal: 0 };
      cur.count += 1;
      cur.valorTotal += p.precio;
      map.set(key, cur);
    });
    return Array.from(map.entries())
      .map(([departamento, data]) => ({ departamento, ...data }))
      .sort((a, b) => b.count - a.count);
  }, [propiedades]);

  const advisorPerformance = useMemo(() => {
    const staff = users.filter(
      (u) => u.rol === 'asesor' || u.rol === 'superadmin',
    );
    return staff.map((u) => {
      const props = propiedades.filter((p) => p.asesorId === u.uid).length;
      const leads = clientes.filter((c) => c.asesorId === u.uid).length;
      const vis = visitas.filter((v) => v.asesorId === u.uid).length;
      const comTotal = comisiones
        .filter((c) => c.asesorId === u.uid)
        .reduce((acc, c) => acc + c.valorAsesor, 0);
      return {
        uid: u.uid,
        nombre: u.nombre,
        ciudad: u.ciudad || 'Colombia',
        props,
        leads,
        vis,
        comTotal,
      };
    });
  }, [users, propiedades, clientes, visitas, comisiones]);

  if (!account) return null;

  const exportPropiedadesCsv = () => {
    downloadCsv(
      'inventario_propiedades.csv',
      [
        'Codigo',
        'Titulo',
        'Tipo',
        'Operacion',
        'Precio_COP',
        'Departamento',
        'Municipio',
        'Barrio',
        'Area_m2',
        'Estado',
        'Asesor',
      ],
      propiedades.map((p) => [
        p.codigo,
        p.titulo,
        p.tipoInmueble,
        getOperacionLabel(p.operacion),
        String(p.precio),
        p.departamento,
        p.municipio,
        p.barrio,
        String(p.areaConstruida),
        getEstadoComercialLabel(p.estadoComercial),
        p.asesorNombre,
      ]),
    );
  };

  const exportClientesCsv = () => {
    downloadCsv(
      'crm_clientes.csv',
      [
        'Nombre',
        'Telefono',
        'Correo',
        'Ciudad',
        'Tipo',
        'Operacion',
        'Propiedad_Codigo',
        'Presupuesto_COP',
        'Etapa',
        'Fuente',
      ],
      clientes.map((c) => [
        c.nombreCompleto,
        c.telefono,
        c.email,
        c.ciudad,
        c.tipoCliente,
        getOperacionLabel(c.operacionDeseada),
        c.propiedadCodigo,
        String(c.presupuesto),
        getEstadoClienteLabel(c.estado),
        c.fuente,
      ]),
    );
  };

  const exportComisionesCsv = () => {
    downloadCsv(
      'comisiones_nacionales.csv',
      [
        'Propiedad',
        'Asesor',
        'Operacion',
        'Valor_Negocio_COP',
        'Comision_Total_COP',
        'Valor_Asesor_COP',
        'Valor_Inmobiliaria_COP',
        'Fecha_Cierre',
        'Estado',
      ],
      comisiones.map((c) => [
        c.propiedadCodigo,
        c.asesorNombre,
        getOperacionLabel(c.operacion),
        String(c.valorNegocio),
        String(c.valorTotalComision),
        String(c.valorAsesor),
        String(c.valorInmobiliaria),
        c.fechaCierre,
        getEstadoLiquidacionLabel(c.estadoLiquidacion),
      ]),
    );
  };

  return (
    <AdminLayout title="Reportes y Exportación">
      <div className="bg-white border border-stone-200 rounded-xl p-6 mb-6">
        <h2 className="text-base font-semibold text-stone-900">
          Exportar bases operativas (CSV)
        </h2>
        <p className="text-xs text-stone-500 mt-1 mb-4">
          Descarga reportes estructurados compatibles con Excel para análisis financiero y comercial.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={exportPropiedadesCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-900 rounded-lg hover:opacity-90"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar propiedades ({propiedades.length})</span>
          </button>
          <button
            type="button"
            onClick={exportClientesCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-stone-800 bg-stone-50 border border-stone-200 rounded-lg hover:bg-stone-100"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar CRM ({clientes.length})</span>
          </button>
          <button
            type="button"
            onClick={exportComisionesCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-stone-800 bg-stone-50 border border-stone-200 rounded-lg hover:bg-stone-100"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar comisiones ({comisiones.length})</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-stone-200">
            <h2 className="text-base font-semibold text-stone-900">
              Desempeño por asesor
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-xs font-medium text-stone-500">
                  <th className="py-3 px-4">Asesor</th>
                  <th className="py-3 px-4 text-right">Prop.</th>
                  <th className="py-3 px-4 text-right">CRM</th>
                  <th className="py-3 px-4 text-right">Visitas</th>
                  <th className="py-3 px-4 text-right">Comisión asesor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs">
                {advisorPerformance.map((row) => (
                  <tr key={row.uid}>
                    <td className="py-3 px-4">
                      <p className="font-medium text-stone-900">{row.nombre}</p>
                      <p className="text-stone-400">{row.ciudad}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {row.props}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {row.leads}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {row.vis}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-900 tabular-nums whitespace-nowrap">
                      {formatCOP(row.comTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-stone-200">
            <h2 className="text-base font-semibold text-stone-900">
              Valor de cartera por departamento
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-xs font-medium text-stone-500">
                  <th className="py-3 px-4">Departamento</th>
                  <th className="py-3 px-4 text-right">Inmuebles</th>
                  <th className="py-3 px-4 text-right">Valor acumulado (COP)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs">
                {byDepartamento.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="py-8 px-4 text-center text-stone-500"
                    >
                      Sin propiedades registradas.
                    </td>
                  </tr>
                ) : (
                  byDepartamento.map((row) => (
                    <tr key={row.departamento}>
                      <td className="py-3 px-4 font-medium text-stone-900">
                        {row.departamento}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {row.count}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-stone-900 tabular-nums whitespace-nowrap">
                        {formatCOP(row.valorTotal)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
