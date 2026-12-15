/**
 * Instancia Axios compartida para las peticiones a la API.
 * Incluye el prefijo del backend y las cookies de sesión.
 * @type {Object}
 */
const api = axios.create({
    // Prefijo común: las rutas se escriben a partir de /api.
    baseURL: "/api",
    // Incluye las cookies de sesión en las peticiones al servidor.
    withCredentials: true
});

/**
 * Consulta la identidad asociada a la sesión actual.
 * @returns {Promise<Object>} Respuesta HTTP del backend.
 */
async function obtenerSesion() {
    return await api.get("/auth/yo");
}

/**
 * Solicita al backend cerrar la sesión actual.
 * @returns {Promise<Object>} Respuesta HTTP del backend.
 */
async function logout() {
    return await api.post("/auth/logout");
}
