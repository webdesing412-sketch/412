import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider, useAuth } from './modules/auth/AuthContext';
import { ConfigProvider } from './modules/config/ConfigContext';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AuditLogPage } from './pages/admin/AuditLogPage';
import { CommissionsPage } from './pages/admin/CommissionsPage';
import { CrmPage } from './pages/admin/CrmPage';
import { NegotiationsPage } from './pages/admin/NegotiationsPage';
import { OwnersAdminPage } from './pages/admin/OwnersAdminPage';
import { PropertiesAdminPage } from './pages/admin/PropertiesAdminPage';
import { ReportsPage } from './pages/admin/ReportsPage';
import { SettingsAdminPage } from './pages/admin/SettingsAdminPage';
import { UsersAdminPage } from './pages/admin/UsersAdminPage';
import { VisitsPage } from './pages/admin/VisitsPage';
import { AboutPage } from './pages/public/AboutPage';
import { CatalogPage } from './pages/public/CatalogPage';
import { HomePage } from './pages/public/HomePage';
import { LegalPage } from './pages/public/LegalPage';
import { PropertyDetailPage } from './pages/public/PropertyDetailPage';
import { SellPropertyPage } from './pages/public/SellPropertyPage';
import type { UserRole } from './types/domain';

interface StaffRouteProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

function StaffRoute({ allowedRoles, children }: StaffRouteProps) {
  const { account, isAuthReady } = useAuth();

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-stone-300 border-t-emerald-900 rounded-full animate-spin" />
          <p className="text-sm text-stone-600">
            Verificando permisos y sesión...
          </p>
        </div>
      </div>
    );
  }

  if (!account) {
    return <Navigate to="/acceso" replace />;
  }

  if (!account.activo || !allowedRoles.includes(account.rol)) {
    return <Navigate to="/acceso" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ConfigProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Portal Público */}
              <Route path="/" element={<HomePage />} />
              <Route path="/propiedades" element={<CatalogPage />} />
              <Route path="/inmueble/:slug" element={<PropertyDetailPage />} />
              <Route path="/vender" element={<SellPropertyPage />} />
              <Route path="/nosotros" element={<AboutPage />} />
              <Route
                path="/legal/privacidad"
                element={<LegalPage mode="privacidad" />}
              />
              <Route
                path="/legal/terminos"
                element={<LegalPage mode="terminos" />}
              />

              {/* Acceso */}
              <Route path="/acceso" element={<LoginPage />} />

              {/* Rutas Superadministrador */}
              <Route
                path="/admin"
                element={
                  <StaffRoute allowedRoles={['superadmin']}>
                    <AdminDashboardPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/admin/propiedades"
                element={
                  <StaffRoute allowedRoles={['superadmin']}>
                    <PropertiesAdminPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/admin/asesores"
                element={
                  <StaffRoute allowedRoles={['superadmin']}>
                    <UsersAdminPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/admin/propietarios"
                element={
                  <StaffRoute allowedRoles={['superadmin']}>
                    <OwnersAdminPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/admin/crm"
                element={
                  <StaffRoute allowedRoles={['superadmin']}>
                    <CrmPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/admin/visitas"
                element={
                  <StaffRoute allowedRoles={['superadmin']}>
                    <VisitsPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/admin/negociaciones"
                element={
                  <StaffRoute allowedRoles={['superadmin']}>
                    <NegotiationsPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/admin/comisiones"
                element={
                  <StaffRoute allowedRoles={['superadmin']}>
                    <CommissionsPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/admin/reportes"
                element={
                  <StaffRoute allowedRoles={['superadmin']}>
                    <ReportsPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/admin/configuracion"
                element={
                  <StaffRoute allowedRoles={['superadmin']}>
                    <SettingsAdminPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/admin/auditoria"
                element={
                  <StaffRoute allowedRoles={['superadmin']}>
                    <AuditLogPage />
                  </StaffRoute>
                }
              />

              {/* Rutas Asesor Inmobiliario */}
              <Route
                path="/asesor"
                element={
                  <StaffRoute allowedRoles={['asesor', 'superadmin']}>
                    <AdminDashboardPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/asesor/propiedades"
                element={
                  <StaffRoute allowedRoles={['asesor', 'superadmin']}>
                    <PropertiesAdminPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/asesor/propietarios"
                element={
                  <StaffRoute allowedRoles={['asesor', 'superadmin']}>
                    <OwnersAdminPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/asesor/crm"
                element={
                  <StaffRoute allowedRoles={['asesor', 'superadmin']}>
                    <CrmPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/asesor/visitas"
                element={
                  <StaffRoute allowedRoles={['asesor', 'superadmin']}>
                    <VisitsPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/asesor/negociaciones"
                element={
                  <StaffRoute allowedRoles={['asesor', 'superadmin']}>
                    <NegotiationsPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/asesor/comisiones"
                element={
                  <StaffRoute allowedRoles={['asesor', 'superadmin']}>
                    <CommissionsPage />
                  </StaffRoute>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ConfigProvider>
    </ErrorBoundary>
  );
}
