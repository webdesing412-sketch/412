import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type QueryDocumentSnapshot,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { DEFAULT_EMPRESA_CONFIG } from '../data/colombia';
import { DEMO_PROPIEDADES_TEMPLATE } from '../data/demoSeed';
import type {
  AsesorPublico,
  AuditoriaEvento,
  ClienteCRM,
  Comision,
  ConsultaPublica,
  EmpresaConfig,
  EstadoClienteCRM,
  EstadoComercial,
  EstadoLiquidacion,
  EstadoVisita,
  EtapaNegociacion,
  ImagenPropiedad,
  InteraccionCRM,
  Negociacion,
  OperacionTipo,
  Propiedad,
  Propietario,
  TipoCliente,
  TipoInmueble,
  UserAccount,
  UserRole,
  Visita,
} from '../types/domain';
import { OperationType } from '../types/firebase';
import { generatePropertyCode, slugifyProperty } from '../utils/formatters';
import {
  normalizeEmail,
  normalizePhone,
  sanitizeString,
  VALIDATION_LIMITS,
} from '../utils/validation';
import { syncAsesorPublicRecord } from './authService';
import { db, handleFirestoreError } from './firebase';

function toMillis(ts: Timestamp | undefined): number {
  if (!ts || typeof ts.toMillis !== 'function') return Date.now();
  return ts.toMillis();
}

function mapPropiedad(snap: QueryDocumentSnapshot): Propiedad {
  const d = snap.data();
  return {
    id: snap.id,
    codigo: String(d.codigo ?? ''),
    slug: String(d.slug ?? snap.id),
    titulo: String(d.titulo ?? ''),
    tipoInmueble: (d.tipoInmueble as TipoInmueble) ?? 'Apartamento',
    operacion: (d.operacion as OperacionTipo) ?? 'venta',
    precio: Number(d.precio ?? 0),
    departamento: String(d.departamento ?? ''),
    municipio: String(d.municipio ?? ''),
    barrio: String(d.barrio ?? ''),
    direccion: String(d.direccion ?? ''),
    ubicacionPrivada: Boolean(d.ubicacionPrivada ?? false),
    latitud: Number(d.latitud ?? 4.6665),
    longitud: Number(d.longitud ?? -74.0528),
    areaConstruida: Number(d.areaConstruida ?? 0),
    areaTerreno: Number(d.areaTerreno ?? 0),
    habitaciones: Number(d.habitaciones ?? 0),
    banos: Number(d.banos ?? 0),
    parqueaderos: Number(d.parqueaderos ?? 0),
    estrato: Number(d.estrato ?? 0),
    antiguedad: String(d.antiguedad ?? ''),
    administracion: Number(d.administracion ?? 0),
    descripcion: String(d.descripcion ?? ''),
    caracteristicas: Array.isArray(d.caracteristicas)
      ? d.caracteristicas.map((c) => String(c))
      : [],
    imagenes: Array.isArray(d.imagenes)
      ? (d.imagenes as ImagenPropiedad[])
      : [],
    videoUrl: String(d.videoUrl ?? ''),
    asesorId: String(d.asesorId ?? ''),
    asesorNombre: String(d.asesorNombre ?? 'Asesor asignado'),
    asesorWhatsapp: String(d.asesorWhatsapp ?? ''),
    propietarioId: String(d.propietarioId ?? ''),
    fechaCaptacion: String(d.fechaCaptacion ?? ''),
    estadoComercial: (d.estadoComercial as EstadoComercial) ?? 'disponible',
    publicada: Boolean(d.publicada ?? true),
    destacada: Boolean(d.destacada ?? false),
    esDemo: Boolean(d.esDemo ?? false),
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  };
}

// ============================================================================
// 1. Auditoría del Sistema
// ============================================================================
export async function logAuditEvent(params: {
  usuarioId: string;
  usuarioNombre: string;
  rol: string;
  accion: string;
  entidad: string;
  entidadId: string;
  detalle: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'auditoria'), {
      usuarioId: params.usuarioId,
      usuarioNombre: sanitizeString(params.usuarioNombre, 120),
      rol: sanitizeString(params.rol, 30),
      accion: sanitizeString(params.accion, 80),
      entidad: sanitizeString(params.entidad, 60),
      entidadId: sanitizeString(params.entidadId, 128),
      detalle: sanitizeString(params.detalle, 400),
      createdAt: serverTimestamp(),
    });
  } catch {
    // La auditoría no debe interrumpir flujos ya confirmados si el perfil aún sincroniza
  }
}

export function subscribeToAuditoria(
  onData: (events: AuditoriaEvento[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, 'auditoria'),
    (snap) => {
      const items: AuditoriaEvento[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            usuarioId: String(data.usuarioId ?? ''),
            usuarioNombre: String(data.usuarioNombre ?? ''),
            rol: String(data.rol ?? ''),
            accion: String(data.accion ?? ''),
            entidad: String(data.entidad ?? ''),
            entidadId: String(data.entidadId ?? ''),
            detalle: String(data.detalle ?? ''),
            createdAt: data.createdAt,
          };
        })
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'auditoria');
      } catch (e: unknown) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

// ============================================================================
// 2. Configuración Empresarial (/config/empresa)
// ============================================================================
export function subscribeToEmpresaConfig(
  onData: (config: EmpresaConfig) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'config', 'empresa'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_EMPRESA_CONFIG);
        return;
      }
      const d = snap.data();
      onData({
        nombreComercial: String(
          d.nombreComercial ?? DEFAULT_EMPRESA_CONFIG.nombreComercial,
        ),
        eslogan: String(d.eslogan ?? DEFAULT_EMPRESA_CONFIG.eslogan),
        logoUrl: String(d.logoUrl ?? ''),
        colorPrimario: String(
          d.colorPrimario ?? DEFAULT_EMPRESA_CONFIG.colorPrimario,
        ),
        colorSecundario: String(
          d.colorSecundario ?? DEFAULT_EMPRESA_CONFIG.colorSecundario,
        ),
        telefono: String(d.telefono ?? DEFAULT_EMPRESA_CONFIG.telefono),
        whatsapp: String(d.whatsapp ?? DEFAULT_EMPRESA_CONFIG.whatsapp),
        correoContacto: String(
          d.correoContacto ?? DEFAULT_EMPRESA_CONFIG.correoContacto,
        ),
        direccionOficina: String(
          d.direccionOficina ?? DEFAULT_EMPRESA_CONFIG.direccionOficina,
        ),
        redesSociales: {
          instagram: String(
            d.redesSociales?.instagram ??
              DEFAULT_EMPRESA_CONFIG.redesSociales.instagram,
          ),
          facebook: String(
            d.redesSociales?.facebook ??
              DEFAULT_EMPRESA_CONFIG.redesSociales.facebook,
          ),
          linkedin: String(
            d.redesSociales?.linkedin ??
              DEFAULT_EMPRESA_CONFIG.redesSociales.linkedin,
          ),
          youtube: String(
            d.redesSociales?.youtube ??
              DEFAULT_EMPRESA_CONFIG.redesSociales.youtube,
          ),
        },
        textoPresentacion: String(
          d.textoPresentacion ?? DEFAULT_EMPRESA_CONFIG.textoPresentacion,
        ),
        politicaPrivacidad: String(
          d.politicaPrivacidad ?? DEFAULT_EMPRESA_CONFIG.politicaPrivacidad,
        ),
        terminosCondiciones: String(
          d.terminosCondiciones ?? DEFAULT_EMPRESA_CONFIG.terminosCondiciones,
        ),
        mensajeWhatsappDefault: String(
          d.mensajeWhatsappDefault ??
            DEFAULT_EMPRESA_CONFIG.mensajeWhatsappDefault,
        ),
        porcentajeComisionDefault: Number(
          d.porcentajeComisionDefault ??
            DEFAULT_EMPRESA_CONFIG.porcentajeComisionDefault,
        ),
        porcentajeAsesorDefault: Number(
          d.porcentajeAsesorDefault ??
            DEFAULT_EMPRESA_CONFIG.porcentajeAsesorDefault,
        ),
        cloudinaryCloudName: String(d.cloudinaryCloudName ?? ''),
        cloudinaryUploadPreset: String(d.cloudinaryUploadPreset ?? ''),
        testimonios: Array.isArray(d.testimonios)
          ? d.testimonios
          : DEFAULT_EMPRESA_CONFIG.testimonios,
        updatedAt: d.updatedAt,
      });
    },
    () => {
      onData(DEFAULT_EMPRESA_CONFIG);
    },
  );
}

export async function saveEmpresaConfig(
  config: EmpresaConfig,
  actor: { uid: string; nombre: string; rol: string },
): Promise<void> {
  const path = 'config/empresa';
  try {
    await setDoc(doc(db, 'config', 'empresa'), {
      nombreComercial: sanitizeString(config.nombreComercial, 100),
      eslogan: sanitizeString(config.eslogan, 180),
      logoUrl: sanitizeString(config.logoUrl, 512),
      colorPrimario: sanitizeString(config.colorPrimario, 20),
      colorSecundario: sanitizeString(config.colorSecundario, 20),
      telefono: sanitizeString(config.telefono, 40),
      whatsapp: sanitizeString(config.whatsapp, 30),
      correoContacto: sanitizeString(config.correoContacto, 150),
      direccionOficina: sanitizeString(config.direccionOficina, 200),
      redesSociales: config.redesSociales,
      textoPresentacion: sanitizeString(config.textoPresentacion, 1200),
      politicaPrivacidad: sanitizeString(config.politicaPrivacidad, 4000),
      terminosCondiciones: sanitizeString(config.terminosCondiciones, 4000),
      mensajeWhatsappDefault: sanitizeString(config.mensajeWhatsappDefault, 300),
      porcentajeComisionDefault: Number(config.porcentajeComisionDefault),
      porcentajeAsesorDefault: Number(config.porcentajeAsesorDefault),
      cloudinaryCloudName: sanitizeString(config.cloudinaryCloudName ?? '', 120),
      cloudinaryUploadPreset: sanitizeString(
        config.cloudinaryUploadPreset ?? '',
        120,
      ),
      testimonios: config.testimonios.slice(0, 6),
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent({
      usuarioId: actor.uid,
      usuarioNombre: actor.nombre,
      rol: actor.rol,
      accion: 'config_actualizada',
      entidad: 'config',
      entidadId: 'empresa',
      detalle: `Actualización de marca (${config.nombreComercial}) y parámetros generales.`,
    });
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ============================================================================
// 3. Usuarios y Asesores
// ============================================================================
export function subscribeToAsesoresPublicos(
  onData: (asesores: AsesorPublico[]) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, 'asesores_public'),
    (snap) => {
      const list: AsesorPublico[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            uid: String(data.uid ?? d.id),
            nombre: String(data.nombre ?? ''),
            cargo: String(data.cargo ?? 'Asesor inmobiliario'),
            ciudad: String(data.ciudad ?? 'Colombia'),
            whatsapp: String(data.whatsapp ?? ''),
            fotoUrl: typeof data.fotoUrl === 'string' ? data.fotoUrl : undefined,
            activo: Boolean(data.activo ?? true),
            updatedAt: data.updatedAt,
          };
        })
        .filter((a) => a.activo);
      onData(list);
    },
    () => {
      onData([]);
    },
  );
}

export function subscribeToUsers(
  onData: (users: UserAccount[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, 'users'),
    (snap) => {
      const list: UserAccount[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid ?? d.id),
          email: String(data.email ?? ''),
          nombre: String(data.nombre ?? ''),
          rol: (data.rol as UserRole) ?? 'visitante',
          activo: Boolean(data.activo ?? true),
          telefono: String(data.telefono ?? ''),
          ciudad: String(data.ciudad ?? ''),
          fotoUrl: typeof data.fotoUrl === 'string' ? data.fotoUrl : undefined,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      });
      onData(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'users');
      } catch (e: unknown) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export async function updateUserRoleAndStatus(
  targetUser: UserAccount,
  updates: { rol: UserRole; activo: boolean; telefono?: string; ciudad?: string },
  actor: { uid: string; nombre: string; rol: string },
): Promise<void> {
  const path = `users/${targetUser.uid}`;
  try {
    await updateDoc(doc(db, 'users', targetUser.uid), {
      rol: updates.rol,
      activo: updates.activo,
      ...(updates.telefono !== undefined
        ? { telefono: sanitizeString(updates.telefono, 30) }
        : {}),
      ...(updates.ciudad !== undefined
        ? { ciudad: sanitizeString(updates.ciudad, 80) }
        : {}),
      updatedAt: serverTimestamp(),
    });

    if (updates.rol === 'asesor' || updates.rol === 'superadmin') {
      await syncAsesorPublicRecord({
        uid: targetUser.uid,
        nombre: targetUser.nombre,
        cargo:
          updates.rol === 'superadmin'
            ? 'Dirección Nacional'
            : 'Asesor Inmobiliario',
        ciudad: updates.ciudad ?? targetUser.ciudad ?? 'Colombia',
        whatsapp: updates.telefono ?? targetUser.telefono ?? '573001234567',
        fotoUrl: targetUser.fotoUrl,
        activo: updates.activo,
      });
    } else {
      await syncAsesorPublicRecord({
        uid: targetUser.uid,
        nombre: targetUser.nombre,
        cargo: 'Inactivo',
        ciudad: targetUser.ciudad ?? 'Colombia',
        whatsapp: targetUser.telefono ?? '',
        fotoUrl: targetUser.fotoUrl,
        activo: false,
      });
    }

    await logAuditEvent({
      usuarioId: actor.uid,
      usuarioNombre: actor.nombre,
      rol: actor.rol,
      accion: 'usuario_modificado',
      entidad: 'users',
      entidadId: targetUser.uid,
      detalle: `Rol de ${targetUser.nombre} actualizado a ${updates.rol} (${updates.activo ? 'activo' : 'inactivo'}).`,
    });
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function createManualAsesorInvite(
  input: {
    uid: string;
    nombre: string;
    email: string;
    telefono: string;
    ciudad: string;
  },
  actor: { uid: string; nombre: string; rol: string },
): Promise<void> {
  const cleanUid = sanitizeString(input.uid, 128).replace(/[^a-zA-Z0-9_-]/g, '_');
  const path = `users/${cleanUid}`;
  try {
    await setDoc(doc(db, 'users', cleanUid), {
      uid: cleanUid,
      email: sanitizeString(input.email, 254),
      nombre: sanitizeString(input.nombre, 120),
      rol: 'asesor',
      activo: true,
      telefono: sanitizeString(input.telefono, 30),
      ciudad: sanitizeString(input.ciudad, 80),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await syncAsesorPublicRecord({
      uid: cleanUid,
      nombre: input.nombre,
      cargo: 'Asesor Inmobiliario',
      ciudad: input.ciudad,
      whatsapp: input.telefono,
      activo: true,
    });
    await logAuditEvent({
      usuarioId: actor.uid,
      usuarioNombre: actor.nombre,
      rol: actor.rol,
      accion: 'asesor_creado',
      entidad: 'users',
      entidadId: cleanUid,
      detalle: `Registro de asesor ${input.nombre} en ${input.ciudad}.`,
    });
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// ============================================================================
// 4. Propiedades
// ============================================================================
export function subscribeToPublicPropiedades(
  onData: (items: Propiedad[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'propiedades'),
    where('publicada', '==', true),
    where('estadoComercial', '==', 'disponible'),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map(mapPropiedad)
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'propiedades');
      } catch (e: unknown) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export function subscribeToStaffPropiedades(
  user: UserAccount,
  onData: (items: Propiedad[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q =
    user.rol === 'superadmin'
      ? collection(db, 'propiedades')
      : query(
          collection(db, 'propiedades'),
          where('asesorId', '==', user.uid),
        );

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map(mapPropiedad)
        .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'propiedades');
      } catch (e: unknown) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export async function createPropiedad(
  input: Omit<Propiedad, 'id' | 'codigo' | 'slug' | 'createdAt' | 'updatedAt'> & {
    codigo?: string;
  },
  existingCount: number,
  actor: { uid: string; nombre: string; rol: string },
): Promise<string> {
  const codigo = input.codigo?.trim() || generatePropertyCode(existingCount + 1);
  const slug = slugifyProperty(input.titulo, codigo);
  try {
    const ref = await addDoc(collection(db, 'propiedades'), {
      ...input,
      codigo,
      slug,
      titulo: sanitizeString(input.titulo, VALIDATION_LIMITS.tituloMax),
      descripcion: sanitizeString(
        input.descripcion,
        VALIDATION_LIMITS.descripcionMax,
      ),
      caracteristicas: input.caracteristicas.slice(0, 25),
      imagenes: input.imagenes.slice(0, 20),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent({
      usuarioId: actor.uid,
      usuarioNombre: actor.nombre,
      rol: actor.rol,
      accion: 'propiedad_creada',
      entidad: 'propiedades',
      entidadId: ref.id,
      detalle: `Alta de inmueble ${codigo} — ${input.titulo}.`,
    });
    return ref.id;
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.CREATE, 'propiedades');
  }
}

export async function updatePropiedad(
  propiedadId: string,
  input: Partial<Omit<Propiedad, 'id' | 'createdAt' | 'updatedAt'>>,
  actor: { uid: string; nombre: string; rol: string },
): Promise<void> {
  const path = `propiedades/${propiedadId}`;
  try {
    const cleanUpdates: Record<string, unknown> = {
      ...input,
      updatedAt: serverTimestamp(),
    };
    if (input.titulo !== undefined) {
      cleanUpdates.titulo = sanitizeString(
        input.titulo,
        VALIDATION_LIMITS.tituloMax,
      );
      if (input.codigo) {
        cleanUpdates.slug = slugifyProperty(input.titulo, input.codigo);
      }
    }
    if (input.descripcion !== undefined) {
      cleanUpdates.descripcion = sanitizeString(
        input.descripcion,
        VALIDATION_LIMITS.descripcionMax,
      );
    }
    if (input.caracteristicas !== undefined) {
      cleanUpdates.caracteristicas = input.caracteristicas.slice(0, 25);
    }
    if (input.imagenes !== undefined) {
      cleanUpdates.imagenes = input.imagenes.slice(0, 20);
    }
    await updateDoc(doc(db, 'propiedades', propiedadId), cleanUpdates);
    await logAuditEvent({
      usuarioId: actor.uid,
      usuarioNombre: actor.nombre,
      rol: actor.rol,
      accion: 'propiedad_actualizada',
      entidad: 'propiedades',
      entidadId: propiedadId,
      detalle: `Actualización de inmueble ${input.codigo ?? propiedadId}${input.estadoComercial ? ` (estado: ${input.estadoComercial})` : ''}.`,
    });
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePropiedad(
  propiedad: Propiedad,
  actor: { uid: string; nombre: string; rol: string },
): Promise<void> {
  const path = `propiedades/${propiedad.id}`;
  try {
    await deleteDoc(doc(db, 'propiedades', propiedad.id));
    await logAuditEvent({
      usuarioId: actor.uid,
      usuarioNombre: actor.nombre,
      rol: actor.rol,
      accion: 'propiedad_eliminada',
      entidad: 'propiedades',
      entidadId: propiedad.id,
      detalle: `Eliminación de inmueble ${propiedad.codigo} — ${propiedad.titulo}.`,
    });
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ============================================================================
// 5. Propietarios
// ============================================================================
export function subscribeToPropietarios(
  user: UserAccount,
  onData: (items: Propietario[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q =
    user.rol === 'superadmin'
      ? collection(db, 'propietarios')
      : query(
          collection(db, 'propietarios'),
          where('asesorId', '==', user.uid),
        );
  return onSnapshot(
    q,
    (snap) => {
      const items: Propietario[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            nombreCompleto: String(data.nombreCompleto ?? ''),
            documento: String(data.documento ?? ''),
            telefono: String(data.telefono ?? ''),
            email: String(data.email ?? ''),
            ciudad: String(data.ciudad ?? ''),
            observaciones: String(data.observaciones ?? ''),
            asesorId: String(data.asesorId ?? ''),
            esDemo: Boolean(data.esDemo ?? false),
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        })
        .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'propietarios');
      } catch (e: unknown) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export async function savePropietario(
  input: Omit<Propietario, 'id' | 'createdAt' | 'updatedAt'>,
  propietarioId?: string,
): Promise<string> {
  try {
    if (propietarioId) {
      await updateDoc(doc(db, 'propietarios', propietarioId), {
        ...input,
        nombreCompleto: sanitizeString(input.nombreCompleto, 120),
        telefono: sanitizeString(input.telefono, 30),
        email: sanitizeString(input.email, 254),
        observaciones: sanitizeString(input.observaciones, 1000),
        updatedAt: serverTimestamp(),
      });
      return propietarioId;
    }
    const ref = await addDoc(collection(db, 'propietarios'), {
      ...input,
      nombreCompleto: sanitizeString(input.nombreCompleto, 120),
      telefono: sanitizeString(input.telefono, 30),
      email: sanitizeString(input.email, 254),
      observaciones: sanitizeString(input.observaciones, 1000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.WRITE, 'propietarios');
  }
}

export async function deletePropietario(propietarioId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'propietarios', propietarioId));
  } catch (err: unknown) {
    handleFirestoreError(
      err,
      OperationType.DELETE,
      `propietarios/${propietarioId}`,
    );
  }
}

// ============================================================================
// 6. CRM de Clientes & Consultas Públicas
// ============================================================================
export function subscribeToClientesCRM(
  user: UserAccount,
  onData: (items: ClienteCRM[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q =
    user.rol === 'superadmin'
      ? collection(db, 'clientes')
      : query(collection(db, 'clientes'), where('asesorId', '==', user.uid));

  return onSnapshot(
    q,
    (snap) => {
      const items: ClienteCRM[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            nombreCompleto: String(data.nombreCompleto ?? ''),
            telefono: String(data.telefono ?? ''),
            email: String(data.email ?? ''),
            ciudad: String(data.ciudad ?? ''),
            tipoCliente: (data.tipoCliente as TipoCliente) ?? 'Comprador',
            propiedadId: String(data.propiedadId ?? ''),
            propiedadCodigo: String(data.propiedadCodigo ?? ''),
            presupuesto: Number(data.presupuesto ?? 0),
            operacionDeseada: (data.operacionDeseada as OperacionTipo) ?? 'venta',
            asesorId: String(data.asesorId ?? ''),
            fuente: String(data.fuente ?? 'Portal web'),
            estado: (data.estado as EstadoClienteCRM) ?? 'nuevo',
            observaciones: String(data.observaciones ?? ''),
            historial: Array.isArray(data.historial)
              ? (data.historial as InteraccionCRM[])
              : [],
            esDemo: Boolean(data.esDemo ?? false),
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        })
        .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'clientes');
      } catch (e: unknown) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export function findDuplicateCliente(
  existingClientes: ClienteCRM[],
  telefono: string,
  email: string,
  ignoreId?: string,
): ClienteCRM | null {
  const normPhone = normalizePhone(telefono);
  const normMail = normalizeEmail(email);
  return (
    existingClientes.find((c) => {
      if (ignoreId && c.id === ignoreId) return false;
      const matchPhone =
        normPhone.length >= 7 && normalizePhone(c.telefono) === normPhone;
      const matchEmail =
        normMail.length > 0 && normalizeEmail(c.email) === normMail;
      return matchPhone || matchEmail;
    }) ?? null
  );
}

export async function createClienteCRM(
  input: Omit<ClienteCRM, 'id' | 'createdAt' | 'updatedAt'>,
  actor: { uid: string; nombre: string; rol: string },
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'clientes'), {
      ...input,
      nombreCompleto: sanitizeString(input.nombreCompleto, 120),
      telefono: sanitizeString(input.telefono, 30),
      email: sanitizeString(input.email, 254),
      observaciones: sanitizeString(input.observaciones, 1500),
      historial: input.historial.slice(0, 50),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent({
      usuarioId: actor.uid,
      usuarioNombre: actor.nombre,
      rol: actor.rol,
      accion: 'cliente_creado',
      entidad: 'clientes',
      entidadId: ref.id,
      detalle: `Registro de cliente potencial ${input.nombreCompleto} (${input.tipoCliente}).`,
    });
    return ref.id;
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.CREATE, 'clientes');
  }
}

export async function updateClienteCRM(
  clienteId: string,
  input: Partial<Omit<ClienteCRM, 'id' | 'createdAt' | 'updatedAt'>>,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'clientes', clienteId), {
      ...input,
      ...(input.historial ? { historial: input.historial.slice(0, 50) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.UPDATE, `clientes/${clienteId}`);
  }
}

export async function deleteClienteCRM(clienteId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'clientes', clienteId));
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.DELETE, `clientes/${clienteId}`);
  }
}

export async function submitConsultaPublica(
  input: Omit<ConsultaPublica, 'id' | 'procesada' | 'createdAt'>,
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'consultas_publicas'), {
      ...input,
      nombreCompleto: sanitizeString(input.nombreCompleto, 120),
      telefono: sanitizeString(input.telefono, 30),
      email: sanitizeString(input.email, 254),
      ciudad: sanitizeString(input.ciudad, 80),
      mensaje: sanitizeString(input.mensaje, 1000),
      procesada: false,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.CREATE, 'consultas_publicas');
  }
}

export function subscribeToConsultasPublicas(
  user: UserAccount,
  onData: (items: ConsultaPublica[]) => void,
): Unsubscribe {
  const q =
    user.rol === 'superadmin'
      ? collection(db, 'consultas_publicas')
      : query(
          collection(db, 'consultas_publicas'),
          where('asesorId', '==', user.uid),
        );
  return onSnapshot(
    q,
    (snap) => {
      const items: ConsultaPublica[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            tipoSolicitud:
              (data.tipoSolicitud as ConsultaPublica['tipoSolicitud']) ??
              'informacion',
            nombreCompleto: String(data.nombreCompleto ?? ''),
            telefono: String(data.telefono ?? ''),
            email: String(data.email ?? ''),
            ciudad: String(data.ciudad ?? ''),
            propiedadId: String(data.propiedadId ?? ''),
            propiedadCodigo: String(data.propiedadCodigo ?? ''),
            asesorId: String(data.asesorId ?? ''),
            fechaPreferida: String(data.fechaPreferida ?? ''),
            horaPreferida: String(data.horaPreferida ?? ''),
            mensaje: String(data.mensaje ?? ''),
            aceptoPoliticaDatos: Boolean(data.aceptoPoliticaDatos ?? true),
            procesada: Boolean(data.procesada ?? false),
            createdAt: data.createdAt,
          };
        })
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(items);
    },
    () => {
      onData([]);
    },
  );
}

export async function markConsultaProcesada(consultaId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'consultas_publicas', consultaId), {
      procesada: true,
    });
  } catch (err: unknown) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `consultas_publicas/${consultaId}`,
    );
  }
}

// ============================================================================
// 7. Visitas
// ============================================================================
export function subscribeToVisitas(
  user: UserAccount,
  onData: (items: Visita[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q =
    user.rol === 'superadmin'
      ? collection(db, 'visitas')
      : query(collection(db, 'visitas'), where('asesorId', '==', user.uid));
  return onSnapshot(
    q,
    (snap) => {
      const items: Visita[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            propiedadId: String(data.propiedadId ?? ''),
            propiedadTitulo: String(data.propiedadTitulo ?? ''),
            clienteId: String(data.clienteId ?? ''),
            clienteNombre: String(data.clienteNombre ?? ''),
            asesorId: String(data.asesorId ?? ''),
            fecha: String(data.fecha ?? ''),
            hora: String(data.hora ?? ''),
            direccion: String(data.direccion ?? ''),
            estado: (data.estado as EstadoVisita) ?? 'programada',
            observaciones: String(data.observaciones ?? ''),
            resultado: String(data.resultado ?? ''),
            esDemo: Boolean(data.esDemo ?? false),
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        })
        .sort((a, b) => a.fecha.localeCompare(b.fecha));
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'visitas');
      } catch (e: unknown) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export async function createVisita(
  input: Omit<Visita, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'visitas'), {
      ...input,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.CREATE, 'visitas');
  }
}

export async function updateVisita(
  visitaId: string,
  input: Partial<Omit<Visita, 'id' | 'createdAt' | 'updatedAt'>>,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'visitas', visitaId), {
      ...input,
      updatedAt: serverTimestamp(),
    });
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.UPDATE, `visitas/${visitaId}`);
  }
}

export async function deleteVisita(visitaId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'visitas', visitaId));
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.DELETE, `visitas/${visitaId}`);
  }
}

// ============================================================================
// 8. Negociaciones & Comisiones
// ============================================================================
export function subscribeToNegociaciones(
  user: UserAccount,
  onData: (items: Negociacion[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q =
    user.rol === 'superadmin'
      ? collection(db, 'negociaciones')
      : query(
          collection(db, 'negociaciones'),
          where('asesorId', '==', user.uid),
        );
  return onSnapshot(
    q,
    (snap) => {
      const items: Negociacion[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            propiedadId: String(data.propiedadId ?? ''),
            propiedadCodigo: String(data.propiedadCodigo ?? ''),
            propiedadTitulo: String(data.propiedadTitulo ?? ''),
            clienteNombre: String(data.clienteNombre ?? ''),
            asesorId: String(data.asesorId ?? ''),
            operacion: (data.operacion as OperacionTipo) ?? 'venta',
            valorOferta: Number(data.valorOferta ?? 0),
            etapa: (data.etapa as EtapaNegociacion) ?? 'oferta',
            observaciones: String(data.observaciones ?? ''),
            esDemo: Boolean(data.esDemo ?? false),
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        })
        .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'negociaciones');
      } catch (e: unknown) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export async function createNegociacion(
  input: Omit<Negociacion, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'negociaciones'), {
      ...input,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.CREATE, 'negociaciones');
  }
}

export async function updateNegociacion(
  negociacionId: string,
  input: Partial<Omit<Negociacion, 'id' | 'createdAt' | 'updatedAt'>>,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'negociaciones', negociacionId), {
      ...input,
      updatedAt: serverTimestamp(),
    });
  } catch (err: unknown) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `negociaciones/${negociacionId}`,
    );
  }
}

export function subscribeToComisiones(
  user: UserAccount,
  onData: (items: Comision[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q =
    user.rol === 'superadmin'
      ? collection(db, 'comisiones')
      : query(collection(db, 'comisiones'), where('asesorId', '==', user.uid));
  return onSnapshot(
    q,
    (snap) => {
      const items: Comision[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            propiedadId: String(data.propiedadId ?? ''),
            propiedadCodigo: String(data.propiedadCodigo ?? ''),
            asesorId: String(data.asesorId ?? ''),
            asesorNombre: String(data.asesorNombre ?? ''),
            operacion: (data.operacion as OperacionTipo) ?? 'venta',
            valorNegocio: Number(data.valorNegocio ?? 0),
            porcentajeComision: Number(data.porcentajeComision ?? 0),
            valorTotalComision: Number(data.valorTotalComision ?? 0),
            porcentajeAsesor: Number(data.porcentajeAsesor ?? 0),
            valorAsesor: Number(data.valorAsesor ?? 0),
            valorInmobiliaria: Number(data.valorInmobiliaria ?? 0),
            fechaCierre: String(data.fechaCierre ?? ''),
            estadoLiquidacion:
              (data.estadoLiquidacion as EstadoLiquidacion) ?? 'pendiente',
            observaciones: String(data.observaciones ?? ''),
            esDemo: Boolean(data.esDemo ?? false),
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        })
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'comisiones');
      } catch (e: unknown) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export async function createComision(
  input: Omit<Comision, 'id' | 'createdAt' | 'updatedAt'>,
  actor: { uid: string; nombre: string; rol: string },
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'comisiones'), {
      ...input,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent({
      usuarioId: actor.uid,
      usuarioNombre: actor.nombre,
      rol: actor.rol,
      accion: 'comision_registrada',
      entidad: 'comisiones',
      entidadId: ref.id,
      detalle: `Comisión registrada para ${input.propiedadCodigo} (${input.asesorNombre}).`,
    });
    return ref.id;
  } catch (err: unknown) {
    handleFirestoreError(err, OperationType.CREATE, 'comisiones');
  }
}

export async function updateComisionEstado(
  comisionId: string,
  estadoLiquidacion: EstadoLiquidacion,
  actor: { uid: string; nombre: string; rol: string },
): Promise<void> {
  try {
    await updateDoc(doc(db, 'comisiones', comisionId), {
      estadoLiquidacion,
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent({
      usuarioId: actor.uid,
      usuarioNombre: actor.nombre,
      rol: actor.rol,
      accion: 'comision_liquidada',
      entidad: 'comisiones',
      entidadId: comisionId,
      detalle: `Comisión ${comisionId} marcada como ${estadoLiquidacion}.`,
    });
  } catch (err: unknown) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `comisiones/${comisionId}`,
    );
  }
}

// ============================================================================
// 9. Demo Data Seeder & Cleaner (claramente identificados con esDemo: true)
// ============================================================================
export async function seedDemoDataToFirestore(actor: {
  uid: string;
  nombre: string;
  whatsapp: string;
  rol: string;
}): Promise<void> {
  const batch = writeBatch(db);
  const createdPropIds: string[] = [];

  for (const tpl of DEMO_PROPIEDADES_TEMPLATE) {
    const propRef = doc(collection(db, 'propiedades'));
    createdPropIds.push(propRef.id);
    batch.set(propRef, {
      ...tpl,
      asesorId: actor.uid,
      asesorNombre: actor.nombre,
      asesorWhatsapp: actor.whatsapp || '573001234567',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const ownerRef = doc(collection(db, 'propietarios'));
  batch.set(ownerRef, {
    nombreCompleto: 'Carlos Eduardo Mejía (Demo)',
    documento: 'CC 71.789.456',
    telefono: '3104567890',
    email: 'cmejia.demo@correo.co',
    ciudad: 'Medellín',
    observaciones: 'Propietario de demostración para pruebas iniciales.',
    asesorId: actor.uid,
    esDemo: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const lead1 = doc(collection(db, 'clientes'));
  batch.set(lead1, {
    nombreCompleto: 'Valentina Montoya (Demo)',
    telefono: '3157891234',
    email: 'vmontoya.demo@correo.co',
    ciudad: 'Bogotá D.C.',
    tipoCliente: 'Comprador',
    propiedadId: createdPropIds[1] ?? '',
    propiedadCodigo: 'CJ-00002',
    presupuesto: 2000000000,
    operacionDeseada: 'venta',
    asesorId: actor.uid,
    fuente: 'Portal web (Demo)',
    estado: 'interesado',
    observaciones: 'Solicita revisión de estudio de títulos y parqueaderos.',
    historial: [
      {
        fechaIso: new Date().toISOString(),
        usuarioNombre: actor.nombre,
        nota: 'Registro inicial de demostración en CRM.',
      },
    ],
    esDemo: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const lead2 = doc(collection(db, 'clientes'));
  batch.set(lead2, {
    nombreCompleto: 'Andrés Felipe Ospina (Demo)',
    telefono: '3209876543',
    email: 'aospina.demo@correo.co',
    ciudad: 'Medellín',
    tipoCliente: 'Inversionista',
    propiedadId: createdPropIds[0] ?? '',
    propiedadCodigo: 'CJ-00001',
    presupuesto: 2900000000,
    operacionDeseada: 'venta',
    asesorId: actor.uid,
    fuente: 'WhatsApp (Demo)',
    estado: 'visita_programada',
    observaciones: 'Busca residencia familiar en Las Palmas o Llanogrande.',
    historial: [],
    esDemo: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const visitaRef = doc(collection(db, 'visitas'));
  batch.set(visitaRef, {
    propiedadId: createdPropIds[0] ?? 'demo_prop',
    propiedadTitulo: DEMO_PROPIEDADES_TEMPLATE[0].titulo,
    clienteId: lead2.id,
    clienteNombre: 'Andrés Felipe Ospina (Demo)',
    asesorId: actor.uid,
    fecha: '2026-12-08',
    hora: '10:30',
    direccion: 'Vía Las Palmas Km 7 (Demo)',
    estado: 'confirmada',
    observaciones: 'Visita presencial coordinada con portería.',
    resultado: '',
    esDemo: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const negRef = doc(collection(db, 'negociaciones'));
  batch.set(negRef, {
    propiedadId: createdPropIds[1] ?? 'demo_prop',
    propiedadCodigo: 'CJ-00002',
    propiedadTitulo: DEMO_PROPIEDADES_TEMPLATE[1].titulo,
    clienteNombre: 'Valentina Montoya (Demo)',
    asesorId: actor.uid,
    operacion: 'venta',
    valorOferta: 1880000000,
    etapa: 'revision_documentos',
    observaciones: 'Oferta radicada sujeta a revisión de certificado de tradición.',
    esDemo: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const comRef = doc(collection(db, 'comisiones'));
  batch.set(comRef, {
    propiedadId: createdPropIds[2] ?? 'demo_prop',
    propiedadCodigo: 'CJ-00003',
    asesorId: actor.uid,
    asesorNombre: actor.nombre,
    operacion: 'venta',
    valorNegocio: 3150000000,
    porcentajeComision: 3,
    valorTotalComision: 94500000,
    porcentajeAsesor: 50,
    valorAsesor: 47250000,
    valorInmobiliaria: 47250000,
    fechaCierre: '2026-11-30',
    estadoLiquidacion: 'aprobada',
    observaciones: 'Registro de demostración de cálculo automático de comisión.',
    esDemo: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await batch.commit();
  await logAuditEvent({
    usuarioId: actor.uid,
    usuarioNombre: actor.nombre,
    rol: actor.rol,
    accion: 'demo_cargada',
    entidad: 'sistema',
    entidadId: 'demo',
    detalle: 'Carga inicial de datos de demostración colombianos en Firestore.',
  });
}

export async function clearDemoDataFromFirestore(actor: {
  uid: string;
  nombre: string;
  rol: string;
}): Promise<void> {
  const collections = [
    'propiedades',
    'propietarios',
    'clientes',
    'visitas',
    'negociaciones',
    'comisiones',
  ] as const;

  const batch = writeBatch(db);
  for (const colName of collections) {
    const snap = await getDocs(
      query(collection(db, colName), where('esDemo', '==', true)),
    );
    snap.docs.forEach((d) => batch.delete(d.ref));
  }
  await batch.commit();
  await logAuditEvent({
    usuarioId: actor.uid,
    usuarioNombre: actor.nombre,
    rol: actor.rol,
    accion: 'demo_limpiada',
    entidad: 'sistema',
    entidadId: 'demo',
    detalle: 'Eliminación completa de registros marcados como demostración.',
  });
}
