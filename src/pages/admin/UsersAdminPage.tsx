import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Search, UserPlus, X } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { DEPARTAMENTOS_COLOMBIA } from '../../data/colombia';
import { useAuth } from '../../modules/auth/AuthContext';
import {
  createManualAsesorInvite,
  subscribeToUsers,
  updateUserRoleAndStatus,
} from '../../services/realestateService';
import type { UserAccount, UserRole } from '../../types/domain';
import { formatTimestampEs, getRoleLabel } from '../../utils/formatters';
import { isValidEmail, isValidPhone } from '../../utils/validation';

export function UsersAdminPage() {
  const { account } = useAuth();
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [search, setSearch] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<'todos' | UserRole>('todos');
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [inviteOpen, setInviteOpen] = useState<boolean>(false);
  const [invNombre, setInvNombre] = useState<string>('');
  const [invEmail, setInvEmail] = useState<string>('');
  const [invTelefono, setInvTelefono] = useState<string>('');
  const [invCiudad, setInvCiudad] = useState<string>('Bogotá D.C.');
  const [invSubmitting, setInvSubmitting] = useState<boolean>(false);

  const allCities = useMemo(() => {
    const list: string[] = [];
    DEPARTAMENTOS_COLOMBIA.forEach((d) => {
      d.municipios.forEach((m) => list.push(m.nombre));
    });
    return Array.from(new Set(list)).sort((a, b) => a.localeCompare(b));
  }, []);

  useEffect(() => {
    if (!account || account.rol !== 'superadmin') return;
    const unsub = subscribeToUsers(setUsers, (err) => {
      setErrorMsg(err.message);
    });
    return () => unsub();
  }, [account]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'todos' && u.rol !== roleFilter) return false;
      if (q) {
        return (
          u.nombre.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.ciudad.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [users, search, roleFilter]);

  if (!account) return null;

  const actor = { uid: account.uid, nombre: account.nombre, rol: account.rol };

  const handleRoleChange = async (target: UserAccount, newRole: UserRole) => {
    if (target.uid === account.uid && newRole !== 'superadmin') {
      setErrorMsg('No puedes degradar tu propio rol de Superadministrador.');
      return;
    }
    setSavingUid(target.uid);
    setErrorMsg(null);
    setFeedback(null);
    try {
      await updateUserRoleAndStatus(
        target,
        { rol: newRole, activo: target.activo },
        actor,
      );
      setFeedback(
        `Rol de ${target.nombre} actualizado a ${getRoleLabel(newRole)}.`,
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo actualizar el rol.',
      );
    } finally {
      setSavingUid(null);
    }
  };

  const handleToggleActivo = async (target: UserAccount) => {
    if (target.uid === account.uid) {
      setErrorMsg('No puedes desactivar tu propia cuenta.');
      return;
    }
    setSavingUid(target.uid);
    setErrorMsg(null);
    setFeedback(null);
    try {
      await updateUserRoleAndStatus(
        target,
        { rol: target.rol, activo: !target.activo },
        actor,
      );
      setFeedback(
        `Cuenta de ${target.nombre} ${!target.activo ? 'activada' : 'desactivada'}.`,
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo cambiar el estado del usuario.',
      );
    } finally {
      setSavingUid(null);
    }
  };

  const handleInviteSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    if (invNombre.trim().length < 2) {
      setErrorMsg('Ingresa el nombre completo del asesor.');
      return;
    }
    if (!isValidEmail(invEmail) || !invEmail.trim()) {
      setErrorMsg('Ingresa un correo electrónico válido.');
      return;
    }
    if (!isValidPhone(invTelefono)) {
      setErrorMsg('Ingresa un teléfono o WhatsApp válido (7 a 15 dígitos).');
      return;
    }
    setInvSubmitting(true);
    try {
      const slugUid = `asesor_${invEmail
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '_')
        .slice(0, 48)}_${Date.now().toString(36)}`;
      await createManualAsesorInvite(
        {
          uid: slugUid,
          nombre: invNombre.trim(),
          email: invEmail.trim().toLowerCase(),
          telefono: invTelefono.trim(),
          ciudad: invCiudad,
        },
        actor,
      );
      setFeedback(
        `Ficha pública y registro de asesor creado para ${invNombre.trim()}. Cuando inicie sesión con su correo, podrás vincular o activar su UID de autenticación.`,
      );
      setInvNombre('');
      setInvEmail('');
      setInvTelefono('');
      setInviteOpen(false);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo registrar el perfil del asesor.',
      );
    } finally {
      setInvSubmitting(false);
    }
  };

  return (
    <AdminLayout
      title="Asesores y Usuarios"
      actionLabel="Registrar asesor"
      onAction={() => setInviteOpen(true)}
    >
      <div className="mb-6 bg-white border border-stone-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, correo o ciudad..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'todos' | UserRole)}
            className="px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
          >
            <option value="todos">Todos los roles</option>
            <option value="superadmin">Superadministrador</option>
            <option value="asesor">Asesor inmobiliario</option>
            <option value="visitante">Visitante</option>
          </select>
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

      <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200 text-xs font-medium text-stone-500">
                <th className="py-3 px-4">Usuario</th>
                <th className="py-3 px-4">Contacto y ciudad</th>
                <th className="py-3 px-4">Rol asignado</th>
                <th className="py-3 px-4">Estado</th>
                <th className="py-3 px-4">Registro</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-4 text-center text-sm text-stone-500"
                  >
                    No se encontraron usuarios con los criterios aplicados.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => {
                  const isSelf = u.uid === account.uid;
                  const busy = savingUid === u.uid;
                  return (
                    <tr key={u.uid} className="hover:bg-stone-50/60">
                      <td className="py-3 px-4">
                        <p className="font-medium text-stone-900">{u.nombre}</p>
                        <p className="text-xs text-stone-500">{u.email}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-600">
                        <p>{u.telefono || 'Sin teléfono'}</p>
                        <p className="text-stone-400">{u.ciudad || 'Colombia'}</p>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={`Rol de ${u.nombre}`}
                          value={u.rol}
                          disabled={busy || isSelf}
                          onChange={(e) =>
                            void handleRoleChange(u, e.target.value as UserRole)
                          }
                          className="px-2.5 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg disabled:opacity-60"
                        >
                          <option value="visitante">Visitante</option>
                          <option value="asesor">Asesor inmobiliario</option>
                          <option value="superadmin">Superadministrador</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span
                          className={`font-medium ${
                            u.activo ? 'text-emerald-800' : 'text-stone-400'
                          }`}
                        >
                          {u.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-500 whitespace-nowrap">
                        {formatTimestampEs(u.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={busy || isSelf}
                          onClick={() => void handleToggleActivo(u)}
                          className="px-3 py-1.5 text-xs font-medium text-stone-700 bg-stone-50 border border-stone-200 rounded-lg hover:bg-stone-100 disabled:opacity-40"
                        >
                          {u.activo ? 'Desactivar' : 'Activar'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="invite-asesor-title"
        >
          <div className="bg-white border border-stone-200 rounded-xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-emerald-900" aria-hidden="true" />
                <h2
                  id="invite-asesor-title"
                  className="text-base font-semibold text-stone-900"
                >
                  Registrar ficha de asesor
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="p-1 text-stone-400 hover:text-stone-900"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleInviteSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Nombre completo
                </label>
                <input
                  type="text"
                  required
                  value={invNombre}
                  onChange={(e) => setInvNombre(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  required
                  value={invEmail}
                  onChange={(e) => setInvEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  WhatsApp / Teléfono
                </label>
                <input
                  type="tel"
                  required
                  placeholder="Ej. 3104567890"
                  value={invTelefono}
                  onChange={(e) => setInvTelefono(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Ciudad principal
                </label>
                <select
                  value={invCiudad}
                  onChange={(e) => setInvCiudad(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                >
                  {allCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={invSubmitting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-900 rounded-lg hover:opacity-90 disabled:opacity-60"
                >
                  {invSubmitting ? 'Guardando...' : 'Crear asesor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
