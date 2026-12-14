# Backend de Lux Populi

Guía de instalación local y comprobación, revisada el 14/12/2026.

El backend permite crear cuentas, calcular una instalación solar, reservar visitas, gestionar solicitudes, enviar sus datos al instalador y guardar y descargar presupuestos PDF. Las funciones administrativas requieren una cuenta con el rol `admin`.

## Requisitos

- Node.js 22 y npm. La revisión local se hizo con Node 22.18.0.
- MySQL 8 y una cuenta con permisos para preparar la base de datos. El SQL incluido procede de MySQL 8; esta guía no da por comprobada su importación en MariaDB.
- La copia completa del repositorio, incluidos `frontend`, `database`, `package.json` y `package-lock.json`.
- Acceso a internet para instalar dependencias, consultar PVGIS cuando falten datos y utilizar SMTP de Ethereal.

Todos los comandos siguientes se ejecutan desde la raíz del repositorio, donde está `package.json`, no desde la carpeta `backend`.

## 1. Instalar las dependencias

```sh
npm ci
```

## 2. Preparar MySQL

El archivo `database/luxpopuli.sql` crea y selecciona la base `luxpopuli`. Contiene también órdenes `DROP TABLE`: se usa para la instalación inicial en una base sin datos que se quieran conservar, no como una actualización de una instalación existente.

Abre el cliente MySQL desde la raíz del repositorio con una cuenta que pueda importar el esquema:

```sh
mysql -h 127.0.0.1 -P 3306 -u root -p
```

Introduce la contraseña cuando la pida. Dentro de MySQL:

```sql
SOURCE database/luxpopuli.sql;
```

La importación añade las tablas, las 52 provincias, los parámetros económicos, los conceptos iniciales y una cuenta administrativa de ejemplo. No incluye franjas de visita ni datos mensuales de PVGIS.

Puedes crear una cuenta local de MySQL para la aplicación. Sustituye la contraseña del ejemplo antes de ejecutar estas órdenes:

```sql
CREATE USER 'luxpopuli_app'@'127.0.0.1' IDENTIFIED BY 'SUSTITUYE_POR_UNA_CONTRASENA_LOCAL';
GRANT SELECT, INSERT, UPDATE, DELETE ON luxpopuli.* TO 'luxpopuli_app'@'127.0.0.1';
EXIT;
```

Si ya tienes una cuenta para la aplicación, utiliza esa cuenta y sus permisos. Las credenciales de MySQL son distintas de las cuentas de cliente y administrador de la web.

## 3. Crear el archivo .env

Crea manualmente `.env` en la raíz del repositorio. Los valores siguientes son ejemplos y deben adaptarse a tu instalación:

```dotenv
PUERTO=3000
DB_HOST=127.0.0.1
DB_PUERTO=3306
DB_USER=luxpopuli_app
DB_CONTRASENA=SUSTITUYE_POR_LA_CONTRASENA_DE_MYSQL
DB_NOMBRE=luxpopuli
SESION_SECRETO=SUSTITUYE_POR_UN_VALOR_ALEATORIO_LARGO
```

Puedes generar el secreto de sesión con este comando y copiar el resultado únicamente en tu `.env`:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

`.env` está ignorado por Git. No copies contraseñas ni secretos en los documentos de entrega. Si cambias una variable, reinicia Node para que vuelva a cargarla.

Los PDF se guardan por defecto en `uploads/presupuestos`. Para elegir otra carpeta privada se puede añadir `CARPETA_PRESUPUESTOS`; el proceso Node debe poder escribir en ella.

## 4. Arrancar y preparar una cuenta de administrador

```sh
npm start
```

La consola debe mostrar el servidor y la conexión a la base de datos. Abre `http://localhost:3000`; el servidor redirige a la página de inicio. También se puede comprobar la API pública en `http://localhost:3000/api/provincias`.

El SQL incluye una cuenta administrativa de ejemplo, pero esta guía no distribuye una contraseña compartida. Para usar una cuenta propia:

1. Registra una cuenta desde `http://localhost:3000/pages/registro.html`, con una contraseña elegida por ti.
2. Desde una conexión MySQL autorizada, cambia el rol de esa cuenta. Sustituye el email del ejemplo por el que acabas de registrar:

```sql
USE luxpopuli;
UPDATE usuario SET rol = 'admin' WHERE email = 'tu-correo-de-registro@example.test';
SELECT id, email, rol FROM usuario WHERE email = 'tu-correo-de-registro@example.test';
```

3. Comprueba que se ha actualizado exactamente tu cuenta, cierra su sesión en la web y vuelve a entrar. El rol se guarda en la sesión al iniciar sesión.

El administrador puede crear las franjas para las visitas. Para probar una solicitud, utiliza otra cuenta con el rol `cliente` y una simulación de la misma provincia que la franja.

Las sesiones se guardan en memoria. Al reiniciar Node hay que volver a iniciar sesión. La cookie tiene una duración de ocho horas y es `httpOnly`.

## 5. Correo de demostración

El 14/12/2026 se dejó una cuenta de Ethereal configurada en el `.env` del equipo de demostración. Esa cuenta no se incluye al clonar el repositorio. En otra instalación hay que crear o disponer de una cuenta de Ethereal y añadir sus datos al `.env`:

```dotenv
SMTP_HOST=smtp.ethereal.email
SMTP_PUERTO=587
SMTP_SEGURO=false
SMTP_USUARIO=SUSTITUYE_POR_EL_USUARIO_DE_ETHEREAL
SMTP_CONTRASENA=SUSTITUYE_POR_LA_CONTRASENA_DE_ETHEREAL
EMAIL_EMPRESA=SUSTITUYE_POR_EL_EMAIL_DE_LA_CUENTA
```

Para comprobar la configuración sin enviar ningún mensaje:

```sh
node scripts/comprobar-correo.js
```

Para realizar una prueba independiente con datos ficticios:

```sh
node scripts/probar-correo.js
```

El segundo comando crea una cuenta temporal aparte y muestra la vista previa del mensaje capturado. No carga ni cambia el `.env`, por lo que no verifica la cuenta configurada en la web. Ambos comandos se ejecutan en la copia local del repositorio.

La prueba de la API del 14 de diciembre llegó desde el login hasta el envío de una solicitud: Ethereal aceptó un mensaje y el estado quedó `enviada`. La configuración, el resultado y sus límites están en [servicio-correo.md](../docs/servicio-correo.md). No se enviaron mensajes a personas.

## 6. Ejecutar las pruebas

La cuenta MySQL que se utilice para las pruebas necesita permisos para crear y eliminar bases temporales y crear triggers. Una cuenta limitada a consultar y modificar `luxpopuli` no tiene esos permisos. Utiliza para ello una cuenta autorizada de tu instalación local, mediante las variables de conexión del entorno o del `.env`.

Las pruebas de base de datos solo aceptan `localhost`, `127.0.0.1` o `::1`. Crean bases con el prefijo `luxpopuli_pruebas_` y las eliminan al terminar; no importan el volcado completo sobre la base del proyecto. Las pruebas de PDF y correo usan carpetas temporales y un SMTP local de prueba.

Para ejecutar todo el conjunto:

```sh
node --test tests/calculo.test.js tests/backend.test.js tests/consultas.test.js tests/gestion.test.js tests/cierre-backend.test.js
```

También se pueden ejecutar por partes:

| Comando | Qué comprueba |
| --- | --- |
| `npm test` | Cálculos de casa y edificio |
| `npm run test:backend` | Calculadora, sesiones y solicitudes con MySQL |
| `node --test tests/consultas.test.js` | Consultas administrativas y descarga del PDF |
| `npm run test:gestion` | Correo, subida y conservación de presupuestos |
| `node --test tests/cierre-backend.test.js` | Renovación de sesión, guardado de parámetros, validación provincial y franjas simultáneas |

El 14/12/2026 pasaron las 39 pruebas existentes y diez casos nuevos de cierre. Node muestra 50 resultados al contar también los bloques que agrupan las pruebas. `npm test` por sí solo ejecuta las pruebas de cálculo.

## Alcance y documentos

Las pruebas automáticas usan respuestas preparadas de PVGIS. Una instalación sin los datos anuales y los doce meses de una provincia necesita consultar ese servicio para calcularla; esta revisión no confirma una consulta nueva a PVGIS real.

Esta guía cubre el backend local. La ruta de chatbot no tiene implementación en `backend/rutas/chat.js`; la integración preparada para Docker se incorpora por separado. El despliegue Docker y sus volúmenes no se han verificado en esta revisión.

- [Estado y funciones del backend](../docs/avance-backend.md).
- [Correo de las visitas](../docs/servicio-correo.md).
- [Consultas y descarga del presupuesto](../docs/consultas-y-presupuestos.md).
- [Envío de solicitudes y presupuestos](../docs/correo-y-presupuestos.md).
