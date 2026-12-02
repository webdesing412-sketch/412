import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../modules/auth/AuthContext';
import { useEmpresaConfig } from '../modules/config/ConfigContext';
import { usePageSeo } from '../utils/seo';

export function LoginPage() {
  const { config } = useEmpresaConfig();
  const {
    account,
    isAuthReady,
    isSubmitting,
    authError,
    firebaseReady,
    loginGoogle,
    loginEmail,
    registerEmail,
    logout,
    clearError,
  } = useAuth();

  usePageSeo({
    title: `Acceso al sistema — ${config.nombreComercial}`,
    description: 'Ingreso seguro para superadministradores y asesores inmobiliarios.',
    canonicalPath: '/acceso',
  });

  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [nombre, setNombre] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');

  if (isAuthReady && account) {
    if (account.rol === 'superadmin') {
      return <Navigate to="/admin" replace />;
    }
    if (account.rol === 'asesor' && account.activo) {
      return <Navigate to="/asesor" replace />;
    }
  }

  const handleEmailSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (authTab === 'login') {
      await loginEmail(email, password);
    } else {
      await registerEmail(nombre, email, password);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <header className="h-16 bg-white border-b border-stone-200 px-6 flex items-center justify-between">
        <Link
          to="/"
          className="text-lg font-bold tracking-tight text-stone-900"
        >
          {config.nombreComercial}
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Volver al portal</span>
        </Link>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
        <div>
          <p className="text-xs font-semibold text-emerald-900 mb-2">
            Plataforma interna · RBAC Firebase
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900">
            Acceso para administración y asesores inmobiliarios
          </h1>
          <p className="text-sm text-stone-600 mt-3 leading-relaxed">
            Gestiona el inventario nacional de propiedades, CRM Kanban de clientes,
            calendario de visitas, negociaciones y comisiones con aislamiento estricto
            por rol.
          </p>

          {!firebaseReady && (
            <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
              <p className="font-semibold">Firebase aún no está configurado</p>
              <p>
                Asegúrate de contar con <code className="font-mono">firebase-applet-config.json</code> válido, habilitar Google/Email en Firebase Authentication y desplegar <code className="font-mono">firestore.rules</code> y <code className="font-mono">storage.rules</code>.
              </p>
            </div>
          )}

          {account && account.rol === 'visitante' && (
            <div className="mt-6 p-5 bg-white border border-stone-200 rounded-xl space-y-3">
              <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm">
                <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Cuenta registrada con rol Visitante</span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Has iniciado sesión como <strong>{account.email}</strong>. Por seguridad, las cuentas nuevas ingresan como Visitantes hasta que el Superadministrador asigne el rol de Asesor en <em>Asesores y Usuarios</em>.
              </p>
              <div className="flex items-center gap-3 pt-1">
                <Link
                  to="/propiedades"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-900 rounded-lg"
                >
                  Explorar catálogo público
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="px-4 py-2 text-xs font-medium text-stone-700 bg-stone-100 rounded-lg hover:bg-stone-200"
                >
                  Cerrar sesión
                </button>
              </div>
            </div>
          )}

          {account && !account.activo && (
            <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 space-y-2">
              <p className="font-semibold">Cuenta desactivada</p>
              <p>Tu acceso interno fue deshabilitado por el Superadministrador.</p>
              <button
                type="button"
                onClick={() => void logout()}
                className="underline font-medium"
              >
                Cerrar sesión
              </button>
            </div>
          )}

          {(!account || (account.rol !== 'visitante' && account.activo)) && (
            <div className="mt-6 bg-white border border-stone-200 rounded-xl p-6 space-y-5">
              {authError && (
                <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg flex items-start justify-between gap-3">
                  <span>{authError}</span>
                  <button
                    type="button"
                    onClick={clearError}
                    className="underline font-medium shrink-0"
                  >
                    Cerrar
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => void loginGoogle()}
                disabled={isSubmitting || !firebaseReady}
                style={{ backgroundColor: config.colorPrimario }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white rounded-lg hover:opacity-90 disabled:opacity-60"
              >
                <span>
                  {isSubmitting ? 'Conectando...' : 'Ingresar con Google'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <div className="relative text-center text-xs text-stone-400">
                <span className="bg-white px-3 relative z-10">
                  o con correo y contraseña
                </span>
                <div className="border-t border-stone-200 absolute inset-x-0 top-1/2" />
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 bg-stone-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setAuthTab('login')}
                  className={`py-1.5 text-xs font-medium rounded-md ${
                    authTab === 'login'
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600'
                  }`}
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab('register')}
                  className={`py-1.5 text-xs font-medium rounded-md ${
                    authTab === 'register'
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600'
                  }`}
                >
                  Registrar cuenta
                </button>
              </div>

              <form onSubmit={handleEmailSubmit} className="space-y-3">
                {authTab === 'register' && (
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      Nombre completo
                    </label>
                    <input
                      type="text"
                      required
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Contraseña
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !firebaseReady}
                  className="w-full py-2.5 text-sm font-semibold text-stone-900 bg-stone-100 border border-stone-200 rounded-lg hover:bg-stone-200 disabled:opacity-60"
                >
                  {authTab === 'login' ? 'Entrar con correo' : 'Crear cuenta'}
                </button>
              </form>

              <p className="flex items-center gap-1.5 text-[11px] text-stone-500">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-800 shrink-0" aria-hidden="true" />
                <span>
                  Sesiones verificadas directamente con Firebase Authentication.
                </span>
              </p>
            </div>
          )}
        </div>

        <div className="hidden lg:block rounded-2xl overflow-hidden border border-stone-200 h-[520px]">
          <img
            src="/src/assets/images/prop_oficina_medellin_1796227130470.jpg"
            alt="Oficina corporativa inmobiliaria en Medellín"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </main>
    </div>
  );
}
