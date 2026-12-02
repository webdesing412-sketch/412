import { useEffect, useMemo, useState } from 'react';
import { DEMO_PROPIEDADES_TEMPLATE } from '../data/demoSeed';
import { isFirebaseConfigured } from '../services/firebase';
import { subscribeToPublicPropiedades } from '../services/realestateService';
import type { Propiedad, PropertySearchFilters } from '../types/domain';

export const DEFAULT_SEARCH_FILTERS: PropertySearchFilters = {
  operacion: 'todas',
  tipoInmueble: 'todos',
  departamento: '',
  municipio: '',
  barrio: '',
  precioMin: '',
  precioMax: '',
  habitacionesMin: '',
  banosMin: '',
  areaMin: '',
  areaMax: '',
  orden: 'relevancia',
};

function buildFallbackDemoCatalog(): Propiedad[] {
  return DEMO_PROPIEDADES_TEMPLATE.map((item, idx) => ({
    ...item,
    id: `demo-local-${idx + 1}`,
    asesorId: 'demo-asesor',
    asesorNombre: 'Equipo Nacional Raíz & Patrimonio',
    asesorWhatsapp: '573001234567',
  }));
}

export function usePublicCatalog() {
  const [cloudProperties, setCloudProperties] = useState<Propiedad[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const firebaseReady = isFirebaseConfigured();

  useEffect(() => {
    if (!firebaseReady) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const unsub = subscribeToPublicPropiedades(
      (items) => {
        setCloudProperties(items);
        setIsLoading(false);
      },
      (err) => {
        setError(err.message);
        setIsLoading(false);
      },
    );

    return () => unsub();
  }, [firebaseReady]);

  const isDemoShowcase = !isLoading && cloudProperties.length === 0;

  const catalog = useMemo<Propiedad[]>(() => {
    if (cloudProperties.length > 0) {
      return cloudProperties;
    }
    if (!isLoading) {
      return buildFallbackDemoCatalog();
    }
    return [];
  }, [cloudProperties, isLoading]);

  return {
    catalog,
    cloudCount: cloudProperties.length,
    isDemoShowcase,
    firebaseReady,
    isLoading,
    error,
  };
}

export function filterAndSortProperties(
  items: Propiedad[],
  filters: PropertySearchFilters,
): Propiedad[] {
  const minP = filters.precioMin ? Number(filters.precioMin) : 0;
  const maxP = filters.precioMax ? Number(filters.precioMax) : Infinity;
  const minHab = filters.habitacionesMin ? Number(filters.habitacionesMin) : 0;
  const minBanos = filters.banosMin ? Number(filters.banosMin) : 0;
  const minArea = filters.areaMin ? Number(filters.areaMin) : 0;
  const maxArea = filters.areaMax ? Number(filters.areaMax) : Infinity;
  const barrioQ = filters.barrio.trim().toLowerCase();

  const filtered = items.filter((p) => {
    if (p.estadoComercial !== 'disponible' || !p.publicada) return false;
    if (filters.operacion !== 'todas' && p.operacion !== filters.operacion) {
      return false;
    }
    if (
      filters.tipoInmueble !== 'todos' &&
      p.tipoInmueble !== filters.tipoInmueble
    ) {
      return false;
    }
    if (filters.departamento && p.departamento !== filters.departamento) {
      return false;
    }
    if (filters.municipio && p.municipio !== filters.municipio) {
      return false;
    }
    if (
      barrioQ &&
      !p.barrio.toLowerCase().includes(barrioQ) &&
      !p.titulo.toLowerCase().includes(barrioQ) &&
      !p.codigo.toLowerCase().includes(barrioQ)
    ) {
      return false;
    }
    if (p.precio < minP || p.precio > maxP) return false;
    if (p.habitaciones < minHab) return false;
    if (p.banos < minBanos) return false;
    if (p.areaConstruida < minArea || p.areaConstruida > maxArea) return false;
    return true;
  });

  const sorted = [...filtered];
  if (filters.orden === 'precio_asc') {
    sorted.sort((a, b) => a.precio - b.precio);
  } else if (filters.orden === 'precio_desc') {
    sorted.sort((a, b) => b.precio - a.precio);
  } else if (filters.orden === 'recientes') {
    sorted.sort((a, b) =>
      b.fechaCaptacion.localeCompare(a.fechaCaptacion),
    );
  } else {
    sorted.sort((a, b) => Number(b.destacada) - Number(a.destacada));
  }
  return sorted;
}
