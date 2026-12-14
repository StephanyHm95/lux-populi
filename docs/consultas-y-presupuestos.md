# Consultar solicitudes y descargar el presupuesto

Revisado el 14/12/2026.

| Ruta | Acceso | Resultado |
| --- | --- | --- |
| 21 · `GET /api/solicitudes/:id/presupuesto` | Cliente propietario o administrador | Descarga del PDF |
| 22 · `GET /api/gestion/solicitudes` | Administrador | Lista de solicitudes con filtros opcionales |
| 23 · `GET /api/gestion/solicitudes/:id` | Administrador | Detalle de una solicitud y acciones permitidas |

## Listado y filtros

Sin filtros, la ruta 22 devuelve todas las solicitudes. El parámetro `estado` admite `todos`, `solicitada`, `enviada`, `presupuesto_enviado`, `aceptado`, `rechazado` y `cancelada`.

El filtro `provincia` utiliza un código de dos cifras entre `01` y `52`. Por ejemplo:

```text
/api/gestion/solicitudes?estado=solicitada&provincia=08
```

Si se quieren ver todas las provincias, se omite ese parámetro. Un estado o código no válido devuelve `400` con el nombre del campo. Los resultados se ordenan por fecha, hora de inicio e identificador.

Cada fila incluye el cliente, municipio, provincia, tipo de instalación, fecha, hora de inicio y estado. El listado no incluye `horaFin`; el detalle de la ruta 23 sí devuelve el horario completo.

## Detalle y acciones

La ruta 23 devuelve los datos del cliente, la dirección, la franja, el resumen de la simulación, las fechas y el presupuesto si existe. No devuelve la contraseña del usuario.

El campo `accionesPermitidas` depende del estado:

| Estado | Acciones administrativas |
| --- | --- |
| `solicitada` | `enviar`, `cancelar` |
| `enviada` | `cancelar`, `subir_presupuesto` |
| Resto de estados | Lista vacía |

Cada ruta vuelve a comprobar los permisos y el estado al ejecutar la acción. No basta con que una opción aparezca en la pantalla.

## Descarga del PDF

Los archivos se leen de `uploads/presupuestos` o de la ubicación privada indicada por `CARPETA_PRESUPUESTOS`. La ruta comprueba la sesión y la propiedad de la solicitud antes de descargar el archivo como `presupuesto-ID.pdf`.

Sin sesión devuelve `401`. Si otro cliente intenta acceder, devuelve `403`. Si la solicitud, el presupuesto o el archivo no existen, devuelve `404`. Los nombres de archivo que no pasan la validación tampoco se sirven. La respuesta de descarga lleva `Cache-Control: private, no-store`.

## Pruebas

Desde la raíz del repositorio:

```sh
node --test tests/consultas.test.js
```

Las pruebas usan MySQL local y las variables del `.env`. Crean una base y una carpeta temporales y las eliminan al terminar. Comprueban permisos, filtros, datos del detalle, acciones por estado y descarga del PDF. Preparan el presupuesto de prueba directamente, sin enviar correos ni subir archivos desde el panel.

Este archivo de pruebas forma parte del conjunto comprobado el 14/12/2026. La preparación de la base y los comandos completos están en [backend/README.md](../backend/README.md). El envío al instalador y la subida del presupuesto se explican en [correo-y-presupuestos.md](correo-y-presupuestos.md).
