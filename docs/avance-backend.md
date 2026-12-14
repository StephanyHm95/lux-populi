# Estado del backend

Revisado el 14/12/2026 para la entrega T5.

El backend de cuentas, calculadora, calendario, solicitudes y presupuestos está en `main`. El 14 de diciembre se corrigieron cuatro fallos de sesión, validación y guardado, y se comprobó el envío de una solicitud mediante Ethereal con datos ficticios.

## Funciones disponibles

| Rutas | Para qué sirven |
| --- | --- |
| 1–4 · `/api/auth` | Crear cuenta, iniciar y cerrar sesión y consultar el usuario conectado |
| 5 · `POST /api/simulaciones` | Calcular el ahorro de una casa o edificio y guardar el resultado |
| 6–7 · `/api/parametros` | Consultar y guardar los cuatro parámetros económicos, como administrador |
| 8–11 · `/api/conceptos` | Gestionar los conceptos del presupuesto, como administrador |
| 12–15 · `/api/franjas` | Consultar huecos libres y gestionar el calendario |
| 16–20 · `/api/solicitudes` | Pedir una visita, consultar la solicitud propia, cambiarla, cancelarla y responder al presupuesto |
| 21 · `GET /api/solicitudes/:id/presupuesto` | Descargar el PDF propio o consultarlo como administrador |
| 22–23 · `/api/gestion/solicitudes` | Listar y consultar las solicitudes, como administrador |
| 24 · `POST /api/gestion/solicitudes/:id/enviar` | Enviar los datos de la visita al instalador |
| 25 · `POST /api/gestion/solicitudes/:id/presupuesto` | Subir el PDF y dejar el presupuesto disponible para el cliente |
| 27 · `GET /api/provincias` | Consultar las provincias |

La calculadora, las provincias y los huecos libres son públicos. Las acciones del cliente comprueban su sesión y la propiedad de la solicitud. Las rutas administrativas exigen el rol `admin`.

## Qué hace cada parte

- `backend/servicios/pvgis.js` busca los datos anuales y los doce meses de una provincia. Si faltan, consulta PVGIS, valida la respuesta y guarda los datos juntos.
- `backend/calculo.js` realiza las cuentas de casa o edificio con los precios de la base de datos. Tiene en cuenta el tejado, los conceptos aplicables y el límite de compensación.
- `backend/rutas/simulaciones.js` valida el formulario, identifica la provincia y guarda el cálculo.
- `backend/rutas/solicitudes.js` controla las reservas, los permisos, los estados y la descarga del PDF.
- `backend/rutas/gestion.js` reúne las consultas administrativas, el envío al instalador y la subida del presupuesto.
- `backend/servicios/email.js` prepara el correo con los datos de la visita y lo entrega al servidor SMTP configurado.

Las operaciones que necesitan varios cambios usan transacciones: se guardan todos juntos o se deshacen si falla algún paso. Los bloqueos de filas evitan que dos peticiones reserven el mismo hueco, envíen la misma solicitud a la vez o suban dos presupuestos para una sola solicitud.

## Correcciones del 14 de diciembre

El commit `3420379` añadió estas correcciones:

- El login crea una sesión nueva después de comprobar la contraseña. La cookie anterior deja de dar acceso, también al cambiar de cliente a administrador.
- Los cuatro parámetros económicos se validan entre `0.0001` y `999999.9999` y se guardan en una sola transacción. Si falla el segundo valor, el primero tampoco queda cambiado.
- Las consultas y altas de franjas rechazan códigos provinciales que no sean cadenas de dos cifras entre `01` y `52`.
- Las altas de franjas de una misma provincia se comprueban por turno. Dos peticiones simultáneas con horarios solapados solo pueden guardar una franja.

El commit `ac76466` añadió `scripts/comprobar-correo.js`, que revisa la configuración SMTP sin enviar mensajes.

## Reglas de las solicitudes

- Un cliente puede tener una solicitud activa: `solicitada`, `enviada` o `presupuesto_enviado`.
- Cada simulación solo puede usarse en una solicitud, aunque después se cancele.
- La franja y la dirección deben corresponder a la provincia de la simulación.
- El cliente solo puede cambiar o cancelar una solicitud `solicitada` si faltan más de dos horas para la visita.
- El administrador puede cancelar una solicitud `solicitada` o `enviada`.
- El cliente acepta o rechaza su presupuesto cuando la solicitud está en `presupuesto_enviado`.

## Ejemplo de la calculadora

`POST /api/simulaciones`, con JSON:

```json
{
  "codigoPostal": "08201",
  "tipoInstalacion": "casa",
  "tipoTejado": "inclinado",
  "superficie": 25,
  "consumoMensual": 290
}
```

Devuelve `201` con el identificador de la simulación y los resultados de producción, coste, ahorro y amortización. La consulta del servicio a PVGIS usa 1 kWp, pérdidas del 14 %, inclinación de 35 grados y orientación sur.

Para un edificio se envían `numViviendas`, `consumoVivienda` e `incluirZonasComunes`. Si se incluyen las zonas comunes, también se envía `consumoZonasComunes`.

## Comprobaciones realizadas

El 14/12/2026 pasaron las 39 pruebas existentes y los diez casos nuevos de cierre. El contador de Node suma 50 resultados porque también incluye los bloques que agrupan las pruebas.

Desde la raíz del repositorio:

```sh
node --test tests/calculo.test.js tests/backend.test.js tests/consultas.test.js tests/gestion.test.js tests/cierre-backend.test.js
```

Las pruebas con base de datos necesitan MySQL local y permisos para crear y eliminar sus bases temporales. Las de correo y PDF usan un servidor SMTP local y carpetas temporales. La prueba de cierre también crea triggers temporales para provocar un error de guardado y comprobar dos altas simultáneas.

Además, se comprobó con Ethereal el recorrido de la API: inicio de sesión, alta de franja, simulación, solicitud y envío al instalador. Se capturó un mensaje ficticio y la solicitud quedó `enviada`. Los detalles están en [servicio-correo.md](servicio-correo.md).

## Alcance de esta revisión

La demostración usa Ethereal y no entrega correo a personas. Un envío a un buzón real necesitaría la cuenta SMTP elegida y su propia comprobación. Las pruebas automáticas de cálculo usan respuestas preparadas de PVGIS; esta revisión no acredita una consulta nueva a su servicio real. Tampoco se ha comprobado aquí el despliegue ni la conservación de archivos en Docker.

El chatbot pertenece a su integración aparte. `backend/rutas/chat.js` no implementa esa función en el arranque local con `npm start`.

Para instalar y ejecutar el backend, consulta [backend/README.md](../backend/README.md). El funcionamiento de las rutas 21–25 se explica en [consultas-y-presupuestos.md](consultas-y-presupuestos.md) y [correo-y-presupuestos.md](correo-y-presupuestos.md).
