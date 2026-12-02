import type { Timestamp } from 'firebase/firestore';
import type {
  EstadoClienteCRM,
  EstadoComercial,
  EstadoLiquidacion,
  EstadoVisita,
  EtapaNegociacion,
  OperacionTipo,
  UserRole,
} from '../types/domain';

export function formatCOP(value: number): string {
  const formatted = new Intl.NumberFormat('es-CO', {
    maximumFractionDigits: 0,
  }).format(Math.round(value || 0));
  return `$ ${formatted} COP`;
}

export function formatArea(area: number): string {
  return `${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 }).format(area || 0)} m²`;
}

export function formatTimestampEs(ts: Timestamp | undefined | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Reciente';
  return new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(ts.toDate());
}

export function formatDateTimeIsoEs(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function generatePropertyCode(nextSequence: number): string {
  const padded = String(Math.max(1, nextSequence)).padStart(5, '0');
  return `CJ-${padded}`;
}

export function slugifyProperty(titulo: string, codigo: string): string {
  const base = titulo
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
  const codePart = codigo.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  return `${base || 'inmueble'}-${codePart}`;
}

export function buildWhatsAppUrl(
  rawPhone: string,
  codigo: string,
  propertyUrl: string,
  template?: string,
): string {
  const digits = rawPhone.replace(/\D/g, '');
  const phone = digits.startsWith('57') ? digits : `57${digits || '3001234567'}`;
  const baseMsg = (
    template && template.trim().length > 0
      ? template
      : 'Hola, estoy interesado en la propiedad con código {codigo}. Quisiera recibir más información.'
  ).replace('{codigo}', codigo);
  const fullText = `${baseMsg} ${propertyUrl}`.trim();
  return `https://wa.me/${phone}?text=${encodeURIComponent(fullText)}`;
}

export function getOperacionLabel(op: OperacionTipo): string {
  return op === 'venta' ? 'Venta' : 'Arriendo';
}

export function getEstadoComercialLabel(estado: EstadoComercial): string {
  const labels: Record<EstadoComercial, string> = {
    disponible: 'Disponible',
    reservado: 'Reservado',
    vendido: 'Vendido',
    arrendado: 'Arrendado',
    suspendido: 'Suspendido',
  };
  return labels[estado];
}

export function getEstadoClienteLabel(estado: EstadoClienteCRM): string {
  const labels: Record<EstadoClienteCRM, string> = {
    nuevo: 'Nuevo',
    contactado: 'Contactado',
    interesado: 'Interesado',
    visita_programada: 'Visita programada',
    en_negociacion: 'En negociación',
    cerrado: 'Cerrado',
    descartado: 'Descartado',
  };
  return labels[estado];
}

export function getEstadoVisitaLabel(estado: EstadoVisita): string {
  const labels: Record<EstadoVisita, string> = {
    programada: 'Programada',
    confirmada: 'Confirmada',
    reprogramada: 'Reprogramada',
    realizada: 'Realizada',
    cancelada: 'Cancelada',
  };
  return labels[estado];
}

export function getEtapaNegociacionLabel(etapa: EtapaNegociacion): string {
  const labels: Record<EtapaNegociacion, string> = {
    oferta: 'Oferta inicial',
    revision_documentos: 'Estudio de títulos',
    promesa_compraventa: 'Promesa / Contrato',
    escrituracion: 'Escrituración',
    cerrada: 'Cerrada',
    cancelada: 'Cancelada',
  };
  return labels[etapa];
}

export function getEstadoLiquidacionLabel(estado: EstadoLiquidacion): string {
  const labels: Record<EstadoLiquidacion, string> = {
    pendiente: 'Pendiente',
    aprobada: 'Aprobada',
    liquidada: 'Liquidada',
  };
  return labels[estado];
}

export function getRoleLabel(rol: UserRole): string {
  const labels: Record<UserRole, string> = {
    superadmin: 'Superadministrador',
    asesor: 'Asesor inmobiliario',
    visitante: 'Visitante',
  };
  return labels[rol];
}
