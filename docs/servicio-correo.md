# BE 06 · Correo de las visitas

Revisado el 14/12/2026.

`backend/servicios/email.js` prepara el correo al instalador con los datos del cliente, la dirección, la franja de visita y el resumen de la simulación. El remitente y la dirección para responder son `EMAIL_EMPRESA`.

La ruta 24 llama a este servicio. Si el servidor SMTP acepta el correo, la solicitud pasa de `solicitada` a `enviada`. Si el servicio de correo falla, la API devuelve `503` y no confirma ese cambio de estado.

## Configuración de la demostración

En el equipo de demostración se ha configurado una cuenta de Ethereal en el `.env` local. Ethereal captura los mensajes y permite verlos sin entregarlos a destinatarios reales. Esa configuración y sus credenciales no se suben a Git.

En otra copia del proyecto hay que añadir las variables a su propio `.env`, junto a las de base de datos y sesión. Estos valores son marcadores que deben sustituirse:

```dotenv
SMTP_HOST=smtp.ethereal.email
SMTP_PUERTO=587
SMTP_SEGURO=false
SMTP_USUARIO=SUSTITUYE_POR_EL_USUARIO_DE_ETHEREAL
SMTP_CONTRASENA=SUSTITUYE_POR_LA_CONTRASENA_DE_ETHEREAL
EMAIL_EMPRESA=SUSTITUYE_POR_EL_EMAIL_DE_LA_CUENTA
```

Si el servidor exige autenticación, usuario y contraseña deben estar definidos juntos. `EMAIL_EMPRESA` debe tener formato de correo. Para otros servidores hay que utilizar el host, puerto y cifrado indicados por su proveedor. El servicio toma el puerto 465 como conexión cifrada desde el principio cuando `SMTP_SEGURO` no está definido; también admite `true` o `false` explícitos.

Después de cambiar `.env`, hay que reiniciar el servidor Node para que cargue los nuevos valores.

## Dos comprobaciones distintas

Ejecuta estos comandos desde la raíz de la copia local del repositorio, donde está `package.json`.

```sh
node scripts/comprobar-correo.js
```

Este comando carga el `.env` del proyecto, valida las variables y comprueba la conexión SMTP y la autenticación cuando está configurada. No envía mensajes ni muestra contraseñas. Un resultado correcto no confirma por sí solo la entrega de correo ni la aceptación de un remitente concreto.

```sh
node scripts/probar-correo.js
```

Este segundo comando crea una cuenta temporal de Ethereal aparte y la utiliza para capturar un mensaje ficticio. Muestra un enlace de vista previa. No utiliza las credenciales del `.env`, no las guarda y no comprueba la cuenta que esté configurada para la web.

## Qué se comprobó el 14 de diciembre

La conexión SMTP de la configuración local pasó la comprobación sin envío. Después se probó la ruta 24 con SMTP real de Ethereal y una base temporal, usando solo datos ficticios.

| Paso de la API | Resultado |
| --- | --- |
| Inicio de sesión del administrador y del cliente | `200` |
| Creación de la franja, simulación y solicitud | `201` |
| Envío de la solicitud al instalador | `200` |
| Mensajes aceptados por Ethereal | 1 |
| Estado final guardado en la base de datos | `enviada` |

El mensaje iba dirigido a `instalador@example.test`. Se puede consultar la [vista previa de la prueba con datos ficticios](https://ethereal.email/message/ax-oJqsKMKzyXcUWax-ojctEX3gckEkhAAAAASvgauQba2AAtaqa1TpfxZU).

La evidencia local está en `Preparación/correo-backend-14dic/evidencia.json`, fuera del repositorio. Registra el resultado y la eliminación de la base temporal, el cierre de conexiones y la restauración del entorno de la prueba.

Las pruebas automáticas de gestión comprueban además permisos, rechazo del correo y peticiones simultáneas con un SMTP local que captura los mensajes. Sus pasos están en [correo-y-presupuestos.md](correo-y-presupuestos.md).

## Límite del resultado

El correo queda preparado y comprobado para la demostración con Ethereal. No se ha comprobado la entrega a un buzón real ni un recorrido manual completo desde el navegador. Si se decide usar correo real, habrá que configurar esa cuenta y comprobar un envío autorizado con ella.
