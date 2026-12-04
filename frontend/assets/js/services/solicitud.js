// Ruta 6: Consultar los parámetros económicos de la calculadora.
async function obtenerParametrosPresupuesto() {
    const respuesta = await api.get("/parametros");
    return respuesta.data;
}

// Ruta 7: Guardar los parámetros económicos de la calculadora.
async function guardarParametrosPresupuesto(datos) {
    const respuesta = await api.put("/parametros", datos);
    return respuesta.data;
}

// Ruta 8: Consultar los conceptos que se aplican al presupuesto.
async function obtenerConceptosPresupuesto() {
    const respuesta = await api.get("/conceptos");
    return respuesta.data;
}

// Ruta 9: Crear un concepto de presupuesto.
async function crearConceptoPresupuesto(datos) {
    const respuesta = await api.post("/conceptos", datos);
    return respuesta.data;
}

// Ruta 10: Modificar un concepto de presupuesto.
async function actualizarConceptoPresupuesto(id, datos) {
    const respuesta = await api.put(`/conceptos/${id}`, datos);
    return respuesta.data;
}

// Ruta 11: Eliminar un concepto de presupuesto.
async function eliminarConceptoPresupuesto(id) {
    const respuesta = await api.delete(`/conceptos/${id}`);
    return respuesta.data;
}

// Ruta 12: Obtener franjas libres
async function obtenerFranjasLibres(provincia) {
    const respuesta = await api.get("/franjas/libres", { params: { provincia } });
    return respuesta.data;
}

// Ruta 13: Listar los huecos del calendario con sus filtros.
async function obtenerFranjasCalendario(filtros) {
    const params = { ver: filtros.ver };
    if (filtros.provincia) {
        params.provincia = filtros.provincia;
    }

    const respuesta = await api.get("/franjas", { params });
    return respuesta.data;
}

// Ruta 14: Crear un hueco de visita.
async function crearFranjaApi(datos) {
    const respuesta = await api.post("/franjas", datos);
    return respuesta.data;
}

// Ruta 15: Eliminar un hueco que nunca haya tenido una solicitud.
async function eliminarFranjaApi(id) {
    const respuesta = await api.delete(`/franjas/${id}`);
    return respuesta.data;
}

// Ruta 16: Crear solicitud
async function crearSolicitud(datos) {
    const respuesta = await api.post("/solicitudes", datos);
    return respuesta.data;
}

// Ruta 17: Consultar la solicitud más reciente del cliente.
async function obtenerSolicitudMia() {
    const respuesta = await api.get("/solicitudes/mia");
    return respuesta.data;
}

// Ruta 18: Cambiar la franja de una solicitud propia.
async function cambiarFranjaSolicitud(id, datos) {
    const respuesta = await api.put(`/solicitudes/${id}/franja`, datos);
    return respuesta.data;
}

// Ruta 19: Cancelar una solicitud propia.
async function cancelarSolicitudApi(id) {
    const respuesta = await api.put(`/solicitudes/${id}/cancelar`);
    return respuesta.data;
}

// Ruta 20: Aceptar o rechazar el presupuesto.
async function responderPresupuestoApi(id, datos) {
    const respuesta = await api.put(`/solicitudes/${id}/respuesta`, datos);
    return respuesta.data;
}

// Ruta 21: Descargar presupuesto en PDF
async function descargarPresupuestoApi(id) {
    const respuesta = await api.get(`/solicitudes/${id}/presupuesto`, {
        responseType: "blob"
    });
    return respuesta.data;
}
// Ruta 22: Listar solicitudes del panel con sus filtros.
async function obtenerSolicitudesGestion(filtros) {
    const params = { estado: filtros.estado };
    if (filtros.provincia) {
        params.provincia = filtros.provincia;
    }

    const respuesta = await api.get("/gestion/solicitudes", { params });
    return respuesta.data;
}

// Ruta 23: Consultar el detalle administrativo de una solicitud.
async function obtenerDetalleSolicitudGestion(id) {
    const respuesta = await api.get(`/gestion/solicitudes/${id}`);
    return respuesta.data;
}

// Ruta 24: Enviar la solicitud al instalador por correo.
async function enviarSolicitudAlInstalador(id, datos) {
    const respuesta = await api.post(`/gestion/solicitudes/${id}/enviar`, datos);
    return respuesta.data;
}

// Ruta 25: Subir el presupuesto como multipart/form-data.
async function subirPresupuestoSolicitud(id, datos) {
    const respuesta = await api.post(`/gestion/solicitudes/${id}/presupuesto`, datos);
    return respuesta.data;
}


// Ruta 27: Consultar las provincias para los selectores del panel.
async function obtenerProvinciasApi() {
    const respuesta = await api.get("/provincias");
    return respuesta.data;
}



/* 
// Respuestas de ejemplo de las rutas 12 y 16.
const franjasLibresMock = [
    { id: 4, fecha: "2026-11-12", horaInicio: "10:00", horaFin: "12:00", provincia: "08" },
    { id: 5, fecha: "2026-11-14", horaInicio: "16:00", horaFin: "18:00", provincia: "08" }
];

// Mock ruta 12
async function obtenerFranjasLibres(provincia) {
    return franjasLibresMock
        .filter(franja => franja.provincia === provincia)
        .map(({ provincia: codigoProvincia, ...franja }) => ({ ...franja }));
}

// Mock ruta 16
async function crearSolicitud(datos) {
    const indiceFranja = franjasLibresMock.findIndex(franja => franja.id === datos.franjaId);

    if (indiceFranja === -1) {
        throw {
            response: {
                status: 409,
                data: {
                    error: "Ese hueco ya no está libre",
                    campo: "franjaId"
                }
            }
        };
    }

    if (franjasLibresMock[indiceFranja].provincia !== datos.codigoPostal.slice(0, 2)) {
        throw {
            response: {
                status: 400,
                data: {
                    error: "Ese hueco no es de tu provincia",
                    campo: "franjaId"
                }
            }
        };
    }

    franjasLibresMock.splice(indiceFranja, 1);
    return { id: 7, estado: "solicitada" };
}
 */
