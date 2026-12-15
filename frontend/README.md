# Frontend de Lux Populi

Frontend web de Lux Populi, una aplicación para estimar instalaciones solares y gestionar solicitudes de visita. Permite a los clientes calcular una estimación, registrarse, reservar una visita y consultar su solicitud; el panel de administración permite gestionar visitas, solicitudes y presupuestos.

## Stack tecnológico

- HTML5 y CSS.
- JavaScript ejecutado directamente en el navegador, sin framework de compilación ni transpilación.
- Vue.js 3.5.44 para el estado y la interacción de las páginas.
- Bootstrap 5.3.8 para estilos y componentes responsivos, complementado con estilos propios.
- Axios 1.20.0 para las peticiones a la API.
- Chart.js 4.6.1 para el gráfico mensual de producción solar.

Las dependencias del navegador están distribuidas como archivos estáticos en `assets/js` y `assets/css`; no se instalan desde un `package.json` propio del frontend.

## Arquitectura y decisiones clave

El frontend es una aplicación multipágina: cada vista tiene un archivo HTML en `pages/` y carga los scripts que necesita mediante etiquetas `<script>`. Vue se monta en el elemento `#app` de cada página. Los componentes compartidos —cabecera, pie y chat— se reutilizan en las distintas vistas.

Las peticiones pasan por una instancia común de Axios configurada en `assets/js/api.js` con el prefijo `/api` y `withCredentials: true`. Esto permite usar la API y su cookie de sesión desde el mismo origen. Las vistas, scripts y API los sirve Express; abrir los HTML directamente como archivos locales no es el modo de ejecución esperado.

La calculadora envía sus datos al backend, que realiza el cálculo y devuelve los resultados. El frontend muestra la estimación y el gráfico mensual. Para continuar el proceso de solicitud, guarda temporalmente en `sessionStorage` el contexto de la simulación.

El navegador valida algunos datos para mejorar la experiencia, pero el backend es quien debe validar las peticiones y aplicar los permisos. La sesión y los roles se gestionan en el servidor.

## Vistas principales

| Página | Función |
| --- | --- |
| `pages/index.html` | Inicio |
| `pages/calculadora.html` | Estimación solar para una casa o un edificio |
| `pages/registro.html` | Registro y solicitud de visita asociada a una simulación |
| `pages/login.html` | Inicio de sesión |
| `pages/mi-solicitud.html` | Consulta y gestión de la solicitud del cliente y su presupuesto |
| `pages/privacidad.html` | Información de privacidad |
| `pages/panel/solicitudes.html` | Gestión administrativa de solicitudes y presupuestos |
| `pages/panel/calendario.html` | Gestión de huecos para visitas |
| `pages/panel/datos-presupuesto.html` | Configuración de datos del presupuesto |

La ruta `/` redirige a la página de inicio. Por ejemplo, la calculadora está disponible en `/pages/calculadora.html`.

## Estructura de carpetas

```text
frontend/
├── assets/
│   ├── css/
│   │   ├── bootstrap.min.css
│   │   └── estilos.css
│   ├── img/                 # Logos, iconos e imágenes
│   └── js/
│       ├── api.js           # Cliente Axios común y acceso a sesión
│       ├── components/      # Cabecera, pie y chat
│       ├── pages/           # Lógica específica de cada página
│       ├── services/        # Funciones de sesión, simulación y solicitudes
│       ├── utils/           # Formato, rutas y validaciones de interfaz
│       └── *.min.js         # Vue, Axios, Bootstrap y Chart.js
└── pages/
    ├── *.html               # Páginas públicas
    └── panel/               # Páginas administrativas
```

Los tests y las herramientas del proyecto están fuera de `frontend/`, en la carpeta `tests/` y otros directorios de la raíz del repositorio.

## Requisitos previos

El frontend no se ejecuta por separado: necesita el backend y sus servicios. Para el entorno local se requieren:

- Node.js 22 y npm.
- MySQL 8 preparado con el esquema del proyecto.
- Las variables de entorno del backend configuradas en `.env` en la raíz.
- Dependencias del proyecto instaladas desde la raíz del repositorio.

Sigue [`backend/README.md`](../backend/README.md) para preparar MySQL, crear `.env` e instalar las dependencias.

## Puesta en marcha local

Desde la raíz del repositorio:

```sh
npm ci
npm start
```

Abre [http://localhost:3000](http://localhost:3000). Express sirve tanto las páginas de `frontend/` como la API bajo `/api`.

Durante el desarrollo también se puede arrancar el backend en modo de observación:

```sh
npm run dev
```

No ejecutes estos comandos desde `frontend/`: los scripts y el `package.json` están en la raíz.

## Scripts disponibles

No hay scripts propios del frontend. Los scripts definidos en el `package.json` de la raíz son:

| Comando | Función |
| --- | --- |
| `npm start` | Arranca el servidor Express que sirve el frontend y la API |
| `npm run dev` | Arranca el servidor con `node --watch` |
| `npm test` | Ejecuta las pruebas de cálculo del backend |
| `npm run test:backend` | Ejecuta las pruebas del backend |
| `npm run test:gestion` | Ejecuta las pruebas de gestión |

Las pruebas de integración pueden requerir servicios o configuración adicionales. Consulta [`backend/README.md`](../backend/README.md) antes de ejecutarlas.

## Variables de entorno

El frontend no lee variables de entorno directamente: el navegador usa rutas relativas, como `/api`, para comunicarse con el backend.

La configuración necesaria para servirlo —por ejemplo, puerto, base de datos y sesión— pertenece al backend y se define en el `.env` de la raíz del repositorio. Consulta [`backend/README.md`](../backend/README.md) para ver las variables y sus valores de ejemplo. No guardes credenciales ni secretos en los archivos del frontend.
