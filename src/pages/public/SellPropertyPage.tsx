import { useState, type FormEvent } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicFooter } from '../../components/PublicFooter';
import { PublicHeader } from '../../components/PublicHeader';
import { DEPARTAMENTOS_COLOMBIA, TIPOS_INMUEBLE } from '../../data/colombia';
import { useEmpresaConfig } from '../../modules/config/ConfigContext';
import { isFirebaseConfigured } from '../../services/firebase';
import { submitConsultaPublica } from '../../services/realestateService';
import { formatCOP } from '../../utils/formatters';
import { usePageSeo } from '../../utils/seo';
import { isValidEmail, isValidPhone } from '../../utils/validation';

export function SellPropertyPage() {
  const { config } = useEmpresaConfig();

  usePageSeo({
    title: `Vender o consignar propiedad — ${config.nombreComercial}`,
    description:
      'Consigna tu casa, apartamento, oficina o finca en Colombia con valoración comercial y respaldo jurídico.',
    canonicalPath: '/vender',
  });

  const [nombreCompleto, setNombreCompleto] = useState<string>('');
  const [telefono, setTelefono] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [departamento, setDepartamento] = useState<string>(
    DEPARTAMENTOS_COLOMBIA[0].nombre,
  );
  const [municipio, setMunicipio] = useState<string>(
    DEPARTAMENTOS_COLOMBIA[0].municipios[0].nombre,
  );
  const [tipoInmueble, setTipoInmueble] = useState<string>(TIPOS_INMUEBLE[0]);
  const [operacion, setOperacion] = useState<'venta' | 'arriendo'>('venta');
  const [precioEstimado, setPrecioEstimado] = useState<string>('');
  const [mensaje, setMensaje] = useState<string>('');
  const [aceptoDatos, setAceptoDatos] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);

  const selectedDep = DEPARTAMENTOS_COLOMBIA.find((d) => d.nombre === departamento);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (nombreCompleto.trim().length < 2) {
      setError('Ingresa tu nombre completo.');
      return;
    }
    if (!isValidPhone(telefono)) {
      setError('Ingresa un teléfono de contacto válido.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }
    if (!aceptoDatos) {
      setError('Debes aceptar la política de tratamiento de datos (Ley 1581).');
      return;
    }

    setError(null);
    setIsSending(true);
    try {
      if (isFirebaseConfigured()) {
        const valorTexto = precioEstimado
          ? formatCOP(Number(precioEstimado))
          : 'Por definir';
        await submitConsultaPublica({
          tipoSolicitud: 'vender_propiedad',
          nombreCompleto,
          telefono,
          email,
          ciudad: `${municipio}, ${departamento}`,
          propiedadId: '',
          propiedadCodigo: '',
          asesorId: 'admin_pendiente',
          fechaPreferida: '',
          horaPreferida: '',
          mensaje: `Consignación (${operacion}) · ${tipoInmueble} · Valor esperado: ${valorTexto}. ${mensaje}`,
          aceptoPoliticaDatos: true,
        });
      }
      setSent(true);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'No se pudo enviar la solicitud.',
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-50">
      <PublicHeader />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <p className="text-xs font-semibold text-emerald-900 mb-2">
            Captación de inmuebles en Colombia
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900">
            Vende o arrienda tu propiedad con acompañamiento profesional
          </h1>
          <p className="text-sm sm:text-base text-stone-600 mt-2">
            Completa el formulario para que un asesor regional programe una visita
            de valoración comercial y registro fotográfico.
          </p>
        </div>

        {sent ? (
          <div className="bg-white border border-emerald-200 rounded-xl p-8 text-center">
            <CheckCircle2
              className="w-10 h-10 text-emerald-800 mx-auto mb-3"
              aria-hidden="true"
            />
            <h2 className="text-xl font-semibold text-stone-900">
              Recibimos los datos de tu inmueble
            </h2>
            <p className="text-sm text-stone-600 mt-2 max-w-md mx-auto">
              Un asesor comercial de {config.nombreComercial} te contactará para
              coordinar el avalúo y la publicación nacional.
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 space-y-5"
          >
            {error && (
              <div className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Nombre del propietario
                </label>
                <input
                  type="text"
                  required
                  value={nombreCompleto}
                  onChange={(e) => setNombreCompleto(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Teléfono / WhatsApp
                </label>
                <input
                  type="tel"
                  required
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Departamento
                </label>
                <select
                  value={departamento}
                  onChange={(e) => {
                    const dep = DEPARTAMENTOS_COLOMBIA.find(
                      (d) => d.nombre === e.target.value,
                    );
                    setDepartamento(e.target.value);
                    setMunicipio(dep?.municipios[0]?.nombre ?? '');
                  }}
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                >
                  {DEPARTAMENTOS_COLOMBIA.map((d) => (
                    <option key={d.nombre} value={d.nombre}>
                      {d.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Municipio
                </label>
                <select
                  value={municipio}
                  onChange={(e) => setMunicipio(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                >
                  {(selectedDep?.municipios ?? []).map((m) => (
                    <option key={m.nombre} value={m.nombre}>
                      {m.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Operación deseada
                </label>
                <select
                  value={operacion}
                  onChange={(e) =>
                    setOperacion(e.target.value as 'venta' | 'arriendo')
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                >
                  <option value="venta">Venta</option>
                  <option value="arriendo">Arriendo</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Tipo de inmueble
                </label>
                <select
                  value={tipoInmueble}
                  onChange={(e) => setTipoInmueble(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                >
                  {TIPOS_INMUEBLE.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Valor estimado (COP)
                </label>
                <input
                  type="number"
                  min={0}
                  value={precioEstimado}
                  onChange={(e) => setPrecioEstimado(e.target.value)}
                  placeholder="Ej. 850000000"
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Características del inmueble (barrio, área, estado)
              </label>
              <textarea
                rows={4}
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg resize-none"
              />
            </div>

            <label className="flex items-start gap-2 text-xs text-stone-600">
              <input
                type="checkbox"
                checked={aceptoDatos}
                onChange={(e) => setAceptoDatos(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Autorizo el tratamiento de datos personales conforme a la{' '}
                <Link to="/legal/privacidad" className="underline text-emerald-900">
                  Política de Privacidad (Ley 1581 de 2012)
                </Link>
                .
              </span>
            </label>

            <button
              type="submit"
              disabled={isSending}
              style={{ backgroundColor: config.colorPrimario }}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-lg hover:opacity-90 disabled:opacity-60"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{isSending ? 'Enviando...' : 'Enviar solicitud de consignación'}</span>
            </button>
          </form>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
