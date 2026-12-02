import { useState } from 'react';
import {
  ArrowUpRight,
  Bath,
  BedDouble,
  Building2,
  MapPin,
  Maximize2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Propiedad } from '../types/domain';
import {
  formatArea,
  formatCOP,
  getOperacionLabel,
} from '../utils/formatters';

interface PropertyCardProps {
  propiedad: Propiedad;
}

export function PropertyCard({ propiedad }: PropertyCardProps) {
  const [imgFailed, setImgFailed] = useState<boolean>(false);
  const coverImage =
    propiedad.imagenes.find((img) => img.principal) ?? propiedad.imagenes[0];

  return (
    <article className="group bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:border-stone-300">
      <div>
        <Link
          to={`/inmueble/${propiedad.slug}`}
          className="block aspect-[4/3] bg-stone-100 overflow-hidden relative"
        >
          {coverImage?.url && !imgFailed ? (
            <img
              src={coverImage.url}
              alt={`${propiedad.titulo} en ${propiedad.municipio}`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-stone-100 text-stone-500">
              <Building2 className="w-8 h-8 mb-2 text-stone-400" aria-hidden="true" />
              <span className="text-xs font-medium text-stone-600 text-center">
                {propiedad.tipoInmueble} · {propiedad.municipio}
              </span>
            </div>
          )}
        </Link>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2 text-xs text-stone-500 mb-2">
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              <span className="font-mono font-medium text-stone-700">
                {propiedad.codigo}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-emerald-900">
                {getOperacionLabel(propiedad.operacion)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{propiedad.tipoInmueble}</span>
            </div>
            {propiedad.esDemo && (
              <span className="text-[11px] font-medium text-amber-800 shrink-0">
                Demostración
              </span>
            )}
          </div>

          <p className="text-lg font-bold text-stone-900 font-mono tabular-nums">
            {formatCOP(propiedad.precio)}
            {propiedad.operacion === 'arriendo' && (
              <span className="text-xs font-sans font-normal text-stone-500">
                {' '}
                / mes
              </span>
            )}
          </p>

          <Link
            to={`/inmueble/${propiedad.slug}`}
            className="block text-base font-semibold text-stone-900 mt-1.5 line-clamp-2 hover:text-emerald-900 transition-colors leading-snug"
          >
            {propiedad.titulo}
          </Link>

          <p className="flex items-center gap-1.5 text-xs text-stone-500 mt-2 truncate">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-stone-400" aria-hidden="true" />
            <span className="truncate">
              {propiedad.barrio}, {propiedad.municipio} · {propiedad.departamento}
            </span>
          </p>

          <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-stone-100 text-xs text-stone-600 tabular-nums">
            <div className="flex items-center gap-1.5">
              <BedDouble className="w-3.5 h-3.5 text-stone-400 shrink-0" aria-hidden="true" />
              <span>{propiedad.habitaciones} hab.</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Bath className="w-3.5 h-3.5 text-stone-400 shrink-0" aria-hidden="true" />
              <span>{propiedad.banos} baños</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Maximize2 className="w-3.5 h-3.5 text-stone-400 shrink-0" aria-hidden="true" />
              <span>{formatArea(propiedad.areaConstruida)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-5 py-3.5 bg-stone-50/70 border-t border-stone-100 flex items-center justify-between gap-3">
        <span className="text-xs text-stone-500 truncate">
          Asesor: <strong className="font-medium text-stone-700">{propiedad.asesorNombre}</strong>
        </span>
        <Link
          to={`/inmueble/${propiedad.slug}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-900 hover:text-emerald-700 whitespace-nowrap shrink-0"
        >
          <span>Ver detalles</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
