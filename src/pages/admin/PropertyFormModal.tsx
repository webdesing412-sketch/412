import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Star,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { PropertyMap } from '../../components/PropertyMap';
import {
  CARACTERISTICAS_INMUEBLE,
  DEPARTAMENTOS_COLOMBIA,
  findDepartamentoCoords,
  TIPOS_INMUEBLE,
} from '../../data/colombia';
import { useEmpresaConfig } from '../../modules/config/ConfigContext';
import {
  deleteStorageAsset,
  uploadPropertyMedia,
} from '../../services/storageService';
import type {
  AsesorPublico,
  EstadoComercial,
  ImagenPropiedad,
  OperacionTipo,
  Propiedad,
  Propietario,
  TipoInmueble,
  UserAccount,
} from '../../types/domain';
import { generatePropertyCode } from '../../utils/formatters';
import {
  validatePropertyImageFile,
  validatePropertyVideoFile,
} from '../../utils/validation';

interface PropertyFormModalProps {
  isOpen: boolean;
  editing: Propiedad | null;
  account: UserAccount;
  existingCount: number;
  asesores: AsesorPublico[];
  propietarios: Propietario[];
  onClose: () => void;
  onSave: (
    data: Omit<Propiedad, 'id' | 'slug' | 'createdAt' | 'updatedAt'>,
    editingId?: string,
  ) => Promise<void>;
}

export function PropertyFormModal({
  isOpen,
  editing,
  account,
  existingCount,
  asesores,
  propietarios,
  onClose,
  onSave,
}: PropertyFormModalProps) {
  const { config } = useEmpresaConfig();
  const [codigo, setCodigo] = useState<string>('');
  const [titulo, setTitulo] = useState<string>('');
  const [tipoInmueble, setTipoInmueble] = useState<TipoInmueble>('Apartamento');
  const [operacion, setOperacion] = useState<OperacionTipo>('venta');
  const [precio, setPrecio] = useState<string>('');
  const [departamento, setDepartamento] = useState<string>(
    DEPARTAMENTOS_COLOMBIA[0].nombre,
  );
  const [municipio, setMunicipio] = useState<string>(
    DEPARTAMENTOS_COLOMBIA[0].municipios[0].nombre,
  );
  const [barrio, setBarrio] = useState<string>('');
  const [direccion, setDireccion] = useState<string>('');
  const [ubicacionPrivada, setUbicacionPrivada] = useState<boolean>(false);
  const [latitud, setLatitud] = useState<number>(4.6665);
  const [longitud, setLongitud] = useState<number>(-74.0528);
  const [areaConstruida, setAreaConstruida] = useState<string>('120');
  const [areaTerreno, setAreaTerreno] = useState<string>('120');
  const [habitaciones, setHabitaciones] = useState<string>('3');
  const [banos, setBanos] = useState<string>('2');
  const [parqueaderos, setParqueaderos] = useState<string>('1');
  const [estrato, setEstrato] = useState<string>('4');
  const [antiguedad, setAntiguedad] = useState<string>('3 años');
  const [administracion, setAdministracion] = useState<string>('0');
  const [descripcion, setDescripcion] = useState<string>('');
  const [caracteristicas, setCaracteristicas] = useState<string[]>([]);
  const [imagenes, setImagenes] = useState<ImagenPropiedad[]>([]);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [asesorId, setAsesorId] = useState<string>(account.uid);
  const [propietarioId, setPropietarioId] = useState<string>('');
  const [fechaCaptacion, setFechaCaptacion] = useState<string>(
    new Date().toISOString().slice(0, 10),
  );
  const [estadoComercial, setEstadoComercial] =
    useState<EstadoComercial>('disponible');
  const [publicada, setPublicada] = useState<boolean>(true);
  const [destacada, setDestacada] = useState<boolean>(false);

  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [manualPhotoUrl, setManualPhotoUrl] = useState<string>('');
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setMediaError(null);
    setManualPhotoUrl('');
    setUploadPct(null);
    if (editing) {
      setCodigo(editing.codigo);
      setTitulo(editing.titulo);
      setTipoInmueble(editing.tipoInmueble);
      setOperacion(editing.operacion);
      setPrecio(String(editing.precio));
      setDepartamento(editing.departamento);
      setMunicipio(editing.municipio);
      setBarrio(editing.barrio);
      setDireccion(editing.direccion);
      setUbicacionPrivada(editing.ubicacionPrivada);
      setLatitud(editing.latitud);
      setLongitud(editing.longitud);
      setAreaConstruida(String(editing.areaConstruida));
      setAreaTerreno(String(editing.areaTerreno));
      setHabitaciones(String(editing.habitaciones));
      setBanos(String(editing.banos));
      setParqueaderos(String(editing.parqueaderos));
      setEstrato(String(editing.estrato));
      setAntiguedad(editing.antiguedad);
      setAdministracion(String(editing.administracion));
      setDescripcion(editing.descripcion);
      setCaracteristicas(editing.caracteristicas);
      setImagenes(editing.imagenes);
      setVideoUrl(editing.videoUrl);
      setAsesorId(editing.asesorId);
      setPropietarioId(editing.propietarioId);
      setFechaCaptacion(editing.fechaCaptacion);
      setEstadoComercial(editing.estadoComercial);
      setPublicada(editing.publicada);
      setDestacada(editing.destacada);
    } else {
      setCodigo(generatePropertyCode(existingCount + 1));
      setTitulo('');
      setTipoInmueble('Apartamento');
      setOperacion('venta');
      setPrecio('');
      const dep = DEPARTAMENTOS_COLOMBIA[0];
      setDepartamento(dep.nombre);
      setMunicipio(dep.municipios[0].nombre);
      setLatitud(dep.municipios[0].lat);
      setLongitud(dep.municipios[0].lng);
      setBarrio('');
      setDireccion('');
      setUbicacionPrivada(false);
      setAreaConstruida('120');
      setAreaTerreno('120');
      setHabitaciones('3');
      setBanos('2');
      setParqueaderos('1');
      setEstrato('4');
      setAntiguedad('3 años');
      setAdministracion('0');
      setDescripcion('');
      setCaracteristicas([]);
      setImagenes([]);
      setVideoUrl('');
      setAsesorId(account.uid);
      setPropietarioId('');
      setFechaCaptacion(new Date().toISOString().slice(0, 10));
      setEstadoComercial('disponible');
      setPublicada(true);
      setDestacada(false);
    }
  }, [isOpen, editing, account.uid, existingCount]);

  if (!isOpen) return null;

  const selectedDep = DEPARTAMENTOS_COLOMBIA.find(
    (d) => d.nombre === departamento,
  );
  const municipios = selectedDep?.municipios ?? [];

  const handleUploadPhotos = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setMediaError(null);
    const targetFolder = editing?.id ?? codigo;
    for (const file of Array.from(files)) {
      const err = validatePropertyImageFile(file);
      if (err) {
        setMediaError(err);
        setError(err);
        e.target.value = '';
        return;
      }
      try {
        setUploadPct(0);
        const uploaded = await uploadPropertyMedia(
          targetFolder,
          file,
          setUploadPct,
          {
            cloudName: config.cloudinaryCloudName,
            uploadPreset: config.cloudinaryUploadPreset,
          },
        );
        setImagenes((prev) => [
          ...prev,
          {
            url: uploaded.url,
            storagePath: uploaded.storagePath,
            orden: prev.length,
            principal: prev.length === 0,
          },
        ]);
      } catch (uploadErr: unknown) {
        const msg =
          uploadErr instanceof Error
            ? uploadErr.message
            : 'No se pudo subir la imagen.';
        setMediaError(msg);
        setError(msg);
        break;
      } finally {
        setUploadPct(null);
      }
    }
    e.target.value = '';
  };

  const handleAddPhotoByUrl = () => {
    const clean = manualPhotoUrl.trim();
    if (!clean) return;
    if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
      setMediaError('Ingresa una URL válida que comience por https:// o http://.');
      return;
    }
    setMediaError(null);
    setImagenes((prev) => [
      ...prev,
      {
        url: clean,
        storagePath: '',
        orden: prev.length,
        principal: prev.length === 0,
      },
    ]);
    setManualPhotoUrl('');
  };

  const handleUploadVideo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const err = validatePropertyVideoFile(file);
    if (err) {
      setMediaError(err);
      setError(err);
      return;
    }
    setMediaError(null);
    try {
      setUploadPct(0);
      const uploaded = await uploadPropertyMedia(
        editing?.id ?? codigo,
        file,
        setUploadPct,
        {
          cloudName: config.cloudinaryCloudName,
          uploadPreset: config.cloudinaryUploadPreset,
        },
      );
      setVideoUrl(uploaded.url);
    } catch (uploadErr: unknown) {
      const msg =
        uploadErr instanceof Error
          ? uploadErr.message
          : 'No se pudo subir el video.';
      setMediaError(msg);
      setError(msg);
    } finally {
      setUploadPct(null);
    }
  };

  const setPrimaryImage = (idx: number) => {
    setImagenes((prev) =>
      prev.map((img, i) => ({ ...img, principal: i === idx })),
    );
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= imagenes.length) return;
    const copy = [...imagenes];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    setImagenes(copy.map((item, i) => ({ ...item, orden: i })));
  };

  const removeImage = async (idx: number) => {
    const target = imagenes[idx];
    if (target?.storagePath) {
      await deleteStorageAsset(target.storagePath);
    }
    const next = imagenes
      .filter((_, i) => i !== idx)
      .map((item, i) => ({ ...item, orden: i }));
    if (next.length > 0 && !next.some((i) => i.principal)) {
      next[0].principal = true;
    }
    setImagenes(next);
  };

  const toggleFeature = (feat: string) => {
    setCaracteristicas((prev) =>
      prev.includes(feat) ? prev.filter((f) => f !== feat) : [...prev, feat],
    );
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const numericPrice = Number(precio);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError('Ingresa un precio válido en pesos colombianos (COP).');
      return;
    }
    if (titulo.trim().length < 4 || barrio.trim().length < 1) {
      setError('Completa el título comercial y el barrio del inmueble.');
      return;
    }

    const assignedAsesor = asesores.find((a) => a.uid === asesorId);

    setError(null);
    setIsSaving(true);
    try {
      await onSave(
        {
          codigo,
          titulo,
          tipoInmueble,
          operacion,
          precio: numericPrice,
          departamento,
          municipio,
          barrio,
          direccion,
          ubicacionPrivada,
          latitud,
          longitud,
          areaConstruida: Number(areaConstruida) || 0,
          areaTerreno: Number(areaTerreno) || 0,
          habitaciones: Number(habitaciones) || 0,
          banos: Number(banos) || 0,
          parqueaderos: Number(parqueaderos) || 0,
          estrato: Number(estrato) || 0,
          antiguedad,
          administracion: Number(administracion) || 0,
          descripcion,
          caracteristicas,
          imagenes,
          videoUrl,
          asesorId:
            account.rol === 'superadmin' ? asesorId : account.uid,
          asesorNombre:
            assignedAsesor?.nombre ?? account.nombre,
          asesorWhatsapp:
            assignedAsesor?.whatsapp ?? account.telefono ?? '573001234567',
          propietarioId,
          fechaCaptacion,
          estadoComercial,
          publicada,
          destacada,
          esDemo: editing?.esDemo ?? false,
        },
        editing?.id,
      );
      onClose();
    } catch (saveErr: unknown) {
      setError(
        saveErr instanceof Error
          ? saveErr.message
          : 'No se pudo guardar el inmueble.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-stone-200 rounded-xl w-full max-w-4xl max-h-[92vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between pb-4 border-b border-stone-200 sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-lg font-bold text-stone-900">
              {editing ? `Editar ${editing.codigo}` : 'Registrar inmueble'}
            </h2>
            <p className="text-xs text-stone-500">
              Código autogenerado: <span className="font-mono">{codigo}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-900"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-6">
          {error && (
            <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Título comercial
              </label>
              <input
                type="text"
                required
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej. Apartamento remodelado en El Poblado"
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Operación
              </label>
              <select
                value={operacion}
                onChange={(e) =>
                  setOperacion(e.target.value as OperacionTipo)
                }
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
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
                onChange={(e) =>
                  setTipoInmueble(e.target.value as TipoInmueble)
                }
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              >
                {TIPOS_INMUEBLE.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Price & Location */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Precio (COP)
              </label>
              <input
                type="number"
                required
                min={1}
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg font-mono"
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
                  const mun = dep?.municipios[0]?.nombre ?? '';
                  const coords = findDepartamentoCoords(e.target.value, mun);
                  setDepartamento(e.target.value);
                  setMunicipio(mun);
                  setLatitud(coords.lat);
                  setLongitud(coords.lng);
                }}
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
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
                onChange={(e) => {
                  const coords = findDepartamentoCoords(
                    departamento,
                    e.target.value,
                  );
                  setMunicipio(e.target.value);
                  setLatitud(coords.lat);
                  setLongitud(coords.lng);
                }}
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              >
                {municipios.map((m) => (
                  <option key={m.nombre} value={m.nombre}>
                    {m.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Barrio / Sector
              </label>
              <input
                type="text"
                required
                value={barrio}
                onChange={(e) => setBarrio(e.target.value)}
                placeholder="Ej. Rosales"
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Dirección
              </label>
              <input
                type="text"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                placeholder="Ej. Calle 74 # 2-45"
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-stone-700 pt-4 cursor-pointer">
              <input
                type="checkbox"
                checked={ubicacionPrivada}
                onChange={(e) => setUbicacionPrivada(e.target.checked)}
              />
              <span>Ocultar dirección exacta en portal público</span>
            </label>
          </div>

          {/* Interactive Map Coordinate Picker */}
          <div>
            <div className="flex items-center justify-between text-xs text-stone-600 mb-1.5">
              <span>Haz clic en el mapa para fijar las coordenadas exactas</span>
              <span className="font-mono tabular-nums">
                {latitud.toFixed(5)}, {longitud.toFixed(5)}
              </span>
            </div>
            <PropertyMap
              mode="picker"
              center={{ lat: latitud, lng: longitud }}
              onPickCoords={(lat, lng) => {
                setLatitud(lat);
                setLongitud(lng);
              }}
              heightClassName="h-56"
            />
          </div>

          {/* Numeric Specs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                Área const. m²
              </label>
              <input
                type="number"
                min={0}
                value={areaConstruida}
                onChange={(e) => setAreaConstruida(e.target.value)}
                className="w-full px-2.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                Área terreno m²
              </label>
              <input
                type="number"
                min={0}
                value={areaTerreno}
                onChange={(e) => setAreaTerreno(e.target.value)}
                className="w-full px-2.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                Habitaciones
              </label>
              <input
                type="number"
                min={0}
                value={habitaciones}
                onChange={(e) => setHabitaciones(e.target.value)}
                className="w-full px-2.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                Baños
              </label>
              <input
                type="number"
                min={0}
                value={banos}
                onChange={(e) => setBanos(e.target.value)}
                className="w-full px-2.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                Parqueaderos
              </label>
              <input
                type="number"
                min={0}
                value={parqueaderos}
                onChange={(e) => setParqueaderos(e.target.value)}
                className="w-full px-2.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                Estrato
              </label>
              <input
                type="number"
                min={0}
                max={6}
                value={estrato}
                onChange={(e) => setEstrato(e.target.value)}
                className="w-full px-2.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                Antigüedad
              </label>
              <input
                type="text"
                value={antiguedad}
                onChange={(e) => setAntiguedad(e.target.value)}
                className="w-full px-2.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                Admin. (COP)
              </label>
              <input
                type="number"
                min={0}
                value={administracion}
                onChange={(e) => setAdministracion(e.target.value)}
                className="w-full px-2.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg font-mono"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Descripción comercial
            </label>
            <textarea
              rows={3}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg resize-none"
            />
          </div>

          {/* Features Checklist */}
          <div>
            <p className="text-xs font-medium text-stone-600 mb-2">
              Características adicionales
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CARACTERISTICAS_INMUEBLE.map((feat) => (
                <label
                  key={feat}
                  className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={caracteristicas.includes(feat)}
                    onChange={() => toggleFeature(feat)}
                  />
                  <span>{feat}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Storage Photo Gallery Upload */}
          <div className="border border-stone-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-stone-900">
                  Galería fotográfica (URL directa o subida de archivo)
                </p>
                <p className="text-xs text-stone-500">
                  Pega enlaces directos de tus fotos o súbelas con Cloudinary (gratis sin tarjeta) o Firebase Storage.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-emerald-900 rounded-lg cursor-pointer hover:bg-emerald-800">
                  <UploadCloud className="w-4 h-4" aria-hidden="true" />
                  <span>Subir fotos</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => void handleUploadPhotos(e)}
                    className="hidden"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-stone-700 bg-stone-100 border border-stone-200 rounded-lg cursor-pointer hover:bg-stone-200">
                  <span>Subir video</span>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => void handleUploadVideo(e)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {uploadPct !== null && (
              <div className="text-xs text-stone-600 font-mono">
                Subiendo archivo a Storage: {uploadPct}%
              </div>
            )}

            {mediaError && (
              <div className="p-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                {mediaError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={manualPhotoUrl}
                  onChange={(e) => setManualPhotoUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPhotoByUrl();
                    }
                  }}
                  placeholder="Pegar URL de imagen (https://...)"
                  className="flex-1 px-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg"
                />
                <button
                  type="button"
                  onClick={handleAddPhotoByUrl}
                  className="px-3 py-1.5 text-xs font-medium text-stone-800 bg-stone-100 border border-stone-200 rounded-lg hover:bg-stone-200 whitespace-nowrap"
                >
                  Agregar foto
                </button>
              </div>
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="URL de video opcional (YouTube o MP4)"
                className="w-full px-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>

            {imagenes.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {imagenes.map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    className="border border-stone-200 rounded-lg overflow-hidden bg-stone-50"
                  >
                    <img
                      src={img.url}
                      alt={`Foto ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-24 object-cover"
                    />
                    <div className="p-2 flex items-center justify-between gap-1 text-xs">
                      <button
                        type="button"
                        onClick={() => setPrimaryImage(idx)}
                        className={`inline-flex items-center gap-1 font-medium ${
                          img.principal ? 'text-amber-700' : 'text-stone-500'
                        }`}
                        title="Marcar como principal"
                      >
                        <Star className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{img.principal ? 'Principal' : 'Elegir'}</span>
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveImage(idx, -1)}
                          className="p-0.5 text-stone-500 hover:text-stone-900"
                          aria-label="Mover izquierda"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveImage(idx, 1)}
                          className="p-0.5 text-stone-500 hover:text-stone-900"
                          aria-label="Mover derecha"
                        >
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeImage(idx)}
                          className="p-0.5 text-stone-400 hover:text-red-600"
                          aria-label="Eliminar foto"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Commercial State, Advisor, Owner */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Estado comercial
              </label>
              <select
                value={estadoComercial}
                onChange={(e) =>
                  setEstadoComercial(e.target.value as EstadoComercial)
                }
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              >
                <option value="disponible">Disponible</option>
                <option value="reservado">Reservado</option>
                <option value="vendido">Vendido</option>
                <option value="arrendado">Arrendado</option>
                <option value="suspendido">Suspendido</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Propietario relacionado
              </label>
              <select
                value={propietarioId}
                onChange={(e) => setPropietarioId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              >
                <option value="">Sin vincular</option>
                {propietarios.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombreCompleto}
                  </option>
                ))}
              </select>
            </div>

            {account.rol === 'superadmin' && (
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Asesor responsable
                </label>
                <select
                  value={asesorId}
                  onChange={(e) => setAsesorId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                >
                  <option value={account.uid}>{account.nombre} (Actual)</option>
                  {asesores
                    .filter((a) => a.uid !== account.uid)
                    .map((a) => (
                      <option key={a.uid} value={a.uid}>
                        {a.nombre}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Fecha de captación
              </label>
              <input
                type="date"
                value={fechaCaptacion}
                onChange={(e) => setFechaCaptacion(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg font-mono"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-stone-700">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={publicada}
                onChange={(e) => setPublicada(e.target.checked)}
              />
              <span>Publicada en portal público (solo si estado es Disponible)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={destacada}
                onChange={(e) => setDestacada(e.target.checked)}
              />
              <span>Marcar como propiedad destacada</span>
            </label>
          </div>

          <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 text-sm font-semibold text-white bg-emerald-900 rounded-lg hover:bg-emerald-800 disabled:opacity-60"
            >
              {isSaving ? 'Guardando...' : 'Guardar inmueble'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
