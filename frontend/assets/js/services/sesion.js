/**
 * Registra una cuenta de cliente en el backend (Ruta 1).
 * @param {Object} datos Datos validados del formulario de registro.
 * @returns {Promise<Object>} Usuario creado y autenticado.
 */
async function crearCuentaCliente(datos) {
    const respuesta = await api.post("/auth/registro", datos);
    return respuesta.data;
}

/**
 * Inicia sesión con las credenciales proporcionadas (Ruta 2).
 * @param {Object} datos Credenciales de acceso.
 * @returns {Promise<Object>} Usuario autenticado.
 */
async function iniciarSesionApi(datos) {
    const respuesta = await api.post("/auth/login", datos);
    return respuesta.data;
}

/**
 * Cierra la sesión actual y devuelve la respuesta de la API (Ruta 3).
 * @returns {Promise<Object>} Resultado del cierre de sesión.
 */
async function cerrarSesionApi() {
    const respuesta = await logout();
    return respuesta.data;
}

/**
 * Recupera los datos del usuario autenticado actualmente (Ruta 4).
 * @returns {Promise<Object>} Usuario asociado a la sesión.
 */
async function obtenerUsuario() {
    const respuesta = await obtenerSesion();
    return respuesta.data;
}

