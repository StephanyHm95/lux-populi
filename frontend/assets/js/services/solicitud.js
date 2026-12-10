/**
 * Obtiene los parámetros económicos usados para calcular presupuestos (Ruta 6).
 * @returns {Promise<Object>} Parámetros de cálculo.
 */
async function obtenerParametrosPresupuesto() {
    const respuesta = await api.get("/parametros");
    return respuesta.data;
}

/**
 * Actualiza los parámetros económicos del presupuesto (Ruta 7).
 * @param {Object} datos Nuevos valores de los parámetros.
 * @returns {Promise<Object>} Parámetros guardados.
 */
async function guardarParametrosPresupuesto(datos) {
    const respuesta = await api.put("/parametros", datos);
    return respuesta.data;
}

// Ruta 8: Consultar los conceptos que se aplican al presupuesto.
/**
 * Lista los conceptos económicos del presupuesto (Ruta 8).
 * @returns {Promise<Object[]>} Conceptos configurados.
 */
async function obtenerConceptosPresupuesto() {
    const respuesta = await api.get("/conceptos");
    return respuesta.data;
}

/**
 * Crea un concepto económico para los presupuestos (Ruta 9).
 * @param {Object} datos Datos del concepto.
 * @returns {Promise<Object>} Concepto creado.
 */
async function crearConceptoPresupuesto(datos) {
    const respuesta = await api.post("/conceptos", datos);
    return respuesta.data;
}

/**
 * Actualiza un concepto económico existente (Ruta 10).
 * @param {number} id Identificador del concepto.
 * @param {Object} datos Valores actualizados.
 * @returns {Promise<Object>} Concepto actualizado.
 */
async function actualizarConceptoPresupuesto(id, datos) {
    const respuesta = await api.put(`/conceptos/${id}`, datos);
    return respuesta.data;
}

/**
 * Elimina un concepto económico (Ruta 11).
 * @param {number} id Identificador del concepto.
 * @returns {Promise<Object>} Confirmación del backend.
 */
async function eliminarConceptoPresupuesto(id) {
    const respuesta = await api.delete(`/conceptos/${id}`);
    return respuesta.data;
}

/**
 * Consulta las franjas disponibles para una provincia (Ruta 12).
 * @param {string} provincia Código provincial.
 * @returns {Promise<Object[]>} Franjas disponibles.
 */
async function obtenerFranjasLibres(provincia) {
    const respuesta = await api.get("/franjas/libres", { params: { provincia } });
    return respuesta.data;
}

/**
 * Consulta las franjas del calendario aplicando los filtros seleccionados (Ruta 13).
 * @param {Object} filtros Criterios de consulta: vista y provincia opcional.
 * @returns {Promise<Object[]>} Franjas que coinciden con los filtros.
 */
async function obtenerFranjasCalendario(filtros) {
    const params = { ver: filtros.ver };
    if (filtros.provincia) {
        params.provincia = filtros.provincia;
    }

    const respuesta = await api.get("/franjas", { params });
    return respuesta.data;
}

/**
 * Crea una franja de visita en el calendario (Ruta 14).
 * @param {Object} datos Provincia, fecha y horario del hueco.
 * @returns {Promise<Object>} Franja creada.
 */
async function crearFranjaApi(datos) {
    const respuesta = await api.post("/franjas", datos);
    return respuesta.data;
}

/**
 * Elimina una franja de visita que no tenga solicitudes asociadas (Ruta 15).
 * @param {number} id Identificador de la franja.
 * @returns {Promise<Object>} Confirmación del backend.
 */
async function eliminarFranjaApi(id) {
    const respuesta = await api.delete(`/franjas/${id}`);
    return respuesta.data;
}

/**
 * Registra una solicitud de visita asociada a una simulación (Ruta 16).
 * @param {Object} datos Datos de la solicitud.
 * @returns {Promise<Object>} Solicitud creada.
 */
async function crearSolicitud(datos) {
    const respuesta = await api.post("/solicitudes", datos);
    return respuesta.data;
}

/**
 * Recupera la solicitud más reciente del usuario autenticado (Ruta 17).
 * @returns {Promise<Object>} Solicitud del cliente.
 */
async function obtenerSolicitudMia() {
    const respuesta = await api.get("/solicitudes/mia");
    return respuesta.data;
}

/**
 * Cambia la franja asignada a una solicitud del cliente actual (Ruta 18).
 * @param {number} id Identificador de la solicitud.
 * @param {Object} datos Datos de la nueva franja.
 * @returns {Promise<Object>} Solicitud actualizada.
 */
async function cambiarFranjaSolicitud(id, datos) {
    const respuesta = await api.put(`/solicitudes/${id}/franja`, datos);
    return respuesta.data;
}

/**
 * Solicita cancelar una solicitud del cliente actual (Ruta 19).
 * @param {number} id Identificador de la solicitud.
 * @returns {Promise<Object>} Resultado de la cancelación.
 */
async function cancelarSolicitudApi(id) {
    const respuesta = await api.put(`/solicitudes/${id}/cancelar`);
    return respuesta.data;
}

/**
 * Registra la respuesta del cliente a su presupuesto (Ruta 20).
 * @param {number} id Identificador de la solicitud.
 * @param {{respuesta: string}} datos Respuesta del cliente.
 * @returns {Promise<Object>} Resultado de la operación.
 */
async function responderPresupuestoApi(id, datos) {
    const respuesta = await api.put(`/solicitudes/${id}/respuesta`, datos);
    return respuesta.data;
}

/**
 * Descarga el PDF del presupuesto de una solicitud (Ruta 21).
 * @param {number} id Identificador de la solicitud.
 * @returns {Promise<Blob>} Contenido del PDF.
 */
async function descargarPresupuestoApi(id) {
    const respuesta = await api.get(`/solicitudes/${id}/presupuesto`, {
        responseType: "blob"
    });
    return respuesta.data;
}

/**
 * Consulta las solicitudes administrativas con filtros opcionales (Ruta 22).
 * @param {Object} filtros Criterios de consulta: estado y provincia opcional.
 * @returns {Promise<Object[]>} Solicitudes encontradas.
 */
async function obtenerSolicitudesGestion(filtros) {
    const params = { estado: filtros.estado };
    if (filtros.provincia) {
        params.provincia = filtros.provincia;
    }

    const respuesta = await api.get("/gestion/solicitudes", { params });
    return respuesta.data;
}

/**
 * Recupera el detalle de una solicitud para el panel administrativo (Ruta 23).
 * @param {number} id Identificador de la solicitud.
 * @returns {Promise<Object>} Detalle administrativo.
 */
async function obtenerDetalleSolicitudGestion(id) {
    const respuesta = await api.get(`/gestion/solicitudes/${id}`);
    return respuesta.data;
}

/**
 * Solicita al backend enviar por correo una solicitud al instalador (Ruta 24).
 * @param {number} id Identificador de la solicitud.
 * @param {{emailInstalador: string}} datos Dirección del instalador.
 * @returns {Promise<Object>} Resultado del envío.
 */
async function enviarSolicitudAlInstalador(id, datos) {
    const respuesta = await api.post(`/gestion/solicitudes/${id}/enviar`, datos);
    return respuesta.data;
}

/**
 * Sube el archivo PDF y el importe del presupuesto de una solicitud (Ruta 25).
 * @param {number} id Identificador de la solicitud.
 * @param {FormData} datos Formulario multipart con el importe y el PDF.
 * @returns {Promise<Object>} Presupuesto guardado.
 */
async function subirPresupuestoSolicitud(id, datos) {
    const respuesta = await api.post(`/gestion/solicitudes/${id}/presupuesto`, datos);
    return respuesta.data;
}

/**
 * Obtiene la lista de provincias para los selectores del panel (Ruta 27).
 * @returns {Promise<Object[]>} Provincias disponibles.
 */
async function obtenerProvinciasApi() {
    const respuesta = await api.get("/provincias");
    return respuesta.data;
}

