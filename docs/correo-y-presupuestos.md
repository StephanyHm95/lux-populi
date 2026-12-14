# Envío de solicitudes y presupuestos

Revisado el 14/12/2026. Las rutas 21–25 están en `main`. El correo se ha comprobado con Ethereal para la demostración y los PDF se han probado con MySQL y archivos temporales locales.

## Archivos

| Archivo | Para qué sirve |
| --- | --- |
| `backend/servicios/email.js` | Preparar y enviar el correo con los datos de la visita |
| `backend/servicios/presupuestos.js` | Resolver la carpeta privada y validar los nombres de los PDF |
| `backend/rutas/solicitudes.js` | Gestionar las solicitudes del cliente y la descarga del PDF |
| `backend/rutas/gestion.js` | Consultar las solicitudes, enviarlas al instalador y subir el presupuesto |
| `scripts/comprobar-correo.js` | Comprobar la configuración SMTP local sin enviar mensajes |
| `scripts/probar-correo.js` | Capturar un mensaje ficticio con una cuenta temporal de Ethereal |

## Enviar una solicitud al instalador

La ruta `POST /api/gestion/solicitudes/:id/enviar` exige una sesión de administrador. Recibe JSON con el campo `emailInstalador`:

```json
{
  "emailInstalador": "instalador@example.test"
}
```

Esta dirección es de ejemplo para la demostración. La ruta comprueba el identificador, la dirección de correo y que la solicitud siga en `solicitada`. Bloquea la solicitud mientras envía para evitar dos envíos simultáneos de la misma visita.

Cuando el SMTP acepta el mensaje, guarda el email del instalador, cambia el estado a `enviada` y responde `200`. Si el servicio de correo falla, responde `503`. Si la solicitud ya no se puede enviar, responde `409`.

El envío SMTP y el guardado en MySQL son operaciones distintas. Si el correo se acepta pero después falla la base de datos, no se puede retirar ese mensaje. En ese caso hay que comprobar lo ocurrido antes de repetir el envío.

## Correo de demostración

El `.env` del equipo de demostración contiene una cuenta de Ethereal. Sus credenciales son locales y no están en Git. La configuración necesaria, los dos comandos de comprobación y la evidencia del 14/12/2026 están en [servicio-correo.md](servicio-correo.md).

En la prueba de la API se creó una solicitud ficticia y se envió desde la ruta 24. Ethereal aceptó un mensaje, la API respondió `200` y la base guardó el estado `enviada`. Ethereal captura el mensaje; esta prueba no acredita entrega a un buzón real.

## Subir el presupuesto

`POST /api/gestion/solicitudes/:id/presupuesto` exige el rol `admin` y recibe `multipart/form-data` con dos campos:

- `importe`: un valor entre `0.01` y `99999999.99`, con punto decimal y hasta dos decimales.
- `pdf`: un único archivo PDF de hasta 5 MB.

El servidor comprueba la extensión `.pdf`, el tipo `application/pdf` y la cabecera `%PDF-`. El nombre del archivo guardado lo genera con `randomUUID`; no utiliza como ruta el nombre enviado por el usuario.

Solo se permite subir un presupuesto a una solicitud `enviada` que todavía no tenga uno. Si se guarda correctamente, la solicitud pasa a `presupuesto_enviado`. Si falla el guardado, se deshacen los cambios y se intenta eliminar el archivo nuevo. La subida no envía un correo al cliente.

## Descargar y responder

`GET /api/solicitudes/:id/presupuesto` permite descargar el PDF al cliente propietario o al administrador. Comprueba los permisos antes de enviar el archivo. Las consultas y respuestas de error se explican en [consultas-y-presupuestos.md](consultas-y-presupuestos.md).

El cliente responde mediante `PUT /api/solicitudes/:id/respuesta`, con `respuesta` igual a `aceptado` o `rechazado`. Solo puede hacerlo sobre su solicitud cuando está en `presupuesto_enviado`.

## Dónde se conservan los PDF

La ubicación predeterminada es `uploads/presupuestos`, fuera de la carpeta pública e ignorada por Git. Se puede definir otra ubicación con `CARPETA_PRESUPUESTOS`; debe ser una carpeta privada en la que el proceso Node pueda escribir.

La prueba de conservación abre otro proceso Node con la misma base y carpeta temporales. Tras volver a iniciar sesión, descarga el PDF y compara su contenido con el original. Esto comprueba la conservación local después de reiniciar Node.

`compose.yaml` declara el volumen `presupuestos`, pero su conservación en un despliegue Docker no se ha comprobado en esta revisión.

## Pruebas

Desde la raíz del repositorio:

```sh
node --test tests/consultas.test.js
npm run test:gestion
```

Estas pruebas usan las credenciales MySQL del `.env`, exigen un servidor local y crean sus propias bases temporales. Las de PDF crean también carpetas temporales. Las pruebas de gestión capturan el correo en un SMTP local; no lo envían a personas ni utilizan la cuenta SMTP de la demostración.

Se comprueban los permisos, los filtros, el detalle, las descargas, el correo aceptado o rechazado, los cambios de estado y las validaciones del importe y del PDF. También se comprueban envíos y subidas simultáneos, fallos de guardado, limpieza del archivo y conservación al reiniciar Node.

El 14/12/2026 pasaron las 39 pruebas existentes y los diez casos nuevos de cierre: 50 resultados en el contador de Node, que incluye los bloques de agrupación. La orden para ejecutar todo el conjunto está en [backend/README.md](../backend/README.md).
