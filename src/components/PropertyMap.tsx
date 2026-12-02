import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Propiedad } from '../types/domain';
import { formatCOP } from '../utils/formatters';

interface PropertyMapProps {
  mode: 'single' | 'catalog' | 'picker';
  propiedades?: Propiedad[];
  center?: { lat: number; lng: number };
  ubicacionPrivada?: boolean;
  onPickCoords?: (lat: number, lng: number) => void;
  onSelectProperty?: (slug: string) => void;
  heightClassName?: string;
}

export function PropertyMap({
  mode,
  propiedades = [],
  center = { lat: 4.6665, lng: -74.0528 },
  ubicacionPrivada = false,
  onPickCoords,
  onSelectProperty,
  heightClassName = 'h-80',
}: PropertyMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialZoom =
      mode === 'catalog' ? 6 : ubicacionPrivada ? 13 : 15;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: initialZoom,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (mode === 'single') {
      map.setView([center.lat, center.lng], ubicacionPrivada ? 13 : 15);
      if (ubicacionPrivada) {
        L.circle([center.lat, center.lng], {
          radius: 750,
          color: '#1B4332',
          fillColor: '#1B4332',
          fillOpacity: 0.16,
          weight: 2,
        })
          .bindPopup('Zona aproximada (dirección exacta protegida)')
          .addTo(group);
      } else {
        L.circleMarker([center.lat, center.lng], {
          radius: 9,
          color: '#FFFFFF',
          weight: 3,
          fillColor: '#1B4332',
          fillOpacity: 1,
        })
          .bindPopup('Ubicación referenciada del inmueble')
          .addTo(group);
      }
    } else if (mode === 'picker') {
      map.setView([center.lat, center.lng], 13);
      L.circleMarker([center.lat, center.lng], {
        radius: 9,
        color: '#FFFFFF',
        weight: 3,
        fillColor: '#9A3412',
        fillOpacity: 1,
      })
        .bindPopup(
          `Lat: ${center.lat.toFixed(5)} · Lng: ${center.lng.toFixed(5)}`,
        )
        .addTo(group);

      const handleClick = (e: L.LeafletMouseEvent) => {
        if (onPickCoords) {
          onPickCoords(
            Number(e.latlng.lat.toFixed(6)),
            Number(e.latlng.lng.toFixed(6)),
          );
        }
      };
      map.on('click', handleClick);
      return () => {
        map.off('click', handleClick);
      };
    } else if (mode === 'catalog') {
      const validProps = propiedades.filter(
        (p) => Number.isFinite(p.latitud) && Number.isFinite(p.longitud),
      );
      if (validProps.length > 0) {
        const bounds = L.latLngBounds(
          validProps.map((p) => [p.latitud, p.longitud] as [number, number]),
        );
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 12 });
      }

      validProps.forEach((prop) => {
        const marker = L.circleMarker([prop.latitud, prop.longitud], {
          radius: 8,
          color: '#FFFFFF',
          weight: 2,
          fillColor: prop.operacion === 'venta' ? '#1B4332' : '#9A3412',
          fillOpacity: 0.95,
        });

        const wrapper = document.createElement('div');
        wrapper.className = 'text-xs space-y-1 min-w-[180px]';
        const titleEl = document.createElement('p');
        titleEl.className = 'font-semibold text-stone-900';
        titleEl.textContent = `${prop.codigo} · ${prop.municipio}`;
        const priceEl = document.createElement('p');
        priceEl.className = 'font-mono font-semibold text-emerald-900';
        priceEl.textContent = formatCOP(prop.precio);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className =
          'mt-1 text-xs font-medium text-emerald-800 underline cursor-pointer';
        btn.textContent = 'Ver ficha completa';
        btn.addEventListener('click', () => {
          if (onSelectProperty) onSelectProperty(prop.slug);
        });
        wrapper.appendChild(titleEl);
        wrapper.appendChild(priceEl);
        wrapper.appendChild(btn);

        marker.bindPopup(wrapper).addTo(group);
      });
    }
  }, [mode, center.lat, center.lng, ubicacionPrivada, propiedades, onPickCoords, onSelectProperty]);

  return (
    <div
      className={`w-full ${heightClassName} rounded-xl overflow-hidden border border-stone-200 bg-stone-100 relative z-0`}
    >
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
