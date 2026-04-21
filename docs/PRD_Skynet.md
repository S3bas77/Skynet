SkyNet — PRD Optimizado para Spec Kit
1. Resumen del producto
SkyNet es una plataforma web administrativa para la gestión centralizada de usuarios y grupos del servidor universitario, además de la visualización del estado general del servidor.
El sistema reemplaza al sistema heredado “UPB Root”, originalmente desarrollado en PHP, cuyo acceso estaba restringido al campus universitario o a conexión VPN. La nueva versión debe funcionar de forma remota, mediante navegador web, sin requerir acceso al campus ni VPN.  
SkyNet tendrá dos componentes principales:
Frontend web para interacción de usuarios.
Backend API para lógica de negocio, control de acceso, auditoría e integración con métricas del servidor.
El objetivo del proyecto es construir una primera versión funcional, clara y mantenible, enfocada en las operaciones más importantes del sistema heredado antes de considerar extensiones secundarias.  

2. Objetivo del sistema
Construir una plataforma web remota que permita:
Autenticación segura de usuarios.
Gestión de usuarios del servidor desde una interfaz centralizada.
Gestión de grupos y membresías.
Visualización de métricas básicas del servidor en un dashboard.
Registro de acciones relevantes mediante logs de auditoría.
Detección de inactividad de cuentas bajo reglas predefinidas.

3. Problema que resuelve
El sistema actual presenta estos problemas:
Solo puede usarse desde el campus o mediante VPN.
Tiene una interfaz antigua y poco mantenible.
Usa un modelo de permisos numéricos poco claro.
No ofrece una experiencia moderna, clara y fácil de extender.
La administración de usuarios, grupos y monitoreo del servidor está acoplada a una solución heredada difícil de evolucionar.  
SkyNet resuelve esto mediante un sistema web remoto, con roles claros, flujo moderno y una arquitectura preparada para mantenimiento incremental.

4. Alcance del MVP
4.1 Incluye
La primera versión funcional del sistema incluye:
Plataforma web completa: frontend + backend.
Login y logout.
Protección de rutas por autenticación.
Control de acceso por roles.
CRUD de usuarios.
Bloqueo y desbloqueo de usuarios.
Reseteo de contraseña.
Gestión de grupos.
Gestión de membresías de grupos.
Dashboard con métricas básicas del servidor.
Logs de auditoría con filtros.
Soporte para detección de inactividad.
Acceso remoto sin VPN.
Soporte para “usuario grupal”.
4.2 No incluye
Esta versión no incluye:
Monitoreo avanzado en tiempo real.
Ejecución libre o arbitraria de comandos sobre el servidor.
Automatización completa de DevOps.
Sistema complejo de tickets.
Integraciones pesadas con plataformas externas.
Arquitectura distribuida o de microservicios.
App móvil.
Gestión de archivos de usuario.
Provisionamiento directo de infraestructura.

5. Definiciones y glosario
Esta sección existe para eliminar ambigüedad.
5.1 Usuario activo
Usuario cuyo estado en base de datos es active.
5.2 Usuario bloqueado
Usuario cuyo estado es blocked. No puede iniciar sesión hasta ser desbloqueado por un administrador autorizado.
5.3 Usuario desactivado
Usuario cuyo estado es deactivated debido a inactividad mayor a 90 días. No puede iniciar sesión hasta ser reactivado por un administrador.
5.4 Usuario candidato a eliminación
Usuario cuyo estado es pending_deletion. Esto ocurre cuando una cuenta ya desactivada supera 180 días adicionales sin reactivación. Este estado no elimina automáticamente la cuenta; solo la marca para revisión administrativa.
5.5 Usuario grupal
Cuenta especial asociada a un equipo de estudiantes. Representa una identidad compartida para fines académicos o de despliegue. Debe estar vinculada a un grupo y puede asociarse a múltiples miembros.
5.6 Dashboard
Pantalla principal del sistema que resume métricas del servidor y datos agregados del sistema.
5.7 Snapshot del servidor
Conjunto de métricas capturadas en un momento específico. No implica monitoreo en tiempo real continuo.
5.8 Acción crítica
Operación que modifica estado o seguridad del sistema. Para este proyecto, son acciones críticas:
crear usuario
editar usuario
resetear contraseña
bloquear usuario
desbloquear usuario
eliminar usuario
crear grupo
editar grupo
eliminar grupo
cambiar membresías
cambiar rol
reactivar cuenta
transición de estado por inactividad
5.9 Auditoría / log
Registro persistente de una acción relevante del sistema, con actor, acción, objetivo y fecha/hora.
5.10 Acceso remoto
Uso del sistema desde navegador web fuera del campus, sin requerir VPN.
5.11 Estado del servidor
Valor de resumen con uno de estos posibles estados:
healthy
degraded
offline

6. Usuarios del sistema
El sistema tendrá tres tipos de usuarios:
6.1 Administrador
Usuario con acceso completo a funciones administrativas del sistema.
6.2 Docente
Usuario con acceso parcial a funciones administrativas, limitado por reglas de negocio definidas en este documento.
6.3 Estudiante
Usuario con acceso restringido únicamente a su propia cuenta/perfil.

7. Matriz de permisos (RBAC)
Esta tabla define exactamente qué puede hacer cada rol.
Acción
Administrador
Docente
Estudiante
Iniciar sesión
Sí
Sí
Sí
Cerrar sesión
Sí
Sí
Sí
Ver dashboard
Sí
Sí
No
Ver métricas del servidor
Sí
Sí
No
Ver lista de usuarios
Sí
Sí
No
Ver detalle de usuario
Sí
Sí
Solo su propia cuenta
Crear usuario
Sí
Sí
No
Editar usuario
Sí
Sí, excepto administradores
Solo su propia cuenta, campos limitados
Resetear contraseña de otros
Sí
No
No
Cambiar su propia contraseña
Sí
Sí
Sí
Bloquear usuarios
Sí
No
No
Desbloquear usuarios
Sí
No
No
Eliminar usuarios
Sí
No
No
Cambiar roles
Sí
No
No
Ver grupos
Sí
Sí
No
Crear grupos
Sí
No

No
Editar grupos
Sí
No

No
Eliminar grupos
Sí
No

No
Asignar miembros a grupos
Sí
No

No
Ver logs
Sí, completos
Solo acciones propias
No
Ver estado de su propia cuenta
Sí
Sí
Sí
Reactivar cuentas desactivadas
Sí
No
No

Reglas adicionales de permisos
Un docente no puede editar ni eliminar cuentas con rol Administrador.
Un docente no puede cambiar roles.
Un estudiante no puede acceder a vistas administrativas.
El backend siempre debe validar permisos, aunque la UI oculte acciones.
Toda acción denegada por permisos debe responder con error 403 Forbidden.

8. Entidades del sistema
Estas son las entidades mínimas requeridas por el sistema.
8.1 User
Campos mínimos:
id
username
full_name
email
role
status
password_hash
is_group_account
created_at
updated_at
last_login_at
last_activity_at
deactivated_at nullable
deleted_at nullable
Valores válidos de role:
admin
teacher
student
Valores válidos de status:
active
blocked
deactivated
pending_deletion
8.2 Group
Campos mínimos:
id
name
description
created_at
updated_at
8.3 GroupMembership
Campos mínimos:
id
group_id
user_id
created_at
8.4 AuditLog
Campos mínimos:
id
actor_user_id
target_type
target_id
action_type
details_json
created_at
8.5 ServerSnapshot
Campos mínimos:
id
server_status
ram_used_percent
swap_used_percent
disk_used_percent
process_count
mounted_filesystems_count
captured_at
server_time

9. Reglas de negocio globales
Todo acceso a datos administrativos requiere autenticación.
Toda acción administrativa debe validarse por rol en backend.
Toda acción crítica debe generar un registro en auditoría.
No se permite eliminar automáticamente usuarios por inactividad.
No se permite eliminar el último administrador activo del sistema.
No se permite crear usuarios con username duplicado.
No se permite crear usuarios con email duplicado.
No se permite crear grupos con nombre duplicado.
No se permite eliminar un grupo que todavía tenga miembros asociados.
Un usuario grupal debe pertenecer a un grupo.
Un usuario grupal debe tener al menos un miembro asociado dentro del grupo al que representa.
Si una métrica del servidor no está disponible, el dashboard debe seguir funcionando mostrando ese valor como “No disponible”.
El estado del servidor no debe bloquear la navegación del resto del sistema.
Toda fecha y hora del sistema debe manejarse en zona horaria America/La_Paz.
El idioma base del sistema será español.
Los estudiantes solo pueden editar campos permitidos de su propia cuenta.
El sistema no debe exponer contraseñas en texto plano en ningún punto.
Las contraseñas solo pueden almacenarse como hash seguro.
Los logs de auditoría no deben eliminarse al borrar un usuario; deben conservar el rastro histórico.
El dashboard representa snapshot, no streaming continuo.

10. Funcionalidades
10.1 F1 — Autenticación y sesión
Prioridad: P0
Descripción
Permite a un usuario autenticarse, mantener sesión válida y cerrar sesión.
Reglas
Login requiere credenciales válidas.
Si las credenciales son inválidas, el sistema rechaza el acceso.
Si la cuenta está bloqueada, el login se rechaza.
Si la cuenta está desactivada, el login se rechaza.
Si la cuenta está en pending_deletion, el login se rechaza.
Toda ruta protegida requiere token válido.
El logout invalida la sesión del lado del cliente; si existe estrategia de invalidación backend, debe aplicarse también.
Entradas mínimas
username o email
password
Salidas mínimas
token de sesión
datos básicos del usuario autenticado
rol
estado de cuenta
Criterios de aceptación
Credenciales inválidas producen mensaje claro de error.
Un token válido permite acceder a rutas protegidas.
Un token inválido o expirado retorna 401 Unauthorized.
Un usuario bloqueado no puede autenticarse.
Un usuario desactivado no puede autenticarse.
El frontend redirige a login cuando la sesión expira.
Login y logout generan log de auditoría.

10.2 F2 — Administración de usuarios
Prioridad: P0
Descripción
Permite listar, consultar, crear, editar, bloquear, desbloquear, resetear contraseña y eliminar usuarios, según permisos del rol.
Operaciones mínimas
listar usuarios
ver detalle de usuario
crear usuario
editar usuario
cambiar o resetear contraseña
bloquear usuario
desbloquear usuario
eliminar usuario
Campos mínimos para crear usuario
username
full_name
email
role
group_id opcional
is_group_account
password inicial
Reglas
Solo Admin y Docente pueden crear usuarios.
Solo Admin puede bloquear, desbloquear y eliminar usuarios.
Solo Admin puede cambiar roles.
Docente puede editar usuarios excepto administradores.
Estudiante solo puede editar su propia cuenta en campos limitados.
Eliminar usuario requiere confirmación explícita.
No puede eliminarse el último administrador activo.
Todo cambio importante debe registrarse en logs.
Criterios de aceptación
La tabla de usuarios carga sin error.
Se puede consultar detalle de usuario existente.
Crear usuario válido lo registra correctamente.
Intentar crear usuario duplicado retorna 409 Conflict.
Bloquear una cuenta impide el login inmediato de esa cuenta.
Desbloquear una cuenta vuelve a habilitar el login.
Eliminar usuario requiere confirmación.
Al eliminar usuario, el sistema conserva los logs históricos asociados.
Todas las acciones generan registro de auditoría.

10.3 F3 — Logs / auditoría
Prioridad: P0
Descripción
Permite visualizar y filtrar el registro de acciones importantes del sistema.
Eventos mínimos que deben registrarse
login
logout
creación de usuario
edición de usuario
reseteo de contraseña
bloqueo de usuario
desbloqueo de usuario
eliminación de usuario
creación de grupo
edición de grupo
eliminación de grupo
cambio de membresía
cambio de rol
reactivación de cuenta
transición de estado por inactividad
Campos mínimos visibles por log
fecha/hora
usuario actor
tipo de acción
entidad objetivo
identificador del objetivo
detalle resumido
Filtros mínimos
por rango de fechas
por usuario actor
por tipo de acción
Criterios de aceptación
Cada acción crítica genera exactamente un registro de auditoría.
Los filtros devuelven resultados correctos.
Un Admin puede ver logs completos.
Un Docente solo puede ver sus propios logs.
Un Estudiante no puede ver logs.
La vista de logs es paginada.

10.4 F4 — Dashboard / monitoreo básico del servidor
Prioridad: P0
Descripción
Pantalla principal con resumen del estado del sistema y snapshot del servidor.
Datos mínimos del dashboard
estado general del servidor
porcentaje de uso de RAM
porcentaje de uso de swap
porcentaje de uso de disco
cantidad de procesos activos
cantidad de sistemas de archivos montados
cantidad total de usuarios
cantidad total de grupos
cantidad de usuarios con estado active
fecha/hora del servidor
Reglas
El dashboard muestra snapshot, no streaming en tiempo real.
Puede refrescarse al cargar la página y por actualización manual.
Si una métrica falla, el resto del dashboard debe seguir cargando.
Si todas las métricas del servidor fallan, el estado debe mostrarse como offline.
Criterios de aceptación
El dashboard carga sin romper la interfaz.
RAM, swap y disco se muestran de forma legible.
El estado del servidor se expresa como healthy, degraded u offline.
Si una métrica falta, se muestra “No disponible”.
Solo Admin y Docente pueden acceder al dashboard.

10.5 F5 — Administración de grupos
Prioridad: P1
Descripción
Permite gestionar grupos y sus miembros.
Operaciones mínimas
listar grupos
ver detalle de grupo
crear grupo
editar grupo
eliminar grupo
asignar usuarios a grupo
quitar usuarios de grupo
Reglas
Solo Admin puede crear, editar y eliminar grupos.
No se puede eliminar un grupo con miembros activos asociados.
Un grupo puede tener usuarios normales y cuentas grupales.
Un usuario grupal debe estar asociado a exactamente un grupo.
Los cambios de membresía deben registrarse en auditoría.
Criterios de aceptación
Se puede crear un grupo con nombre único.
Intentar duplicar nombre de grupo retorna 409 Conflict.
Se pueden agregar y quitar miembros correctamente.
No se puede eliminar un grupo con miembros todavía asignados.
Los cambios se reflejan inmediatamente en la UI.
Toda modificación genera log.

10.6 F6 — Detección de inactividad
Prioridad: P2
Descripción
Aplica reglas automáticas de estado de cuenta basadas en inactividad.
Definición de actividad
Se considera actividad cualquiera de estas acciones:
login exitoso
uso autenticado del sistema mediante una acción válida
La referencia principal será el campo last_activity_at.
Reglas de inactividad
Si un usuario no registra actividad por más de 90 días, su estado pasa a deactivated.
Si un usuario permanece en estado deactivated por más de 180 días adicionales, su estado pasa a pending_deletion.
Ningún usuario se elimina automáticamente.
Solo un Admin puede reactivar una cuenta desactivada o pendiente de eliminación.
Toda transición de estado debe registrarse en auditoría.
Criterios de aceptación
Usuarios con más de 90 días sin actividad aparecen como deactivated.
Usuarios desactivados por más de 180 días adicionales aparecen como pending_deletion.
Un usuario deactivated no puede iniciar sesión.
Un usuario pending_deletion no puede iniciar sesión.
Las transiciones quedan registradas en logs.

10.7 F7 — Notificación simple a canal externo
Prioridad: P2
Descripción
Permite emitir notificaciones simples a un canal externo definido por el equipo.
Alcance
Esta funcionalidad es opcional.
No debe bloquear el avance del MVP.
Si no existe integración real disponible, debe poder mantenerse desactivada sin afectar el resto del sistema.
Eventos candidatos
creación de usuario grupal
solicitud relevante al equipo DevOps
alertas simples definidas posteriormente
Criterios de aceptación
Cuando esté configurada, una notificación definida llega correctamente al canal configurado.
Si el canal o webhook falla, el sistema no debe romperse ni bloquear operaciones principales.

11. Flujos principales
11.1 Flujo general
El usuario accede al frontend web.
El usuario inicia sesión.
El backend valida credenciales y permisos.
El frontend carga vistas disponibles según el rol.
El usuario ejecuta una acción permitida.
El backend valida entrada y autorización.
El backend ejecuta la operación.
El backend registra auditoría si corresponde.
El frontend muestra resultado actualizado.
11.2 Flujo de creación de usuario
Admin o Docente entra a la vista de usuarios.
Selecciona “Crear usuario”.
Completa formulario.
El frontend valida campos básicos.
El backend valida unicidad, permisos y formato.
El backend crea el usuario.
El backend registra log.
La UI actualiza la tabla y confirma éxito.
11.3 Flujo de bloqueo de usuario
Admin abre detalle del usuario.
Selecciona “Bloquear”.
El sistema pide confirmación.
El backend valida permisos.
El backend cambia estado a blocked.
Se registra auditoría.
El usuario afectado ya no puede iniciar sesión.
11.4 Flujo de eliminación de usuario
Admin abre detalle de usuario.
Selecciona “Eliminar”.
El sistema solicita confirmación explícita.
El backend valida:
que el actor sea Admin
que el usuario exista
que no sea el último administrador activo
El backend elimina o marca como eliminado según estrategia definida en implementación.
El backend registra log.
La UI refleja el cambio.
11.5 Flujo de dashboard
Admin o Docente inicia sesión.
El frontend solicita resumen de dashboard.
El backend consulta métricas del servidor y agregados internos.
Si una métrica falla, el backend devuelve el resto con el campo faltante como nulo o no disponible.
La UI muestra métricas y estado general.

12. Casos borde y comportamiento esperado
Login con contraseña incorrecta
Debe fallar con mensaje claro sin revelar si el usuario existe o no.
Login con usuario bloqueado
Debe responder error indicando que la cuenta está bloqueada.
Login con usuario desactivado
Debe responder error indicando que la cuenta está desactivada.
Token expirado
Toda ruta protegida debe responder 401 Unauthorized.
Estudiante intentando entrar a endpoint admin
Debe responder 403 Forbidden.
Docente intentando editar un administrador
Debe responder 403 Forbidden.
Crear usuario con username duplicado
Debe responder 409 Conflict.
Crear usuario con email duplicado
Debe responder 409 Conflict.
Eliminar último administrador activo
Debe responder 409 Conflict.
Eliminar grupo con miembros asociados
Debe responder 409 Conflict.
Crear usuario grupal sin grupo asociado
Debe responder 422 Unprocessable Entity.
Dashboard con métricas parciales disponibles
Debe cargar la vista mostrando los campos faltantes como “No disponible”.
Servicio de métricas completamente caído
El dashboard debe seguir cargando agregados internos y mostrar server_status = offline.
Fallo en envío de notificación externa
No debe revertir la operación principal.
Usuario inexistente en operación de edición o detalle
Debe responder 404 Not Found.
Intento de cambio de rol por docente
Debe responder 403 Forbidden.
Cuenta sin last_activity_at
Para fines de evaluación de inactividad, debe usarse created_at hasta que exista actividad real.

13. Requisitos no funcionales
13.1 Seguridad
Toda contraseña debe almacenarse con hash seguro.
Ninguna contraseña puede devolverse desde la API.
Toda ruta sensible requiere autenticación.
Toda acción administrativa requiere validación de rol.
Debe existir protección mínima contra abuso de login.
La sesión debe expirar automáticamente.
13.2 Rendimiento
Las operaciones CRUD comunes deben responder de forma fluida en uso normal.
El dashboard debe cargar de manera razonable sin bloquear la interfaz.
La paginación debe aplicarse en listas grandes.
13.3 Disponibilidad
La caída del componente de métricas no debe impedir el uso de la administración de usuarios.
La caída de notificaciones externas no debe impedir operaciones principales.
13.4 Mantenibilidad
El sistema debe estar organizado por módulos funcionales.
La lógica de negocio no debe mezclarse con la capa de presentación.
Las validaciones deben estar separadas de los controladores.
La auditoría debe ser consistente en toda la aplicación.
13.5 Usabilidad
La interfaz debe ser clara y consistente.
Los formularios deben mostrar mensajes de error legibles.
La navegación debe ser simple para usuarios administrativos.
El sistema debe estar en español.
13.6 Compatibilidad
El sistema debe usarse desde navegador web moderno en escritorio.
Responsive mínimo para tablet; prioridad de diseño desktop-first.

14. Integraciones externas y dependencias
14.1 Dependencia con métricas del servidor
El sistema requiere una fuente confiable de métricas básicas del servidor. Esa fuente podrá implementarse mediante scripts preaprobados, servicio intermedio o integración definida por el equipo de DevOps.
14.2 Restricción de integración
El sistema no debe permitir ejecución arbitraria de comandos del servidor desde la interfaz web.
14.3 Modo fallback
Si la integración real con el servidor no está disponible a tiempo, el sistema debe poder operar con datos mockeados para desarrollo o demostración, sin cambiar el contrato esperado del frontend.
14.4 Dependencia de roles y credenciales iniciales
Debe existir al menos una cuenta administrativa inicial provista para bootstrap del sistema.

15. Supuestos explícitos
Existirá una fuente de métricas del servidor definida por DevOps o por el equipo técnico.
Existirá al menos una cuenta administrativa inicial.
El acceso remoto al frontend/backend podrá configurarse a nivel de despliegue.
El sistema no será responsable de administrar infraestructura.
La gestión de usuarios del servidor será mediada por reglas seguras y no por comandos arbitrarios abiertos.
La base de datos del sistema será la fuente de verdad para roles, estado de cuenta y auditoría.
En caso de conflicto entre frontend y backend, el backend será la autoridad final en permisos y validaciones.

16. Criterios de éxito del producto
El proyecto se considerará exitoso si se cumplen estos puntos:
Un usuario válido puede iniciar sesión de forma remota sin VPN.
Un usuario inválido o sin permisos no puede acceder a áreas protegidas.
El CRUD de usuarios funciona end-to-end desde la interfaz.
El bloqueo de usuarios impide el login.
Los roles restringen correctamente las acciones.
Los logs registran las acciones críticas.
El dashboard muestra métricas básicas sin romperse.
El sistema reemplaza funcionalmente el núcleo del sistema heredado para el MVP.
El sistema puede evolucionar sin reescritura completa gracias a su estructura modular.

17. Priorización final
P0 — Obligatorio para MVP
autenticación y sesión
control por roles
administración de usuarios
logs / auditoría
dashboard / métricas básicas
P1 — Importante
administración de grupos
soporte de usuario grupal completo
P2 — Opcional / posterior
detección automática de inactividad
notificaciones simples a canal externo

18. Qué debe evitar asumir la IA al implementar
Para eliminar dudas futuras, estas decisiones ya quedan cerradas:
El sistema usa roles claros, no niveles numéricos.
Estudiante no tiene acceso administrativo.
Docente no puede eliminar usuarios ni cambiar roles.
Admin sí puede ejecutar acciones críticas.
Usuario bloqueado, desactivado o pendiente de eliminación no puede iniciar sesión.
Inactividad no elimina automáticamente cuentas.
Dashboard es snapshot, no monitoreo en tiempo real.
Métricas parciales no rompen la pantalla.
El sistema no ejecuta comandos arbitrarios del servidor.
Los logs se conservan aunque un usuario sea eliminado.
La zona horaria del sistema es America/La_Paz.
El idioma del sistema es español.

