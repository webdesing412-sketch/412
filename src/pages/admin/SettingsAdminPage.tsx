import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Plus, Save, Trash2, UploadCloud } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useAuth } from '../../modules/auth/AuthContext';
import { useEmpresaConfig } from '../../modules/config/ConfigContext';
import { saveEmpresaConfig } from '../../services/realestateService';
import { uploadCompanyLogo } from '../../services/storageService';
import type { EmpresaConfig, TestimonioItem } from '../../types/domain';
import { validatePropertyImageFile } from '../../utils/validation';

export function SettingsAdminPage() {
  const { account } = useAuth();
  const { config } = useEmpresaConfig();

  const [form, setForm] = useState<EmpresaConfig>(config);
  const [saving, setSaving] = useState<boolean>(false);
  const [uploadingLogo, setUploadingLogo] = useState<boolean>(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setForm(config);
  }, [config]);

  if (!account) return null;

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const err = validatePropertyImageFile(file);
    if (err) {
      setLogoError(err);
      setErrorMsg(err);
      return;
    }
    setUploadingLogo(true);
    setLogoError(null);
    setErrorMsg(null);
    try {
      const url = await uploadCompanyLogo(file, {
        cloudName: form.cloudinaryCloudName,
        uploadPreset: form.cloudinaryUploadPreset,
      });
      setForm((prev) => ({ ...prev, logoUrl: url }));
      setFeedback(
        'Logotipo subido correctamente. Haz clic en «Guardar configuración» abajo para publicarlo.',
      );
    } catch (uploadErr: unknown) {
      const msg =
        uploadErr instanceof Error
          ? uploadErr.message
          : 'No se pudo subir el logotipo.';
      setLogoError(msg);
      setErrorMsg(msg);
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleTestimonioChange = (
    idx: number,
    field: keyof TestimonioItem,
    value: string,
  ) => {
    setForm((prev) => ({
      ...prev,
      testimonios: prev.testimonios.map((t, i) =>
        i === idx ? { ...t, [field]: value } : t,
      ),
    }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await saveEmpresaConfig(form, {
        uid: account.uid,
        nombre: account.nombre,
        rol: account.rol,
      });
      setFeedback(
        'Configuración comercial y de marca guardada en Firestore. Todos los visitantes verán los cambios de inmediato.',
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la configuración.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Configuración Empresarial">
      <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
        {errorMsg && (
          <div className="p-3.5 text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
            {errorMsg}
          </div>
        )}
        {feedback && (
          <div className="p-3.5 text-xs sm:text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl">
            {feedback}
          </div>
        )}

        {/* Marca y Colores */}
        <section className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-stone-900">
            Identidad de marca configurable
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Nombre comercial *
              </label>
              <input
                type="text"
                required
                value={form.nombreComercial}
                onChange={(e) =>
                  setForm((p) => ({ ...p, nombreComercial: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Eslogan institucional
              </label>
              <input
                type="text"
                value={form.eslogan}
                onChange={(e) =>
                  setForm((p) => ({ ...p, eslogan: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Color primario (Hex)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.colorPrimario}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, colorPrimario: e.target.value }))
                  }
                  className="w-10 h-9 rounded border border-stone-200"
                />
                <input
                  type="text"
                  value={form.colorPrimario}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, colorPrimario: e.target.value }))
                  }
                  className="flex-1 px-3 py-2 text-sm font-mono bg-stone-50 border border-stone-200 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Color secundario (Hex)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.colorSecundario}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, colorSecundario: e.target.value }))
                  }
                  className="w-10 h-9 rounded border border-stone-200"
                />
                <input
                  type="text"
                  value={form.colorSecundario}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, colorSecundario: e.target.value }))
                  }
                  className="flex-1 px-3 py-2 text-sm font-mono bg-stone-50 border border-stone-200 rounded-lg"
                />
              </div>
            </div>

            <div className="sm:col-span-2 space-y-2">
              <label className="block text-xs font-medium text-stone-600">
                Logotipo (URL pública o carga a Firebase Storage)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                {form.logoUrl && (
                  <img
                    src={form.logoUrl}
                    alt="Vista previa logotipo"
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 rounded-lg object-cover border border-stone-200 bg-stone-50 shrink-0"
                  />
                )}
                <input
                  type="url"
                  value={form.logoUrl}
                  onChange={(e) => {
                    setLogoError(null);
                    setForm((p) => ({ ...p, logoUrl: e.target.value }));
                  }}
                  placeholder="https://... (pega el enlace directo de tu imagen)"
                  className="flex-1 min-w-[240px] px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                />
                <label
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-stone-700 bg-stone-100 border border-stone-200 rounded-lg hover:bg-stone-200 ${
                    uploadingLogo ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                  }`}
                >
                  <UploadCloud className="w-4 h-4" aria-hidden="true" />
                  <span>{uploadingLogo ? 'Subiendo...' : 'Subir logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingLogo}
                    onChange={(e) => void handleLogoUpload(e)}
                    className="hidden"
                  />
                </label>
                {form.logoUrl && (
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, logoUrl: '' }))}
                    className="px-3 py-2 text-xs font-medium text-stone-600 bg-white border border-stone-200 rounded-lg hover:bg-stone-50"
                  >
                    Quitar
                  </button>
                )}
              </div>
              {logoError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                  {logoError}
                </p>
              )}
              <p className="text-[11px] text-stone-500">
                Subir archivos requiere tener Firebase Storage activado y <code className="font-mono">storage.rules</code> publicado en Firebase Console. Si usas el plan gratuito sin Storage, pega directamente cualquier enlace HTTPS de tu logo.
              </p>
            </div>
          </div>
        </section>

        {/* Contacto y Redes */}
        <section className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-stone-900">
            Contacto nacional y redes sociales
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Teléfono principal
              </label>
              <input
                type="text"
                value={form.telefono}
                onChange={(e) =>
                  setForm((p) => ({ ...p, telefono: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                WhatsApp corporativo (con indicativo 57)
              </label>
              <input
                type="text"
                value={form.whatsapp}
                onChange={(e) =>
                  setForm((p) => ({ ...p, whatsapp: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm font-mono bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Correo de contacto
              </label>
              <input
                type="email"
                value={form.correoContacto}
                onChange={(e) =>
                  setForm((p) => ({ ...p, correoContacto: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Dirección oficina principal
              </label>
              <input
                type="text"
                value={form.direccionOficina}
                onChange={(e) =>
                  setForm((p) => ({ ...p, direccionOficina: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Instagram URL
              </label>
              <input
                type="url"
                value={form.redesSociales.instagram}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    redesSociales: {
                      ...p.redesSociales,
                      instagram: e.target.value,
                    },
                  }))
                }
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                LinkedIn URL
              </label>
              <input
                type="url"
                value={form.redesSociales.linkedin}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    redesSociales: {
                      ...p.redesSociales,
                      linkedin: e.target.value,
                    },
                  }))
                }
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>
          </div>
        </section>

        {/* Subida gratuita sin tarjeta (Cloudinary) */}
        <section className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              Subida gratuita de fotos sin tarjeta (Cloudinary)
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              Opcional: si no deseas activar Firebase Storage (que solicita tarjeta), crea una cuenta gratuita sin tarjeta en{' '}
              <span className="font-medium text-stone-700">cloudinary.com</span>, ve a{' '}
              <em>Settings &gt; Upload &gt; Upload presets</em>, crea un preset en modo{' '}
              <strong>Unsigned</strong> y pega los dos datos aquí. Luego podrás subir fotos desde tu celular o PC con un clic.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Cloud Name
              </label>
              <input
                type="text"
                value={form.cloudinaryCloudName}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    cloudinaryCloudName: e.target.value,
                  }))
                }
                placeholder="Ej. mi-inmobiliaria"
                className="w-full px-3 py-2 text-sm font-mono bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Upload Preset (Unsigned)
              </label>
              <input
                type="text"
                value={form.cloudinaryUploadPreset}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    cloudinaryUploadPreset: e.target.value,
                  }))
                }
                placeholder="Ej. propiedades_web"
                className="w-full px-3 py-2 text-sm font-mono bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>
          </div>
        </section>

        {/* Parámetros y Textos */}
        <section className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-stone-900">
            Parámetros comerciales, WhatsApp y textos legales
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                % Comisión por defecto
              </label>
              <input
                type="number"
                step="0.1"
                value={form.porcentajeComisionDefault}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    porcentajeComisionDefault: Number(e.target.value) || 0,
                  }))
                }
                className="w-full px-3 py-2 text-sm font-mono bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                % Participación asesor por defecto
              </label>
              <input
                type="number"
                step="0.5"
                value={form.porcentajeAsesorDefault}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    porcentajeAsesorDefault: Number(e.target.value) || 0,
                  }))
                }
                className="w-full px-3 py-2 text-sm font-mono bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Plantilla de mensaje WhatsApp (usa {'{codigo}'} para insertar el código del inmueble)
            </label>
            <input
              type="text"
              value={form.mensajeWhatsappDefault}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  mensajeWhatsappDefault: e.target.value,
                }))
              }
              className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Texto de presentación institucional
            </label>
            <textarea
              rows={3}
              value={form.textoPresentacion}
              onChange={(e) =>
                setForm((p) => ({ ...p, textoPresentacion: e.target.value }))
              }
              className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Política de tratamiento de datos (Ley 1581 de 2012)
            </label>
            <textarea
              rows={4}
              value={form.politicaPrivacidad}
              onChange={(e) =>
                setForm((p) => ({ ...p, politicaPrivacidad: e.target.value }))
              }
              className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Términos y condiciones de uso
            </label>
            <textarea
              rows={4}
              value={form.terminosCondiciones}
              onChange={(e) =>
                setForm((p) => ({ ...p, terminosCondiciones: e.target.value }))
              }
              className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
            />
          </div>
        </section>

        {/* Testimonios configurables */}
        <section className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-stone-900">
              Testimonios en página de inicio (máx. 6)
            </h2>
            {form.testimonios.length < 6 && (
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    testimonios: [
                      ...p.testimonios,
                      { nombre: '', ciudad: 'Bogotá D.C.', texto: '' },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Agregar testimonio</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {form.testimonios.map((item, idx) => (
              <div
                key={idx}
                className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Nombre del cliente"
                    value={item.nombre}
                    onChange={(e) =>
                      handleTestimonioChange(idx, 'nombre', e.target.value)
                    }
                    className="px-3 py-1.5 text-xs bg-white border border-stone-200 rounded-lg"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Ciudad"
                      value={item.ciudad}
                      onChange={(e) =>
                        handleTestimonioChange(idx, 'ciudad', e.target.value)
                      }
                      className="flex-1 px-3 py-1.5 text-xs bg-white border border-stone-200 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          testimonios: p.testimonios.filter((_, i) => i !== idx),
                        }))
                      }
                      className="p-1.5 text-stone-400 hover:text-red-600"
                      aria-label="Eliminar testimonio"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <textarea
                  rows={2}
                  placeholder="Cita del cliente..."
                  value={item.texto}
                  onChange={(e) =>
                    handleTestimonioChange(idx, 'texto', e.target.value)
                  }
                  className="w-full px-3 py-1.5 text-xs bg-white border border-stone-200 rounded-lg"
                />
              </div>
            ))}
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            style={{ backgroundColor: form.colorPrimario }}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-lg hover:opacity-90 disabled:opacity-60"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Guardando...' : 'Guardar configuración'}</span>
          </button>
        </div>
      </form>
    </AdminLayout>
  );
}
