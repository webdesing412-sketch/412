import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Pencil, Search, Trash2, X } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { ConfirmModal } from '../../components/ConfirmModal';
import { useAuth } from '../../modules/auth/AuthContext';
import {
  deletePropietario,
  savePropietario,
  subscribeToAsesoresPublicos,
  subscribeToPropietarios,
} from '../../services/realestateService';
import type { AsesorPublico, Propietario } from '../../types/domain';
import { isValidEmail, isValidPhone } from '../../utils/validation';

export function OwnersAdminPage() {
  const { account } = useAuth();
  const [propietarios, setPropietarios] = useState<Propietario[]>([]);
  const [asesores, setAsesores] = useState<AsesorPublico[]>([]);
  const [search, setSearch] = useState<string>('');
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<Propietario | null>(null);
  const [toDelete, setToDelete] = useState<Propietario | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const [nombreCompleto, setNombreCompleto] = useState<string>('');
  const [documento, setDocumento] = useState<string>('');
  const [telefono, setTelefono] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [ciudad, setCiudad] = useState<string>('Bogotá D.C.');
  const [observaciones, setObservaciones] = useState<string>('');
  const [asesorId, setAsesorId] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!account) return;
    const u1 = subscribeToPropietarios(account, setPropietarios, (err) => {
      setErrorMsg(err.message);
    });
    const u2 = subscribeToAsesoresPublicos(setAsesores);
    return () => {
      u1();
      u2();
    };
  }, [account]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return propietarios;
    return propietarios.filter(
      (o) =>
        o.nombreCompleto.toLowerCase().includes(q) ||
        o.documento.toLowerCase().includes(q) ||
        o.telefono.toLowerCase().includes(q) ||
        o.ciudad.toLowerCase().includes(q),
    );
  }, [propietarios, search]);

  if (!account) return null;

  const openModal = (item: Propietario | null) => {
    setEditing(item);
    setErrorMsg(null);
    if (item) {
      setNombreCompleto(item.nombreCompleto);
      setDocumento(item.documento);
      setTelefono(item.telefono);
      setEmail(item.email);
      setCiudad(item.ciudad);
      setObservaciones(item.observaciones);
      setAsesorId(item.asesorId);
    } else {
      setNombreCompleto('');
      setDocumento('');
      setTelefono('');
      setEmail('');
      setCiudad('Bogotá D.C.');
      setObservaciones('');
      setAsesorId(account.uid);
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    if (nombreCompleto.trim().length < 2) {
      setErrorMsg('El nombre completo debe tener al menos 2 caracteres.');
      return;
    }
    if (!isValidPhone(telefono)) {
      setErrorMsg('Ingresa un número de teléfono válido.');
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMsg('El correo electrónico no es válido.');
      return;
    }
    setSaving(true);
    try {
      await savePropietario(
        {
          nombreCompleto: nombreCompleto.trim(),
          documento: documento.trim(),
          telefono: telefono.trim(),
          email: email.trim(),
          ciudad: ciudad.trim(),
          observaciones: observaciones.trim(),
          asesorId:
            account.rol === 'superadmin' && asesorId ? asesorId : account.uid,
          esDemo: editing?.esDemo ?? false,
        },
        editing?.id,
      );
      setModalOpen(false);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar el propietario.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Propietarios"
      actionLabel="Registrar propietario"
      onAction={() => openModal(null)}
    >
      <div className="bg-white border border-stone-200 rounded-xl p-4 mb-6 flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, documento o ciudad..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
          />
        </div>
        <span className="text-xs text-stone-500 font-mono tabular-nums">
          {filtered.length} registros
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-12 text-center">
          <p className="text-base font-semibold text-stone-900">
            Sin propietarios registrados
          </p>
          <p className="text-sm text-stone-500 mt-1 mb-4">
            Registra los propietarios que consignan inmuebles para vincularlos a cada propiedad.
          </p>
          <button
            type="button"
            onClick={() => openModal(null)}
            className="px-4 py-2 text-sm font-semibold text-white bg-emerald-900 rounded-lg"
          >
            Nuevo propietario
          </button>
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-xs font-medium text-stone-500">
                  <th className="py-3 px-4">Nombre completo</th>
                  <th className="py-3 px-4">Documento</th>
                  <th className="py-3 px-4">Teléfono y correo</th>
                  <th className="py-3 px-4">Ciudad</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-stone-50/70">
                    <td className="py-3 px-4 font-medium text-stone-900">
                      {o.nombreCompleto}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-stone-600">
                      {o.documento || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-stone-600">
                      <p>{o.telefono}</p>
                      <p className="text-stone-400">{o.email || 'Sin correo'}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-stone-600">
                      {o.ciudad || '—'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openModal(o)}
                          className="p-1.5 text-stone-400 hover:text-stone-900"
                          aria-label={`Editar ${o.nombreCompleto}`}
                        >
                          <Pencil className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setToDelete(o)}
                          className="p-1.5 text-stone-400 hover:text-red-600"
                          aria-label={`Eliminar ${o.nombreCompleto}`}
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

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="owner-modal-title"
        >
          <div className="bg-white border border-stone-200 rounded-xl w-full max-w-lg p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2
                id="owner-modal-title"
                className="text-base font-semibold text-stone-900"
              >
                {editing ? 'Editar propietario' : 'Registrar propietario'}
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

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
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
                    Documento (CC / NIT)
                  </label>
                  <input
                    type="text"
                    value={documento}
                    onChange={(e) => setDocumento(e.target.value)}
                    placeholder="Ej. CC 71.789.456"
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

                {account.rol === 'superadmin' && asesores.length > 0 && (
                  <div className="sm:col-span-2">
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
                            {a.nombre} ({a.ciudad})
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Observaciones privadas
                  </label>
                  <textarea
                    rows={3}
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>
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
                  {saving ? 'Guardando...' : 'Guardar propietario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(toDelete)}
        title="Eliminar propietario"
        description={`Se eliminará la ficha privada de «${toDelete?.nombreCompleto ?? ''}».`}
        confirmLabel="Eliminar"
        isSubmitting={isDeleting}
        onConfirm={() => {
          if (!toDelete) return;
          setIsDeleting(true);
          deletePropietario(toDelete.id)
            .then(() => setToDelete(null))
            .finally(() => setIsDeleting(false));
        }}
        onCancel={() => setToDelete(null)}
      />
    </AdminLayout>
  );
}
