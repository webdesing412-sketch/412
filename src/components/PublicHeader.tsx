import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../modules/auth/AuthContext';
import { useEmpresaConfig } from '../modules/config/ConfigContext';

export function PublicHeader() {
  const { config } = useEmpresaConfig();
  const { account } = useAuth();
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);

  const dashboardRoute =
    account?.rol === 'superadmin'
      ? '/admin'
      : account?.rol === 'asesor'
        ? '/asesor'
        : '/acceso';

  const actionLabel =
    account?.rol === 'superadmin'
      ? 'Panel Admin'
      : account?.rol === 'asesor'
        ? 'Panel Asesor'
        : account
          ? 'Mi Cuenta'
          : 'Ingresar';

  return (
    <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-sm border-b border-stone-200">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0"
        >
          {config.logoUrl && (
            <img
              src={config.logoUrl}
              alt={config.nombreComercial}
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded object-cover"
            />
          )}
          <span>{config.nombreComercial}</span>
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600"
          aria-label="Navegación pública"
        >
          <NavLink
            to="/propiedades?operacion=venta"
            className="hover:text-stone-900 transition-colors whitespace-nowrap shrink-0"
          >
            Comprar
          </NavLink>
          <NavLink
            to="/propiedades?operacion=arriendo"
            className="hover:text-stone-900 transition-colors whitespace-nowrap shrink-0"
          >
            Arrendar
          </NavLink>
          <NavLink
            to="/vender"
            className="hover:text-stone-900 transition-colors whitespace-nowrap shrink-0"
          >
            Vender
          </NavLink>
          <NavLink
            to="/propiedades"
            className="hover:text-stone-900 transition-colors whitespace-nowrap shrink-0"
          >
            Catálogo
          </NavLink>
          <NavLink
            to="/nosotros"
            className="hover:text-stone-900 transition-colors whitespace-nowrap shrink-0"
          >
            Nosotros
          </NavLink>
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={dashboardRoute}
            style={{ backgroundColor: config.colorPrimario }}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-white rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            {actionLabel}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 text-stone-700 hover:text-stone-900 rounded-lg"
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Nav Panel */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-b border-stone-200 px-4 py-4 space-y-2 shadow-sm">
          <Link
            to="/propiedades?operacion=venta"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-stone-700"
          >
            Comprar inmuebles
          </Link>
          <Link
            to="/propiedades?operacion=arriendo"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-stone-700"
          >
            Arrendar inmuebles
          </Link>
          <Link
            to="/vender"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-stone-700"
          >
            Consignar o vender propiedad
          </Link>
          <Link
            to="/propiedades"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-stone-700"
          >
            Explorar catálogo completo
          </Link>
          <Link
            to="/nosotros"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-stone-700"
          >
            Sobre nosotros y contacto
          </Link>
        </div>
      )}
    </header>
  );
}
