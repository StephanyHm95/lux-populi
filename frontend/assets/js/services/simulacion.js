
/**
 * Envía los datos de entrada y solicita una nueva simulación solar (Ruta 5).
 * @param {Object} datos Datos del formulario de la calculadora.
 * @returns {Promise<Object>} Resultado devuelto por la API.
 */
async function crearSimulacion(datos) {
    const respuesta = await api.post("/simulaciones", datos);
    return respuesta.data;
}

/**
 * Guarda en sessionStorage el resultado y los datos de entrada necesarios
 * para recuperar la simulación desde el área privada.
 * @param {Object} resultado Resultado de la simulación, con un identificador entero.
 * @param {Object} datosFormulario Datos de entrada de la calculadora.
 * @returns {void}
 * @throws {Error} Si la respuesta de la simulación no incluye un identificador válido.
 */
function guardarSimulacionParaRegistro(resultado, datosFormulario) {
    if (!resultado || !Number.isInteger(resultado.id)) {
        throw new Error("La respuesta de la simulación no tiene un identificador válido.");
    }

    const contexto = {
        resultado,
        tipoTejado: datosFormulario.tipoTejado,
        superficie: Number(datosFormulario.superficie),
        codigoPostal: datosFormulario.codigoPostal
    };

    sessionStorage.setItem(
        `lux-populi-simulacion-${resultado.id}`,
        JSON.stringify(contexto)
    );
}

/**
 * Recupera y valida el contexto de una simulación guardada en esta pestaña.
 * @param {number} id Identificador de la simulación.
 * @returns {Object|null} Contexto de simulación o `null` si no existe.
 * @throws {Error} Si el contenido almacenado no se puede leer o validar.
 */
function obtenerSimulacionParaRegistro(id) {
    const almacenada = sessionStorage.getItem(`lux-populi-simulacion-${id}`);
    if (!almacenada) {
        return null;
    }

    let contexto;
    try {
        contexto = JSON.parse(almacenada);
    } catch {
        throw new Error("No se pudieron leer los datos guardados de la simulación.");
    }

    if (
        !contexto
        || contexto.resultado?.id !== id
        || !["casa", "edificio"].includes(contexto.resultado.tipoInstalacion)
        || !["inclinado", "plano"].includes(contexto.tipoTejado)
        || typeof contexto.superficie !== "number"
        || typeof contexto.codigoPostal !== "string"
    ) {
        throw new Error("Los datos guardados de la simulación no tienen el formato esperado.");
    }

    return {
        ...contexto.resultado,
        tipoTejado: contexto.tipoTejado,
        superficie: contexto.superficie,
        codigoPostal: contexto.codigoPostal
    };
}
 

