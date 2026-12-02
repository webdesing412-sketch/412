import { useEffect, useMemo, useState } from 'react';
import { Eye, Pencil, Search, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/AdminLayout';
import { ConfirmModal } from '../../components/ConfirmModal';
import { useAuth } from '../../modules/auth/AuthContext';
import {
  createPropiedad,
  deletePropiedad,
  subscribeToAsesoresPublicos,
  subscribeToPropietarios,
  subscribeToStaffPropiedades,
  updatePropiedad,
} from '../../services/realestateService';
import type {
  AsesorPublico,
  EstadoComercial,
  Propiedad,
  Propietario,
} from '../../types/domain';
import {
  formatArea,
  formatCOP,
  getEstadoComercialLabel,
  getOperacionLabel,
} from '../../utils/formatters';
import { PropertyFormModal } from './PropertyFormModal';

export function PropertiesAdminPage() {
  const { account } = useAuth();
  const [propiedades, setPropiedades] = useState<Propiedad[]>([]);
  const [asesores, setAsesores] = useState<AsesorPublico[]>([]);
  const [propietarios, setPropietarios] = useState<Propietario[]>([]);
  const [search, setSearch] = useState<string>('');
  const [estadoFilter, setEstadoFilter] = useState<'todos' | EstadoComercial>('todos');
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<Propiedad | null>(null);
  const [toDelete, setToDelete] = useState<Propiedad | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  useEffect(() => {
    if (!account) return;
    const unsub1 = subscribeToStaffPropiedades(account, setPropiedades, () => {});
    const unsub2 = subscribeToAsesoresPublicos(setAsesores);
    const unsub3 = subscribeToPropietarios(account, setPropietarios, () => {});
    return () => {
      unsub1();
      unsub2();
      unsub3();
    };
  }, [account]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return propiedades.filter((p) => {
      if (estadoFilter !== 'todos' && p.estadoComercial !== estadoFilter) {
        return false;
      }
      if (q) {
        return (
          p.titulo.toLowerCase().includes(q) ||
          p.codigo.toLowerCase().includes(q) ||
          p.municipio.toLowerCase().includes(q) ||
          p.barrio.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [propiedades, search, estadoFilter]);

  if (!account) return null;

  return (
    <AdminLayout
      title="Gestión de Propiedades"
      actionLabel="Registrar inmueble"
      onAction={() => {
        setEditing(null);
        setModalOpen(true);
      }}
    >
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
            placeholder="Buscar por código, título o ciudad..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
          />
        </div>

        <select
          value={estadoFilter}
          onChange={(e) =>
            setEstadoFilter(e.target.value as 'todos' | EstadoComercial)
          }
          className="px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
        >
          <option value="todos">Todos los estados</option>
          <option value="disponible">Disponibles</option>
          <option value="reservado">Reservados</option>
          <option value="vendido">Vendidos</option>
          <option value="arrendado">Arrendados</option>
          <option value="suspendido">Suspendidos</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-12 text-center">
          <p className="text-base font-semibold text-stone-900">
            No hay inmuebles registrados
          </p>
          <p className="text-sm text-stone-500 mt-1 mb-4">
            Registra una propiedad nueva o carga datos de demostración desde el Dashboard.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="px-4 py-2 text-sm font-semibold text-white bg-emerald-900 rounded-lg"
          >
            Registrar primer inmueble
          </button>
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-xs font-medium text-stone-500">
                  <th className="py-3 px-4">Código</th>
                  <th className="py-3 px-4">Inmueble</th>
                  <th className="py-3 px-4">Ubicación</th>
                  <th className="py-3 px-4 text-right">Precio (COP)</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-stone-50/70">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-stone-800 whitespace-nowrap">
                      {p.codigo}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <p className="font-medium text-stone-900 truncate">
                        {p.titulo}
                      </p>
                      <p className="text-xs text-stone-500">
                        {p.tipoInmueble} · {getOperacionLabel(p.operacion)} ·{' '}
                        {formatArea(p.areaConstruida)}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-stone-600 whitespace-nowrap">
                      {p.barrio}, {p.municipio}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-stone-900 tabular-nums whitespace-nowrap">
                      {formatCOP(p.precio)}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <span
                        className={`font-medium ${
                          p.estadoComercial === 'disponible'
                            ? 'text-emerald-800'
                            : p.estadoComercial === 'reservado'
                              ? 'text-amber-700'
                              : 'text-stone-600'
                        }`}
                      >
                        {getEstadoComercialLabel(p.estadoComercial)}
                      </span>
                      {!p.publicada && (
                        <span className="text-stone-400 ml-1">(Oculta)</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {p.publicada && p.estadoComercial === 'disponible' && (
                          <Link
                            to={`/inmueble/${p.slug}`}
                            target="_blank"
                            className="p-1.5 text-stone-400 hover:text-emerald-800"
                            aria-label="Ver ficha pública"
                          >
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(p);
                            setModalOpen(true);
                          }}
                          className="p-1.5 text-stone-400 hover:text-stone-900"
                          aria-label={`Editar ${p.codigo}`}
                        >
                          <Pencil className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setToDelete(p)}
                          className="p-1.5 text-stone-400 hover:text-red-600"
                          aria-label={`Eliminar ${p.codigo}`}
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <PropertyFormModal
        isOpen={modalOpen}
        editing={editing}
        account={account}
        existingCount={propiedades.length}
        asesores={asesores}
        propietarios={propietarios}
        onClose={() => setModalOpen(false)}
        onSave={async (data, editingId) => {
          const actor = {
            uid: account.uid,
            nombre: account.nombre,
            rol: account.rol,
          };
          if (editingId) {
            await updatePropiedad(editingId, data, actor);
          } else {
            await createPropiedad(data, propiedades.length, actor);
          }
        }}
      />

      <ConfirmModal
        isOpen={Boolean(toDelete)}
        title="Eliminar inmueble"
        description={`Se eliminará permanentemente «${toDelete?.titulo ?? ''}» (${toDelete?.codigo ?? ''}) de Firestore.`}
        confirmLabel="Eliminar inmueble"
        isSubmitting={isDeleting}
        onConfirm={() => {
          if (!toDelete) return;
          setIsDeleting(true);
          deletePropiedad(toDelete, {
            uid: account.uid,
            nombre: account.nombre,
            rol: account.rol,
          })
            .then(() => setToDelete(null))
            .finally(() => setIsDeleting(false));
        }}
        onCancel={() => setToDelete(null)}
      />
    </AdminLayout>
  );
}
