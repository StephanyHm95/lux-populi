/*
 * Este archivo reúne funciones para dar formato a los valores que se muestran
 * en la interfaz
 */

/**
 * Formatea un importe como euros usando la configuración regional española.
 * @param {number} valor Importe que se mostrará.
 * @returns {string} Importe formateado con el símbolo de euro.
 */
function formatearEuros(valor) {
    return `${formatearNumero(valor)} €`;
}

/**
 * Formatea un número con separadores y hasta dos decimales.
 * @param {number} valor Número que se mostrará.
 * @returns {string} Número formateado para la interfaz.
 */
function formatearNumero(valor) {
    return new Intl.NumberFormat("es-ES", {
        useGrouping: "always",
        maximumFractionDigits: 2
    }).format(valor);
}

/**
 * Presenta una franja en el formato «Lun 01/01 · 10:00–12:00».
 * @param {Object} franja Fecha, hora de inicio y hora de fin opcional.
 * @returns {string} Fecha y horario legibles.
 */
function formatearFranja(franja) {
    const [anio, mes, dia] = franja.fecha.split("-").map(Number);
    const fecha = new Date(anio, mes - 1, dia, 12)
        .toLocaleDateString("es-ES", {
            weekday: "short",
            day: "2-digit",
            month: "2-digit"
        })
        .replace(",", "");

    const horas = franja.horaFin
        ? `${franja.horaInicio}–${franja.horaFin}`
        : franja.horaInicio;
    return `${fecha.charAt(0).toUpperCase()}${fecha.slice(1)} · ${horas}`;
}
