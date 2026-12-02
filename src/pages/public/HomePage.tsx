import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { PropertyCard } from '../../components/PropertyCard';
import { PublicFooter } from '../../components/PublicFooter';
import { PublicHeader } from '../../components/PublicHeader';
import {
  CIUDADES_DESTACADAS,
  DEPARTAMENTOS_COLOMBIA,
  TIPOS_INMUEBLE,
} from '../../data/colombia';
import { usePublicCatalog } from '../../hooks/usePublicCatalog';
import { useEmpresaConfig } from '../../modules/config/ConfigContext';
import type { OperacionTipo, TipoInmueble } from '../../types/domain';
import { usePageSeo } from '../../utils/seo';

export function HomePage() {
  const navigate = useNavigate();
  const { config } = useEmpresaConfig();
  const { catalog, isDemoShowcase, isLoading } = usePublicCatalog();

  usePageSeo({
    title: `${config.nombreComercial} — Inmobiliaria Nacional en Colombia`,
    description:
      'Compra, arrienda y vende inmuebles en Colombia. Explora propiedades verificadas en Bogotá, Medellín, Cali, Cartagena y Eje Cafetero.',
    canonicalPath: '/',
  });

  const [operacion, setOperacion] = useState<'venta' | 'arriendo' | 'vender'>('venta');
  const [tipoInmueble, setTipoInmueble] = useState<'todos' | TipoInmueble>('todos');
  const [departamento, setDepartamento] = useState<string>('');
  const [municipio, setMunicipio] = useState<string>('');
  const [presupuestoMax, setPresupuestoMax] = useState<string>('');
  const [heroImgFailed, setHeroImgFailed] = useState<boolean>(false);

  const selectedDep = DEPARTAMENTOS_COLOMBIA.find((d) => d.nombre === departamento);
  const municipiosDisponibles = selectedDep?.municipios ?? [];

  const featuredProperties = catalog.filter((p) => p.destacada).slice(0, 3);
  const recentProperties = catalog.slice(0, 6);

  const handleHeroSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (operacion === 'vender') {
      navigate('/vender');
      return;
    }
    const params = new URLSearchParams();
    params.set('operacion', operacion as OperacionTipo);
    if (tipoInmueble !== 'todos') params.set('tipo', tipoInmueble);
    if (departamento) params.set('departamento', departamento);
    if (municipio) params.set('municipio', municipio);
    if (presupuestoMax) params.set('precioMax', presupuestoMax);
    navigate(`/propiedades?${params.toString()}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-50">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero Section + Prominent Search */}
        <section className="relative bg-stone-900 text-white overflow-hidden">
          <div className="absolute inset-0">
            {!heroImgFailed && (
              <img
                src="/src/assets/images/hero_colombia_architecture_1796227128884.jpg"
                alt="Arquitectura residencial contemporánea en Colombia"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover opacity-55"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/55 to-stone-950/40" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
            <div className="max-w-3xl">
              <p className="text-xs sm:text-sm font-medium text-emerald-300 mb-3">
                Cobertura inmobiliaria nacional · Colombia
              </p>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1] [text-wrap:balance]">
                Inmuebles que construyen patrimonio y tranquilidad en Colombia.
              </h1>
              <p className="text-base sm:text-lg text-stone-200 mt-4 leading-relaxed max-w-2xl">
                {config.eslogan}
              </p>
            </div>

            {/* Search Panel */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-10 bg-white text-stone-900 rounded-xl p-4 sm:p-5 shadow-xl border border-stone-200/80"
            >
              <div className="flex flex-wrap items-center gap-2 mb-4 border-b border-stone-100 pb-3">
                {(
                  [
                    { id: 'venta', label: 'Comprar' },
                    { id: 'arriendo', label: 'Arrendar' },
                    { id: 'vender', label: 'Vender mi propiedad' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setOperacion(tab.id)}
                    className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                      operacion === tab.id
                        ? 'bg-emerald-950 text-white'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {operacion === 'vender' ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2">
                  <p className="text-sm text-stone-600">
                    Consigna tu inmueble con avalúo comercial técnico, fotografía profesional y difusión nacional.
                  </p>
                  <button
                    type="submit"
                    style={{ backgroundColor: config.colorPrimario }}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-lg hover:opacity-90 whitespace-nowrap shrink-0"
                  >
                    <span>Solicitar avalúo y consignación</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                  <div>
                    <label
                      htmlFor="hero-tipo"
                      className="block text-xs font-medium text-stone-500 mb-1"
                    >
                      Tipo de inmueble
                    </label>
                    <select
                      id="hero-tipo"
                      value={tipoInmueble}
                      onChange={(e) =>
                        setTipoInmueble(e.target.value as 'todos' | TipoInmueble)
                      }
                      className="w-full px-3 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-emerald-800"
                    >
                      <option value="todos">Todos los tipos</option>
                      {TIPOS_INMUEBLE.map((tipo) => (
                        <option key={tipo} value={tipo}>
                          {tipo}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="hero-dep"
                      className="block text-xs font-medium text-stone-500 mb-1"
                    >
                      Departamento
                    </label>
                    <select
                      id="hero-dep"
                      value={departamento}
                      onChange={(e) => {
                        setDepartamento(e.target.value);
                        setMunicipio('');
                      }}
                      className="w-full px-3 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-emerald-800"
                    >
                      <option value="">Todo Colombia</option>
                      {DEPARTAMENTOS_COLOMBIA.map((dep) => (
                        <option key={dep.nombre} value={dep.nombre}>
                          {dep.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="hero-mun"
                      className="block text-xs font-medium text-stone-500 mb-1"
                    >
                      Municipio / Ciudad
                    </label>
                    <select
                      id="hero-mun"
                      value={municipio}
                      onChange={(e) => setMunicipio(e.target.value)}
                      disabled={!departamento}
                      className="w-full px-3 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-emerald-800 disabled:opacity-60"
                    >
                      <option value="">Todos</option>
                      {municipiosDisponibles.map((mun) => (
                        <option key={mun.nombre} value={mun.nombre}>
                          {mun.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="hero-precio"
                      className="block text-xs font-medium text-stone-500 mb-1"
                    >
                      Presupuesto máximo (COP)
                    </label>
                    <input
                      id="hero-precio"
                      type="number"
                      min={0}
                      value={presupuestoMax}
                      onChange={(e) => setPresupuestoMax(e.target.value)}
                      placeholder={
                        operacion === 'venta' ? 'Ej. 2000000000' : 'Ej. 10000000'
                      }
                      className="w-full px-3 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-emerald-800 font-mono"
                    />
                  </div>

                  <button
                    type="submit"
                    style={{ backgroundColor: config.colorPrimario }}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap"
                  >
                    <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Buscar inmuebles</span>
                  </button>
                </div>
              )}
            </form>
          </div>
        </section>

        {isDemoShowcase && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs text-amber-900">
            <strong>Modo de demostración visual:</strong> el inventario de Firestore aún no tiene inmuebles publicados; se muestran propiedades de ejemplo colombianas. Ingresa como administrador para cargar o publicar propiedades reales en la nube.
          </div>
        )}

        {/* Featured Properties */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
                Propiedades destacadas
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                Selección verificada por nuestros asesores en los principales mercados del país.
              </p>
            </div>
            <Link
              to="/propiedades"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-900 hover:text-emerald-700 whitespace-nowrap"
            >
              <span>Explorar catálogo completo</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-white border border-stone-200 rounded-xl h-96 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredProperties.map((prop) => (
                <PropertyCard key={prop.id} propiedad={prop} />
              ))}
            </div>
          )}
        </section>

        {/* Property Categories */}
        <section className="bg-white border-y border-stone-200 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold tracking-tight text-stone-900 mb-6">
              Categorías de inmuebles
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                'Apartamento',
                'Casa Campestre',
                'Penthouse',
                'Oficina',
                'Finca',
                'Lote',
              ].map((cat) => (
                <Link
                  key={cat}
                  to={`/propiedades?tipo=${encodeURIComponent(cat)}`}
                  className="p-4 bg-stone-50 border border-stone-200 rounded-xl hover:border-emerald-800 hover:bg-emerald-50/40 transition-colors flex flex-col justify-between gap-3"
                >
                  <Building2
                    className="w-5 h-5 text-emerald-900"
                    aria-hidden="true"
                  />
                  <span className="text-sm font-semibold text-stone-900">
                    {cat}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Recent Properties */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-stone-900">
                Propiedades recientes
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                Últimas captaciones disponibles en venta y arriendo.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentProperties.map((prop) => (
              <PropertyCard key={prop.id} propiedad={prop} />
            ))}
          </div>
        </section>

        {/* Colombian Cities & Destinations */}
        <section className="bg-stone-100/80 border-y border-stone-200 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
                Ciudades y destinos inmobiliarios
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                Presencia comercial en corredores urbanos, costeros y campestres de Colombia.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {CIUDADES_DESTACADAS.map((item) => (
                <Link
                  key={item.ciudad}
                  to={`/propiedades?departamento=${encodeURIComponent(item.departamento)}&municipio=${encodeURIComponent(item.ciudad)}`}
                  className="bg-white border border-stone-200 rounded-xl p-5 hover:border-emerald-800 transition-colors flex items-start justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-emerald-900 font-semibold text-base">
                      <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.ciudad}</span>
                    </div>
                    <p className="text-xs text-stone-500 mt-1">
                      {item.departamento}
                    </p>
                    <p className="text-xs text-stone-600 mt-2">
                      {item.subtitulo}
                    </p>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-stone-400 shrink-0 mt-1"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* About & Advantages */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold text-emerald-900 mb-2">
              Sobre {config.nombreComercial}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
              Respaldo jurídico y valoración técnica en cada negocio.
            </h2>
            <p className="text-sm sm:text-base text-stone-600 leading-relaxed mt-4">
              {config.textoPresentacion}
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[
              {
                num: '01.',
                title: 'Estudio previo de tradición y títulos',
                body: 'Verificamos certificados de tradición y libertad, reglamentos de propiedad horizontal y paz y salvos antes de cada cierre.',
              },
              {
                num: '02.',
                title: 'Precios en COP basados en comparables',
                body: 'Análisis comparativo real por barrio, estrato y área construida para garantizar valor justo al comprador y al propietario.',
              },
              {
                num: '03.',
                title: 'Asesores especializados por región',
                body: 'Acompañamiento presencial en visitas, negociación y firma de promesa o contrato de arrendamiento.',
              },
              {
                num: '04.',
                title: 'Protección de datos y privacidad',
                body: 'Cumplimiento integral de la Ley 1581 de 2012 y resguardo de ubicaciones privadas para inmuebles exclusivos.',
              },
            ].map((adv) => (
              <div
                key={adv.num}
                className="bg-white border border-stone-200 rounded-xl p-5"
              >
                <p className="text-xs font-mono font-semibold text-emerald-900">
                  {adv.num}
                </p>
                <h3 className="text-base font-semibold text-stone-900 mt-1.5">
                  {adv.title}
                </h3>
                <p className="text-sm text-stone-600 mt-2 leading-relaxed">
                  {adv.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Sell / Consign CTA */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="bg-emerald-950 text-white rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                ¿Quieres vender o arrendar tu inmueble en Colombia?
              </h2>
              <p className="text-sm sm:text-base text-emerald-100/90 mt-3 leading-relaxed">
                Registra los datos de tu propiedad y un asesor regional coordinará el
                avalúo comercial, la sesión fotográfica y la publicación en nuestra red
                nacional.
              </p>
            </div>
            <Link
              to="/vender"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-stone-900 bg-white rounded-lg hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Consignar propiedad</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Configurable Testimonials */}
        {config.testimonios.length > 0 && (
          <section className="bg-white border-t border-stone-200 py-14">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <h2 className="text-2xl font-bold tracking-tight text-stone-900 mb-8">
                Experiencias de clientes
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {config.testimonios.map((t, index) => (
                  <blockquote
                    key={`${t.nombre}-${index}`}
                    className="bg-stone-50 border border-stone-200 rounded-xl p-6 flex flex-col justify-between gap-4"
                  >
                    <p className="text-sm text-stone-700 leading-relaxed">
                      «{t.texto}»
                    </p>
                    <footer className="pt-3 border-t border-stone-200 text-xs">
                      <span className="font-semibold text-stone-900">
                        {t.nombre}
                      </span>
                      <span className="text-stone-400 mx-1.5">·</span>
                      <span className="text-stone-500">{t.ciudad}</span>
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Direct Contact Strip */}
        <section className="bg-stone-50 border-t border-stone-200 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="w-5 h-5 text-emerald-900 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-stone-900">
                  Atención comercial nacional
                </p>
                <p className="text-xs text-stone-600 mt-0.5">
                  {config.direccionOficina} · {config.correoContacto}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={`tel:${config.telefono.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-100 whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{config.telefono}</span>
              </a>
              <a
                href={`https://wa.me/${config.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ backgroundColor: config.colorPrimario }}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white rounded-lg hover:opacity-90 whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Escribir por WhatsApp</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
