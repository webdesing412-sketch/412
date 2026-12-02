import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'superadmin' | 'asesor' | 'visitante';

export type OperacionTipo = 'venta' | 'arriendo';

export type TipoInmueble =
  | 'Apartamento'
  | 'Casa'
  | 'Casa Campestre'
  | 'Penthouse'
  | 'Oficina'
  | 'Local'
  | 'Lote'
  | 'Finca'
  | 'Bodega';

export type EstadoComercial =
  | 'disponible'
  | 'reservado'
  | 'vendido'
  | 'arrendado'
  | 'suspendido';

export type TipoCliente =
  | 'Comprador'
  | 'Arrendatario'
  | 'Inversionista'
  | 'Propietario';

export type EstadoClienteCRM =
  | 'nuevo'
  | 'contactado'
  | 'interesado'
  | 'visita_programada'
  | 'en_negociacion'
  | 'cerrado'
  | 'descartado';

export type EstadoVisita =
  | 'programada'
  | 'confirmada'
  | 'reprogramada'
  | 'realizada'
  | 'cancelada';

export type EtapaNegociacion =
  | 'oferta'
  | 'revision_documentos'
  | 'promesa_compraventa'
  | 'escrituracion'
  | 'cerrada'
  | 'cancelada';

export type EstadoLiquidacion = 'pendiente' | 'aprobada' | 'liquidada';

export interface TestimonioItem {
  nombre: string;
  ciudad: string;
  texto: string;
}

export interface RedesSociales {
  instagram: string;
  facebook: string;
  linkedin: string;
  youtube: string;
}

export interface EmpresaConfig {
  nombreComercial: string;
  eslogan: string;
  logoUrl: string;
  colorPrimario: string;
  colorSecundario: string;
  telefono: string;
  whatsapp: string;
  correoContacto: string;
  direccionOficina: string;
  redesSociales: RedesSociales;
  textoPresentacion: string;
  politicaPrivacidad: string;
  terminosCondiciones: string;
  mensajeWhatsappDefault: string;
  porcentajeComisionDefault: number;
  porcentajeAsesorDefault: number;
  cloudinaryCloudName: string;
  cloudinaryUploadPreset: string;
  testimonios: TestimonioItem[];
  updatedAt?: Timestamp;
}

export interface UserAccount {
  uid: string;
  email: string;
  nombre: string;
  rol: UserRole;
  activo: boolean;
  telefono: string;
  ciudad: string;
  fotoUrl?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AsesorPublico {
  uid: string;
  nombre: string;
  cargo: string;
  ciudad: string;
  whatsapp: string;
  fotoUrl?: string;
  activo: boolean;
  updatedAt?: Timestamp;
}

export interface ImagenPropiedad {
  url: string;
  storagePath: string;
  orden: number;
  principal: boolean;
}

export interface Propiedad {
  id: string;
  codigo: string;
  slug: string;
  titulo: string;
  tipoInmueble: TipoInmueble;
  operacion: OperacionTipo;
  precio: number;
  departamento: string;
  municipio: string;
  barrio: string;
  direccion: string;
  ubicacionPrivada: boolean;
  latitud: number;
  longitud: number;
  areaConstruida: number;
  areaTerreno: number;
  habitaciones: number;
  banos: number;
  parqueaderos: number;
  estrato: number;
  antiguedad: string;
  administracion: number;
  descripcion: string;
  caracteristicas: string[];
  imagenes: ImagenPropiedad[];
  videoUrl: string;
  asesorId: string;
  asesorNombre: string;
  asesorWhatsapp: string;
  propietarioId: string;
  fechaCaptacion: string;
  estadoComercial: EstadoComercial;
  publicada: boolean;
  destacada: boolean;
  esDemo: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Propietario {
  id: string;
  nombreCompleto: string;
  documento: string;
  telefono: string;
  email: string;
  ciudad: string;
  observaciones: string;
  asesorId: string;
  esDemo: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface InteraccionCRM {
  fechaIso: string;
  usuarioNombre: string;
  nota: string;
}

export interface ClienteCRM {
  id: string;
  nombreCompleto: string;
  telefono: string;
  email: string;
  ciudad: string;
  tipoCliente: TipoCliente;
  propiedadId: string;
  propiedadCodigo: string;
  presupuesto: number;
  operacionDeseada: OperacionTipo;
  asesorId: string;
  fuente: string;
  estado: EstadoClienteCRM;
  observaciones: string;
  historial: InteraccionCRM[];
  esDemo: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ConsultaPublica {
  id: string;
  tipoSolicitud: 'informacion' | 'visita' | 'vender_propiedad';
  nombreCompleto: string;
  telefono: string;
  email: string;
  ciudad: string;
  propiedadId: string;
  propiedadCodigo: string;
  asesorId: string;
  fechaPreferida: string;
  horaPreferida: string;
  mensaje: string;
  aceptoPoliticaDatos: boolean;
  procesada: boolean;
  createdAt?: Timestamp;
}

export interface Visita {
  id: string;
  propiedadId: string;
  propiedadTitulo: string;
  clienteId: string;
  clienteNombre: string;
  asesorId: string;
  fecha: string;
  hora: string;
  direccion: string;
  estado: EstadoVisita;
  observaciones: string;
  resultado: string;
  esDemo: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Negociacion {
  id: string;
  propiedadId: string;
  propiedadCodigo: string;
  propiedadTitulo: string;
  clienteNombre: string;
  asesorId: string;
  operacion: OperacionTipo;
  valorOferta: number;
  etapa: EtapaNegociacion;
  observaciones: string;
  esDemo: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Comision {
  id: string;
  propiedadId: string;
  propiedadCodigo: string;
  asesorId: string;
  asesorNombre: string;
  operacion: OperacionTipo;
  valorNegocio: number;
  porcentajeComision: number;
  valorTotalComision: number;
  porcentajeAsesor: number;
  valorAsesor: number;
  valorInmobiliaria: number;
  fechaCierre: string;
  estadoLiquidacion: EstadoLiquidacion;
  observaciones: string;
  esDemo: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AuditoriaEvento {
  id: string;
  usuarioId: string;
  usuarioNombre: string;
  rol: string;
  accion: string;
  entidad: string;
  entidadId: string;
  detalle: string;
  createdAt?: Timestamp;
}

export interface PropertySearchFilters {
  operacion: 'todas' | OperacionTipo;
  tipoInmueble: 'todos' | TipoInmueble;
  departamento: string;
  municipio: string;
  barrio: string;
  precioMin: string;
  precioMax: string;
  habitacionesMin: string;
  banosMin: string;
  areaMin: string;
  areaMax: string;
  orden: 'relevancia' | 'precio_asc' | 'precio_desc' | 'recientes';
}
