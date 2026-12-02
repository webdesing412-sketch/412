export interface SecurityAuditCase {
  id: string;
  title: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
}

export const REAL_ESTATE_SECURITY_CASES: SecurityAuditCase[] = [
  { id: 'RE-01', title: 'Visitante intenta auto-asignarse rol superadmin', collection: 'users/uid_x', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'RE-02', title: 'Asesor intenta leer clientes de otro asesor', collection: 'clientes', operation: 'list', expected: 'PERMISSION_DENIED' },
  { id: 'RE-03', title: 'Asesor intenta modificar configuración empresarial', collection: 'config/empresa', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 'RE-04', title: 'Visitante intenta listar propiedades vendidas o reservadas', collection: 'propiedades', operation: 'list', expected: 'PERMISSION_DENIED' },
  { id: 'RE-05', title: 'Asesor intenta liquidar su propia comisión', collection: 'comisiones/c1', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 'RE-06', title: 'Asesor intenta leer propietarios de otro asesor', collection: 'propietarios', operation: 'list', expected: 'PERMISSION_DENIED' },
  { id: 'RE-07', title: 'Modificación de bitácora de auditoría existente', collection: 'auditoria/e1', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 'RE-08', title: 'Consulta pública sin aceptación de Ley 1581 de 2012', collection: 'consultas_publicas/q1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'RE-09', title: 'Mutación de negociación cerrada', collection: 'negociaciones/n1', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 'RE-10', title: 'Asesor intenta editar inmueble asignado a otro asesor', collection: 'propiedades/p_other', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 'RE-11', title: 'Inyección de precio negativo en inmueble', collection: 'propiedades/p_neg', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'RE-12', title: 'Lectura no autorizada de visitas ajenas', collection: 'visitas', operation: 'list', expected: 'PERMISSION_DENIED' },
];
