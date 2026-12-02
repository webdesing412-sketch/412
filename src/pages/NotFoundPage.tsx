import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useEmpresaConfig } from '../modules/config/ConfigContext';

export function NotFoundPage() {
  const { config } = useEmpresaConfig();

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-stone-200 rounded-xl p-8 text-center">
        <p className="text-sm font-mono font-semibold text-emerald-900 mb-2">
          404
        </p>
        <h1 className="text-2xl font-bold text-stone-900 mb-2">
          Página no encontrada
        </h1>
        <p className="text-sm text-stone-600 mb-6">
          La ruta solicitada no existe dentro de {config.nombreComercial}.
        </p>
        <Link
          to="/"
          style={{ backgroundColor: config.colorPrimario }}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg hover:opacity-90 transition-opacity"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Volver al inicio</span>
        </Link>
      </div>
    </div>
  );
}
