# Especificación de Seguridad Inmobiliaria (RBAC + Ley 1581 de 2012)

## 1. Roles y Privilegios
- **superadmin** (arranque verificado con `webdesing412@gmail.com` o asignado en `/users/{uid}`): Control total de configuración empresarial, usuarios, propiedades, clientes, propietarios, visitas, negociaciones, comisiones y auditoría.
- **asesor** (`rol == 'asesor' && activo == true`): Puede crear/editar sus propias propiedades, propietarios, clientes CRM, visitas y negociaciones (`asesorId == request.auth.uid`), ver sus propias comisiones, y leer sus consultas asignadas. Bloqueado de registros privados de otros asesores.
- **visitante**: Acceso público de lectura únicamente a `/config/empresa`, `/asesores_public`, y propiedades con `publicada == true && estadoComercial == 'disponible'`. Puede enviar solicitudes en `/consultas_publicas` aceptando la política de tratamiento de datos (Ley 1581 de 2012).

## 2. Invariantes de Seguridad
1. **Aislamiento de Asesores**: Ningún asesor puede leer, listar, editar ni eliminar clientes, propietarios, visitas, negociaciones ni comisiones cuyo `asesorId != request.auth.uid`.
2. **Prevención de Auto-Promoción de Rol**: En `/users/{userId}`, un usuario estándar al registrarse solo puede crear `rol == 'visitante'` (excepto el correo bootstrap `webdesing412@gmail.com` verificado). Nadie excepto `superadmin` puede modificar `rol` o `activo`.
3. **Ocultamiento de Inmuebles No Disponibles**: En consultas públicas (`list`), únicamente se devuelven propiedades con `publicada == true && estadoComercial == 'disponible'`.
4. **Control Administrativo de Liquidaciones**: Solo `superadmin` puede crear, modificar o liquidar registros en `/comisiones`.
5. **Integridad Temporal y Esquema Estricto**: `createdAt` y `updatedAt` validados con `request.time` y listas de campos permitidos (`hasOnly`).
