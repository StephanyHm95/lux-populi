/**
 * Construye un enlace relativo a una página de la aplicación.
 * Ajusta la ruta cuando la página actual está dentro del panel.
 * @param {string} nombrePagina Clave de página admitida por el mapa de rutas.
 * @returns {string} Ruta relativa a la página solicitada.
 * @throws {Error} Si la clave no existe en el mapa de rutas.
 */
function enlacePagina(nombrePagina) {
  const paginas = {
    inicio: "index.html",
    calculadora: "calculadora.html",
    login: "login.html",
    registro: "registro.html",
    miSolicitud: "mi-solicitud.html",
    privacidad: "privacidad.html",
    panelSolicitudes: "panel/solicitudes.html",
    panelCalendario: "panel/calendario.html",
    panelDatosPresupuesto: "panel/datos-presupuesto.html"
    };
  
  const pagina = paginas[nombrePagina];

  if (!pagina) {
    throw new Error(`No existe una ruta para la página "${nombrePagina}".`);
  }

  const rutaActual = window.location.pathname;
  // Detecta si la página actual está dentro de la carpeta "panel"
  // Debemos subir un nivel para acceder a las páginas públicas desde allí
  const desdePanel = rutaActual.includes("/panel/");

  return `${desdePanel ? "../" : ""}${pagina}`;
}