import { useEffect, useState } from 'react';
import { Mail, MapPin, Phone, Users } from 'lucide-react';
import { PublicFooter } from '../../components/PublicFooter';
import { PublicHeader } from '../../components/PublicHeader';
import { useEmpresaConfig } from '../../modules/config/ConfigContext';
import { subscribeToAsesoresPublicos } from '../../services/realestateService';
import type { AsesorPublico } from '../../types/domain';
import { usePageSeo } from '../../utils/seo';

export function AboutPage() {
  const { config } = useEmpresaConfig();
  const [asesores, setAsesores] = useState<AsesorPublico[]>([]);

  usePageSeo({
    title: `Nosotros — ${config.nombreComercial}`,
    description: config.eslogan,
    canonicalPath: '/nosotros',
  });

  useEffect(() => {
    const unsub = subscribeToAsesoresPublicos(setAsesores);
    return () => unsub();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-stone-50">
      <PublicHeader />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <section className="bg-white border border-stone-200 rounded-xl p-8">
          <h1 className="text-3xl font-bold tracking-tight text-stone-900">
            {config.nombreComercial}
          </h1>
          <p className="text-base text-stone-600 mt-4 leading-relaxed max-w-3xl">
            {config.textoPresentacion}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 pt-6 border-t border-stone-100 text-sm text-stone-700">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-emerald-900 shrink-0 mt-1" aria-hidden="true" />
              <span>{config.direccionOficina}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-emerald-900 shrink-0" aria-hidden="true" />
              <span>{config.telefono}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-emerald-900 shrink-0" aria-hidden="true" />
              <span>{config.correoContacto}</span>
            </div>
          </div>
        </section>

        <section>
          <div className="flex items-center gap-2 mb-6">
            <Users className="w-5 h-5 text-emerald-900" aria-hidden="true" />
            <h2 className="text-2xl font-bold tracking-tight text-stone-900">
              Equipo de asesores autorizados
            </h2>
          </div>

          {asesores.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-8 text-sm text-stone-600">
              Nuestro equipo nacional atiende en Bogotá, Medellín, Cali, Cartagena y Eje Cafetero. Contáctanos directamente por WhatsApp al {config.telefono}.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {asesores.map((a) => (
                <div
                  key={a.uid}
                  className="bg-white border border-stone-200 rounded-xl p-5 flex items-center gap-4"
                >
                  <div className="w-12 h-12 rounded-lg bg-emerald-950 text-white font-semibold flex items-center justify-center shrink-0">
                    {a.nombre.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-900 truncate">
                      {a.nombre}
                    </p>
                    <p className="text-xs text-stone-500">
                      {a.cargo} · {a.ciudad}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
