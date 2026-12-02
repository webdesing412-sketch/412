import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Building2,
  Calendar,
  Car,
  CheckCircle2,
  Lock,
  MapPin,
  Maximize2,
  MessageCircle,
  Ruler,
  Send,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { PropertyCard } from '../../components/PropertyCard';
import { PropertyMap } from '../../components/PropertyMap';
import { PublicFooter } from '../../components/PublicFooter';
import { PublicHeader } from '../../components/PublicHeader';
import { usePublicCatalog } from '../../hooks/usePublicCatalog';
import { useEmpresaConfig } from '../../modules/config/ConfigContext';
import { isFirebaseConfigured } from '../../services/firebase';
import { submitConsultaPublica } from '../../services/realestateService';
import {
  buildWhatsAppUrl,
  formatArea,
  formatCOP,
  getOperacionLabel,
} from '../../utils/formatters';
import { buildPropertyJsonLd, usePageSeo } from '../../utils/seo';
import { isValidEmail, isValidPhone } from '../../utils/validation';

export function PropertyDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { config } = useEmpresaConfig();
  const { catalog, isLoading } = usePublicCatalog();

  const propiedad = useMemo(
    () => catalog.find((p) => p.slug === slug || p.id === slug) ?? null,
    [catalog, slug],
  );

  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);
  const [formTab, setFormTab] = useState<'informacion' | 'visita'>('informacion');
  const [nombreCompleto, setNombreCompleto] = useState<string>('');
  const [telefono, setTelefono] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [fechaPreferida, setFechaPreferida] = useState<string>('');
  const [horaPreferida, setHoraPreferida] = useState<string>('10:00');
  const [mensaje, setMensaje] = useState<string>('');
  const [aceptoDatos, setAceptoDatos] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);

  const seoJsonLd = useMemo(
    () => (propiedad ? buildPropertyJsonLd(propiedad, config.nombreComercial) : null),
    [propiedad, config.nombreComercial],
  );

  usePageSeo({
    title: propiedad
      ? `${propiedad.titulo} (${propiedad.codigo}) — ${config.nombreComercial}`
      : `Inmueble — ${config.nombreComercial}`,
    description: propiedad
      ? `${getOperacionLabel(propiedad.operacion)} en ${propiedad.barrio}, ${propiedad.municipio}. ${formatCOP(propiedad.precio)}, ${formatArea(propiedad.areaConstruida)}.`
      : 'Ficha técnica de inmueble en Colombia.',
    canonicalPath: `/inmueble/${slug ?? ''}`,
    jsonLd: seoJsonLd,
  });

  const similarProperties = useMemo(() => {
    if (!propiedad) return [];
    return catalog
      .filter(
        (item) =>
          item.id !== propiedad.id &&
          (item.municipio === propiedad.municipio ||
            item.tipoInmueble === propiedad.tipoInmueble),
      )
      .slice(0, 3);
  }, [catalog, propiedad]);

  const handleSubmitInquiry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!propiedad) return;
    if (nombreCompleto.trim().length < 2) {
      setFormError('Ingresa tu nombre completo.');
      return;
    }
    if (!isValidPhone(telefono)) {
      setFormError('Ingresa un número de teléfono o WhatsApp válido.');
      return;
    }
    if (!isValidEmail(email)) {
      setFormError('El correo electrónico no tiene un formato válido.');
      return;
    }
    if (formTab === 'visita' && !fechaPreferida) {
      setFormError('Selecciona una fecha preferida para la visita.');
      return;
    }
    if (!aceptoDatos) {
      setFormError(
        'Debes autorizar el tratamiento de datos personales (Ley 1581 de 2012).',
      );
      return;
    }

    setFormError(null);
    setIsSending(true);
    try {
      if (isFirebaseConfigured()) {
        await submitConsultaPublica({
          tipoSolicitud: formTab,
          nombreCompleto,
          telefono,
          email,
          ciudad: propiedad.municipio,
          propiedadId: propiedad.id,
          propiedadCodigo: propiedad.codigo,
          asesorId:
            propiedad.asesorId && propiedad.asesorId !== 'demo-asesor'
              ? propiedad.asesorId
              : 'admin_pendiente',
          fechaPreferida: formTab === 'visita' ? fechaPreferida : '',
          horaPreferida: formTab === 'visita' ? horaPreferida : '',
          mensaje:
            mensaje.trim() ||
            `Solicitud de ${formTab} para ${propiedad.codigo} (${propiedad.titulo}).`,
          aceptoPoliticaDatos: true,
        });
      }
      setFormSuccess(true);
      setNombreCompleto('');
      setTelefono('');
      setEmail('');
      setMensaje('');
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'No se pudo enviar tu solicitud. Intenta por WhatsApp.',
      );
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-stone-50">
        <PublicHeader />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="h-96 bg-white border border-stone-200 rounded-xl animate-pulse" />
        </main>
        <PublicFooter />
      </div>
    );
  }

  if (!propiedad) {
    return (
      <div className="min-h-screen flex flex-col bg-stone-50">
        <PublicHeader />
        <main className="flex-1 max-w-3xl mx-auto px-4 py-20 text-center">
          <h1 className="text-2xl font-bold text-stone-900">
            Inmueble no disponible o no encontrado
          </h1>
          <p className="text-sm text-stone-600 mt-2 mb-6">
            Es posible que esta propiedad ya haya sido vendida, arrendada o retirada del catálogo público.
          </p>
          <Link
            to="/propiedades"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-900 rounded-lg"
          >
            Ver catálogo disponible
          </Link>
        </main>
        <PublicFooter />
      </div>
    );
  }

  const orderedPhotos = [...propiedad.imagenes].sort(
    (a, b) => a.orden - b.orden,
  );
  const currentPhoto = orderedPhotos[activePhotoIndex] ?? orderedPhotos[0];
  const propertyUrl = `${window.location.origin}/inmueble/${propiedad.slug}`;
  const whatsappHref = buildWhatsAppUrl(
    propiedad.asesorWhatsapp || config.whatsapp,
    propiedad.codigo,
    propertyUrl,
    config.mensajeWhatsappDefault,
  );

  return (
    <div className="min-h-screen flex flex-col bg-stone-50">
      <PublicHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-5">
          <Link
            to="/propiedades"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Volver al catálogo</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Gallery, Details, Map */}
          <div className="lg:col-span-8 space-y-8">
            {/* Gallery */}
            <section>
              <div className="aspect-[16/10] bg-stone-200 rounded-xl overflow-hidden border border-stone-200">
                {currentPhoto?.url ? (
                  <img
                    src={currentPhoto.url}
                    alt={`${propiedad.titulo} — foto ${activePhotoIndex + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-stone-500">
                    <Building2 className="w-10 h-10" aria-hidden="true" />
                  </div>
                )}
              </div>

              {orderedPhotos.length > 1 && (
                <div className="flex items-center gap-3 mt-3 overflow-x-auto pb-1">
                  {orderedPhotos.map((img, idx) => (
                    <button
                      key={`${img.url}-${idx}`}
                      type="button"
                      onClick={() => setActivePhotoIndex(idx)}
                      className={`w-24 h-16 rounded-lg overflow-hidden border-2 shrink-0 transition-opacity ${
                        idx === activePhotoIndex
                          ? 'border-emerald-900 opacity-100'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img.url}
                        alt={`Miniatura ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Primary Info & Specs */}
            <section className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 mb-2">
                <span className="font-mono font-semibold text-stone-800">
                  {propiedad.codigo}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-emerald-900">
                  {getOperacionLabel(propiedad.operacion)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{propiedad.tipoInmueble}</span>
                {propiedad.esDemo && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-800 font-medium">
                      Propiedad de demostración
                    </span>
                  </>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
                {propiedad.titulo}
              </h1>

              <p className="flex items-center gap-1.5 text-sm text-stone-600 mt-2">
                <MapPin className="w-4 h-4 text-stone-400 shrink-0" aria-hidden="true" />
                <span>
                  {propiedad.barrio}, {propiedad.municipio} ·{' '}
                  {propiedad.departamento}
                  {!propiedad.ubicacionPrivada && propiedad.direccion
                    ? ` · ${propiedad.direccion}`
                    : ''}
                </span>
              </p>

              <p className="text-3xl font-bold text-emerald-950 font-mono tabular-nums mt-5">
                {formatCOP(propiedad.precio)}
                {propiedad.operacion === 'arriendo' && (
                  <span className="text-sm font-sans font-normal text-stone-500">
                    {' '}
                    / mes
                  </span>
                )}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 mt-6 pt-6 border-t border-stone-100 text-sm">
                <div>
                  <span className="text-xs text-stone-500 block">Habitaciones</span>
                  <span className="font-semibold text-stone-900 inline-flex items-center gap-1.5 mt-1 tabular-nums">
                    <BedDouble className="w-4 h-4 text-stone-400" aria-hidden="true" />
                    {propiedad.habitaciones}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-stone-500 block">Baños</span>
                  <span className="font-semibold text-stone-900 inline-flex items-center gap-1.5 mt-1 tabular-nums">
                    <Bath className="w-4 h-4 text-stone-400" aria-hidden="true" />
                    {propiedad.banos}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-stone-500 block">Parqueaderos</span>
                  <span className="font-semibold text-stone-900 inline-flex items-center gap-1.5 mt-1 tabular-nums">
                    <Car className="w-4 h-4 text-stone-400" aria-hidden="true" />
                    {propiedad.parqueaderos}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-stone-500 block">Área const.</span>
                  <span className="font-semibold text-stone-900 inline-flex items-center gap-1.5 mt-1 tabular-nums">
                    <Maximize2 className="w-4 h-4 text-stone-400" aria-hidden="true" />
                    {formatArea(propiedad.areaConstruida)}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-stone-500 block">Área terreno</span>
                  <span className="font-semibold text-stone-900 inline-flex items-center gap-1.5 mt-1 tabular-nums">
                    <Ruler className="w-4 h-4 text-stone-400" aria-hidden="true" />
                    {formatArea(propiedad.areaTerreno || propiedad.areaConstruida)}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-stone-500 block">Estrato</span>
                  <span className="font-semibold text-stone-900 mt-1 block tabular-nums">
                    {propiedad.estrato > 0 ? `Estrato ${propiedad.estrato}` : 'Rural / N/A'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5 pt-4 border-t border-stone-100 text-xs text-stone-600">
                <div>
                  Antigüedad:{' '}
                  <strong className="text-stone-900">
                    {propiedad.antiguedad || 'Por confirmar'}
                  </strong>
                </div>
                <div className="tabular-nums">
                  Administración:{' '}
                  <strong className="text-stone-900">
                    {propiedad.administracion > 0
                      ? `${formatCOP(propiedad.administracion)} / mes`
                      : 'No aplica'}
                  </strong>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-stone-100">
                <h2 className="text-lg font-semibold text-stone-900 mb-3">
                  Descripción comercial
                </h2>
                <p className="text-sm sm:text-base text-stone-700 leading-relaxed whitespace-pre-line">
                  {propiedad.descripcion}
                </p>
              </div>

              {propiedad.caracteristicas.length > 0 && (
                <div className="mt-6 pt-6 border-t border-stone-100">
                  <h2 className="text-lg font-semibold text-stone-900 mb-3">
                    Características adicionales
                  </h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-stone-700">
                    {propiedad.caracteristicas.map((feat) => (
                      <li key={feat} className="flex items-center gap-2">
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-800 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {propiedad.videoUrl && (
                <div className="mt-6 pt-6 border-t border-stone-100">
                  <h2 className="text-lg font-semibold text-stone-900 mb-3">
                    Recorrido en video
                  </h2>
                  <video
                    src={propiedad.videoUrl}
                    controls
                    className="w-full rounded-xl border border-stone-200 max-h-96 bg-stone-900"
                  />
                </div>
              )}
            </section>

            {/* Interactive Map */}
            <section className="bg-white border border-stone-200 rounded-xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-stone-900">
                    Ubicación geográfica
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {propiedad.barrio}, {propiedad.municipio} · {propiedad.departamento}
                  </p>
                </div>
                {propiedad.ubicacionPrivada && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600">
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Zona aproximada (dirección exacta reservada)</span>
                  </span>
                )}
              </div>

              <PropertyMap
                mode="single"
                center={{ lat: propiedad.latitud, lng: propiedad.longitud }}
                ubicacionPrivada={propiedad.ubicacionPrivada}
                heightClassName="h-80"
              />
            </section>
          </div>

          {/* Right Column: Advisor Card, WhatsApp & Lead/Visit Form */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <div className="bg-white border border-stone-200 rounded-xl p-6">
              <p className="text-xs font-medium text-stone-500">
                Asesor inmobiliario responsable
              </p>
              <p className="text-lg font-bold text-stone-900 mt-1">
                {propiedad.asesorNombre}
              </p>
              <p className="text-xs text-stone-500 mt-0.5">
                Código de referencia: {propiedad.codigo}
              </p>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-emerald-800 rounded-lg hover:bg-emerald-900 transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Consultar por WhatsApp</span>
              </a>

              <div className="grid grid-cols-2 gap-1 p-1 bg-stone-100 rounded-lg mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setFormTab('informacion');
                    setFormSuccess(false);
                  }}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                    formTab === 'informacion'
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Solicitar información
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormTab('visita');
                    setFormSuccess(false);
                  }}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                    formTab === 'visita'
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Programar visita
                </button>
              </div>

              {formSuccess ? (
                <div className="mt-5 p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-900">
                  <p className="font-semibold">Solicitud registrada correctamente</p>
                  <p className="text-xs mt-1 text-emerald-800">
                    El asesor responsable recibió tus datos y se comunicará contigo a la brevedad.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmitInquiry} className="mt-4 space-y-3">
                  {formError && (
                    <div className="p-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                      {formError}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="lead-name"
                      className="block text-xs font-medium text-stone-600 mb-1"
                    >
                      Nombre completo
                    </label>
                    <input
                      id="lead-name"
                      type="text"
                      required
                      value={nombreCompleto}
                      onChange={(e) => setNombreCompleto(e.target.value)}
                      placeholder="Tu nombre completo"
                      className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="lead-phone"
                      className="block text-xs font-medium text-stone-600 mb-1"
                    >
                      Teléfono / WhatsApp
                    </label>
                    <input
                      id="lead-phone"
                      type="tel"
                      required
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                      placeholder="300 000 0000"
                      className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg font-mono"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="lead-email"
                      className="block text-xs font-medium text-stone-600 mb-1"
                    >
                      Correo electrónico
                    </label>
                    <input
                      id="lead-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="correo@ejemplo.com"
                      className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                    />
                  </div>

                  {formTab === 'visita' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="lead-fecha"
                          className="block text-xs font-medium text-stone-600 mb-1"
                        >
                          Fecha deseada
                        </label>
                        <input
                          id="lead-fecha"
                          type="date"
                          required
                          value={fechaPreferida}
                          onChange={(e) => setFechaPreferida(e.target.value)}
                          className="w-full px-2.5 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg font-mono"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="lead-hora"
                          className="block text-xs font-medium text-stone-600 mb-1"
                        >
                          Hora
                        </label>
                        <input
                          id="lead-hora"
                          type="time"
                          value={horaPreferida}
                          onChange={(e) => setHoraPreferida(e.target.value)}
                          className="w-full px-2.5 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg font-mono"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="lead-msg"
                      className="block text-xs font-medium text-stone-600 mb-1"
                    >
                      Mensaje
                    </label>
                    <textarea
                      id="lead-msg"
                      rows={3}
                      value={mensaje}
                      onChange={(e) => setMensaje(e.target.value)}
                      placeholder={`Me interesa el inmueble ${propiedad.codigo}...`}
                      className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg resize-none"
                    />
                  </div>

                  <label className="flex items-start gap-2 text-xs text-stone-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={aceptoDatos}
                      onChange={(e) => setAceptoDatos(e.target.checked)}
                      className="mt-0.5 rounded border-stone-300"
                    />
                    <span>
                      Autorizo el tratamiento de mis datos conforme a la{' '}
                      <Link
                        to="/legal/privacidad"
                        className="underline text-emerald-900"
                      >
                        Ley 1581 de 2012
                      </Link>
                      .
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={isSending}
                    style={{ backgroundColor: config.colorPrimario }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-lg hover:opacity-90 disabled:opacity-60"
                  >
                    {formTab === 'visita' ? (
                      <Calendar className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Send className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>
                      {isSending
                        ? 'Enviando...'
                        : formTab === 'visita'
                          ? 'Solicitar visita'
                          : 'Enviar solicitud'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </aside>
        </div>

        {/* Similar Properties */}
        {similarProperties.length > 0 && (
          <section className="mt-16 pt-12 border-t border-stone-200">
            <h2 className="text-2xl font-bold tracking-tight text-stone-900 mb-6">
              Propiedades similares
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {similarProperties.map((item) => (
                <PropertyCard key={item.id} propiedad={item} />
              ))}
            </div>
          </section>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
