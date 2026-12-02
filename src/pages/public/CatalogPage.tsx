import { useEffect, useMemo, useState } from 'react';
import { LayoutGrid, Map as MapIcon, RotateCcw } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PropertyCard } from '../../components/PropertyCard';
import { PropertyMap } from '../../components/PropertyMap';
import { PublicFooter } from '../../components/PublicFooter';
import { PublicHeader } from '../../components/PublicHeader';
import { DEPARTAMENTOS_COLOMBIA, TIPOS_INMUEBLE } from '../../data/colombia';
import {
  DEFAULT_SEARCH_FILTERS,
  filterAndSortProperties,
  usePublicCatalog,
} from '../../hooks/usePublicCatalog';
import { useEmpresaConfig } from '../../modules/config/ConfigContext';
import type {
  OperacionTipo,
  PropertySearchFilters,
  TipoInmueble,
} from '../../types/domain';
import { usePageSeo } from '../../utils/seo';

const PAGE_SIZE = 6;

export function CatalogPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { config } = useEmpresaConfig();
  const { catalog, isDemoShowcase, isLoading } = usePublicCatalog();

  const [filters, setFilters] = useState<PropertySearchFilters>(() => ({
    ...DEFAULT_SEARCH_FILTERS,
    operacion:
      (searchParams.get('operacion') as OperacionTipo | null) ?? 'todas',
    tipoInmueble:
      (searchParams.get('tipo') as TipoInmueble | null) ?? 'todos',
    departamento: searchParams.get('departamento') ?? '',
    municipio: searchParams.get('municipio') ?? '',
    precioMax: searchParams.get('precioMax') ?? '',
  }));

  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  useEffect(() => {
    const op = searchParams.get('operacion');
    const tipo = searchParams.get('tipo');
    const dep = searchParams.get('departamento');
    const mun = searchParams.get('municipio');
    const pMax = searchParams.get('precioMax');
    setFilters((prev) => ({
      ...prev,
      operacion: op === 'venta' || op === 'arriendo' ? op : 'todas',
      tipoInmueble: (tipo as TipoInmueble | null) ?? 'todos',
      departamento: dep ?? '',
      municipio: mun ?? '',
      precioMax: pMax ?? '',
    }));
  }, [searchParams]);

  usePageSeo({
    title: `Catálogo de inmuebles en Colombia — ${config.nombreComercial}`,
    description:
      'Filtra propiedades en venta y arriendo por departamento, municipio, barrio, precio en COP, habitaciones, baños y área.',
    canonicalPath: '/propiedades',
  });

  const selectedDep = DEPARTAMENTOS_COLOMBIA.find(
    (d) => d.nombre === filters.departamento,
  );
  const municipiosDisponibles = selectedDep?.municipios ?? [];

  const filtered = useMemo(
    () => filterAndSortProperties(catalog, filters),
    [catalog, filters],
  );

  const visibleProperties = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const updateFilter = <K extends keyof PropertySearchFilters>(
    key: K,
    value: PropertySearchFilters[K],
  ) => {
    setVisibleCount(PAGE_SIZE);
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-50">
      <PublicHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
              Catálogo inmobiliario nacional
            </h1>
            <p className="text-sm text-stone-600 mt-1 tabular-nums">
              {filtered.length}{' '}
              {filtered.length === 1
                ? 'propiedad disponible'
                : 'propiedades disponibles'}
              {isDemoShowcase ? ' · Catálogo de demostración' : ''}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex p-1 bg-stone-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tarjetas</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  viewMode === 'map'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mapa</span>
              </button>
            </div>
          </div>
        </div>

        {/* Advanced Combinable Search Filters */}
        <section
          aria-label="Filtros de búsqueda inmobiliaria"
          className="bg-white border border-stone-200 rounded-xl p-5 mb-8"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label
                htmlFor="f-op"
                className="block text-xs font-medium text-stone-600 mb-1"
              >
                Operación
              </label>
              <select
                id="f-op"
                value={filters.operacion}
                onChange={(e) =>
                  updateFilter(
                    'operacion',
                    e.target.value as PropertySearchFilters['operacion'],
                  )
                }
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              >
                <option value="todas">Venta y arriendo</option>
                <option value="venta">Venta</option>
                <option value="arriendo">Arriendo</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="f-tipo"
                className="block text-xs font-medium text-stone-600 mb-1"
              >
                Tipo de inmueble
              </label>
              <select
                id="f-tipo"
                value={filters.tipoInmueble}
                onChange={(e) =>
                  updateFilter(
                    'tipoInmueble',
                    e.target.value as PropertySearchFilters['tipoInmueble'],
                  )
                }
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              >
                <option value="todos">Todos los tipos</option>
                {TIPOS_INMUEBLE.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="f-dep"
                className="block text-xs font-medium text-stone-600 mb-1"
              >
                Departamento
              </label>
              <select
                id="f-dep"
                value={filters.departamento}
                onChange={(e) => {
                  setFilters((prev) => ({
                    ...prev,
                    departamento: e.target.value,
                    municipio: '',
                  }));
                  setVisibleCount(PAGE_SIZE);
                }}
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              >
                <option value="">Todos los departamentos</option>
                {DEPARTAMENTOS_COLOMBIA.map((d) => (
                  <option key={d.nombre} value={d.nombre}>
                    {d.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="f-mun"
                className="block text-xs font-medium text-stone-600 mb-1"
              >
                Municipio
              </label>
              <select
                id="f-mun"
                value={filters.municipio}
                onChange={(e) => updateFilter('municipio', e.target.value)}
                disabled={!filters.departamento}
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg disabled:opacity-60"
              >
                <option value="">Todos</option>
                {municipiosDisponibles.map((m) => (
                  <option key={m.nombre} value={m.nombre}>
                    {m.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="f-barrio"
                className="block text-xs font-medium text-stone-600 mb-1"
              >
                Barrio o código
              </label>
              <input
                id="f-barrio"
                type="text"
                value={filters.barrio}
                onChange={(e) => updateFilter('barrio', e.target.value)}
                placeholder="Ej. Rosales o CJ-00001"
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="f-pmin"
                  className="block text-xs font-medium text-stone-600 mb-1"
                >
                  Precio mín.
                </label>
                <input
                  id="f-pmin"
                  type="number"
                  min={0}
                  value={filters.precioMin}
                  onChange={(e) => updateFilter('precioMin', e.target.value)}
                  placeholder="0"
                  className="w-full px-2.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg font-mono"
                />
              </div>
              <div>
                <label
                  htmlFor="f-pmax"
                  className="block text-xs font-medium text-stone-600 mb-1"
                >
                  Precio máx.
                </label>
                <input
                  id="f-pmax"
                  type="number"
                  min={0}
                  value={filters.precioMax}
                  onChange={(e) => updateFilter('precioMax', e.target.value)}
                  placeholder="Sin límite"
                  className="w-full px-2.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="f-hab"
                  className="block text-xs font-medium text-stone-600 mb-1"
                >
                  Habitaciones
                </label>
                <select
                  id="f-hab"
                  value={filters.habitacionesMin}
                  onChange={(e) =>
                    updateFilter('habitacionesMin', e.target.value)
                  }
                  className="w-full px-2.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                >
                  <option value="">Cualquiera</option>
                  <option value="1">1+</option>
                  <option value="2">2+</option>
                  <option value="3">3+</option>
                  <option value="4">4+</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="f-ban"
                  className="block text-xs font-medium text-stone-600 mb-1"
                >
                  Baños
                </label>
                <select
                  id="f-ban"
                  value={filters.banosMin}
                  onChange={(e) => updateFilter('banosMin', e.target.value)}
                  className="w-full px-2.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                >
                  <option value="">Cualquiera</option>
                  <option value="1">1+</option>
                  <option value="2">2+</option>
                  <option value="3">3+</option>
                  <option value="4">4+</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="f-amin"
                  className="block text-xs font-medium text-stone-600 mb-1"
                >
                  Área mín. m²
                </label>
                <input
                  id="f-amin"
                  type="number"
                  min={0}
                  value={filters.areaMin}
                  onChange={(e) => updateFilter('areaMin', e.target.value)}
                  placeholder="0"
                  className="w-full px-2.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg font-mono"
                />
              </div>
              <div>
                <label
                  htmlFor="f-amax"
                  className="block text-xs font-medium text-stone-600 mb-1"
                >
                  Área máx. m²
                </label>
                <input
                  id="f-amax"
                  type="number"
                  min={0}
                  value={filters.areaMax}
                  onChange={(e) => updateFilter('areaMax', e.target.value)}
                  placeholder="Máx"
                  className="w-full px-2.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg font-mono"
                />
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="f-orden"
                className="text-xs font-medium text-stone-500"
              >
                Ordenar por:
              </label>
              <select
                id="f-orden"
                value={filters.orden}
                onChange={(e) =>
                  updateFilter(
                    'orden',
                    e.target.value as PropertySearchFilters['orden'],
                  )
                }
                className="px-2.5 py-1.5 text-xs font-medium bg-stone-50 border border-stone-200 rounded-lg"
              >
                <option value="relevancia">Relevancia</option>
                <option value="precio_asc">Menor precio COP</option>
                <option value="precio_desc">Mayor precio COP</option>
                <option value="recientes">Más recientes</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setFilters(DEFAULT_SEARCH_FILTERS);
                setVisibleCount(PAGE_SIZE);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Limpiar filtros</span>
            </button>
          </div>
        </section>

        {/* Results */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className="bg-white border border-stone-200 rounded-xl h-96 animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-xl p-12 text-center">
            <h2 className="text-lg font-semibold text-stone-900">
              No encontramos inmuebles con estos criterios
            </h2>
            <p className="text-sm text-stone-500 mt-1 mb-5">
              Amplía el rango de precios, área o selecciona otro departamento en Colombia.
            </p>
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_SEARCH_FILTERS)}
              className="px-4 py-2 text-sm font-medium text-white bg-emerald-900 rounded-lg hover:bg-emerald-800"
            >
              Ver todas las propiedades
            </button>
          </div>
        ) : viewMode === 'map' ? (
          <PropertyMap
            mode="catalog"
            propiedades={filtered}
            heightClassName="h-[540px]"
            onSelectProperty={(slug) => navigate(`/inmueble/${slug}`)}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleProperties.map((prop) => (
                <PropertyCard key={prop.id} propiedad={prop} />
              ))}
            </div>

            {hasMore && (
              <div className="mt-10 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="px-6 py-2.5 text-sm font-semibold text-stone-800 bg-white border border-stone-300 rounded-lg hover:bg-stone-100 transition-colors"
                >
                  Cargar más propiedades ({filtered.length - visibleCount}{' '}
                  restantes)
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
