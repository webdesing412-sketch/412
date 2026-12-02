import { useState, type ReactNode } from 'react';
import {
  BarChart3,
  Building2,
  CalendarDays,
  DollarSign,
  ExternalLink,
  FileCheck2,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldAlert,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../modules/auth/AuthContext';
import { useEmpresaConfig } from '../modules/config/ConfigContext';
import { getRoleLabel } from '../utils/formatters';

interface AdminLayoutProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  children: ReactNode;
}

export function AdminLayout({
  title,
  actionLabel,
  onAction,
  children,
}: AdminLayoutProps) {
  const { account, logout } = useAuth();
  const { config } = useEmpresaConfig();
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const location = useLocation();

  const isSuperAdmin = account?.rol === 'superadmin';
  const base = isSuperAdmin ? '/admin' : '/asesor';

  const navItems = isSuperAdmin
    ? [
        { to: `${base}`, label: 'Dashboard', icon: LayoutDashboard, exact: true },
        { to: `${base}/propiedades`, label: 'Propiedades', icon: Building2 },
        { to: `${base}/asesores`, label: 'Asesores y Usuarios', icon: UserCog },
        { to: `${base}/propietarios`, label: 'Propietarios', icon: FileCheck2 },
        { to: `${base}/crm`, label: 'CRM Clientes', icon: Users },
        { to: `${base}/visitas`, label: 'Visitas', icon: CalendarDays },
        { to: `${base}/negociaciones`, label: 'Negociaciones', icon: Handshake },
        { to: `${base}/comisiones`, label: 'Comisiones', icon: DollarSign },
        { to: `${base}/reportes`, label: 'Reportes', icon: BarChart3 },
        { to: `${base}/configuracion`, label: 'Configuración', icon: Settings },
        { to: `${base}/auditoria`, label: 'Auditoría', icon: ShieldAlert },
      ]
    : [
        { to: `${base}`, label: 'Mi Resumen', icon: LayoutDashboard, exact: true },
        { to: `${base}/propiedades`, label: 'Mis Propiedades', icon: Building2 },
        { to: `${base}/propietarios`, label: 'Propietarios', icon: FileCheck2 },
        { to: `${base}/crm`, label: 'Mis Clientes CRM', icon: Users },
        { to: `${base}/visitas`, label: 'Mis Visitas', icon: CalendarDays },
        { to: `${base}/negociaciones`, label: 'Negociaciones', icon: Handshake },
        { to: `${base}/comisiones`, label: 'Mis Comisiones', icon: DollarSign },
      ];

  const renderSidebar = (onNav?: () => void) => (
    <div className="flex flex-col h-full bg-white">
      <div className="h-16 px-5 border-b border-stone-200 flex items-center justify-between">
        <Link
          to={base}
          onClick={onNav}
          className="flex items-center gap-2 text-base font-bold text-stone-900 truncate"
        >
          {config.logoUrl && (
            <img
              src={config.logoUrl}
              alt={config.nombreComercial}
              referrerPolicy="no-referrer"
              className="h-6 w-6 rounded object-cover shrink-0"
            />
          )}
          <span className="truncate">{config.nombreComercial}</span>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? location.pathname === item.to
            : location.pathname.startsWith(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNav}
              className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                active
                  ? 'bg-emerald-950 text-white'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-stone-200 space-y-2.5">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-stone-900 truncate">
            {account?.nombre ?? 'Usuario'}
          </p>
          <p className="text-xs text-stone-500 truncate">
            {account ? getRoleLabel(account.rol) : ''}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-stone-700 bg-stone-50 border border-stone-200 rounded-lg hover:bg-stone-100 whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Portal</span>
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-50 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Salir</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone-50 flex">
      <aside className="hidden lg:block w-64 shrink-0 border-r border-stone-200 sticky top-0 h-screen">
        {renderSidebar()}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-stone-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full border-r border-stone-200 z-10 bg-white">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 p-2 text-stone-500 hover:text-stone-900"
              aria-label="Cerrar menú"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            {renderSidebar(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-white/95 backdrop-blur-sm border-b border-stone-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-stone-600 hover:text-stone-900 rounded-lg"
              aria-label="Abrir navegación"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-stone-400 hidden sm:inline whitespace-nowrap">
                {isSuperAdmin ? 'Administración' : 'Portal Asesor'}
              </span>
              <span className="text-stone-300 hidden sm:inline">/</span>
              <span className="font-semibold text-stone-900 truncate">
                {title}
              </span>
            </div>
          </div>

          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              style={{ backgroundColor: config.colorPrimario }}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-white rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              {actionLabel}
            </button>
          )}
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
