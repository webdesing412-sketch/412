import { Link } from 'react-router-dom';
import { useEmpresaConfig } from '../modules/config/ConfigContext';

export function PublicFooter() {
  const { config } = useEmpresaConfig();

  return (
    <footer className="bg-stone-900 text-stone-300 border-t border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <p className="text-lg font-bold text-white tracking-tight">
            {config.nombreComercial}
          </p>
          <p className="text-sm text-stone-400 mt-3 leading-relaxed">
            {config.eslogan}
          </p>
          <p className="text-xs text-stone-400 mt-4">
            {config.direccionOficina}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-4">Portal</h3>
          <ul className="space-y-2.5 text-sm">
            <li>
              <Link
                to="/propiedades?operacion=venta"
                className="hover:text-white transition-colors"
              >
                Propiedades en venta
              </Link>
            </li>
            <li>
              <Link
                to="/propiedades?operacion=arriendo"
                className="hover:text-white transition-colors"
              >
                Propiedades en arriendo
              </Link>
            </li>
            <li>
              <Link to="/vender" className="hover:text-white transition-colors">
                Vender o consignar inmueble
              </Link>
            </li>
            <li>
              <Link to="/nosotros" className="hover:text-white transition-colors">
                Nuestra firma inmobiliaria
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-4">Contacto</h3>
          <ul className="space-y-2.5 text-sm text-stone-400">
            <li>Teléfono: {config.telefono}</li>
            <li>Correo: {config.correoContacto}</li>
            <li>
              <a
                href={`https://wa.me/${config.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-400 hover:underline"
              >
                Atención directa por WhatsApp
              </a>
            </li>
          </ul>
          <div className="flex flex-wrap gap-4 mt-4 text-xs text-stone-400">
            {config.redesSociales.instagram && (
              <a
                href={config.redesSociales.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white"
              >
                Instagram
              </a>
            )}
            {config.redesSociales.linkedin && (
              <a
                href={config.redesSociales.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white"
              >
                LinkedIn
              </a>
            )}
            {config.redesSociales.facebook && (
              <a
                href={config.redesSociales.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white"
              >
                Facebook
              </a>
            )}
            {config.redesSociales.youtube && (
              <a
                href={config.redesSociales.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white"
              >
                YouTube
              </a>
            )}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-4">
            Marco legal Colombia
          </h3>
          <ul className="space-y-2.5 text-sm">
            <li>
              <Link
                to="/legal/privacidad"
                className="hover:text-white transition-colors"
              >
                Política de privacidad (Ley 1581 de 2012)
              </Link>
            </li>
            <li>
              <Link
                to="/legal/terminos"
                className="hover:text-white transition-colors"
              >
                Términos y condiciones de uso
              </Link>
            </li>
            <li>
              <Link to="/acceso" className="hover:text-white transition-colors">
                Acceso asesores y administración
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-stone-800 py-5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-400">
          <span>
            &copy; {new Date().getFullYear()} {config.nombreComercial}. Operación
            inmobiliaria nacional en Colombia.
          </span>
          <span>Tratamiento de datos personales conforme a la Ley 1581 de 2012.</span>
        </div>
      </div>
    </footer>
  );
}
