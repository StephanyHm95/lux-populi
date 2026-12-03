/*
 * Este archivo reúne funciones para dar formato a los valores que se muestran
 * en la interfaz
 */
function formatearEuros(valor) {
    return `${formatearNumero(valor)} €`;
}

function formatearNumero(valor) {
    return new Intl.NumberFormat("es-ES", {
        useGrouping: "always",
        maximumFractionDigits: 2
    }).format(valor);
}

// Formatea una franja horaria en el formato "Lun 01/01 · 10:00–12:00"
function formatearFranja(franja) {
    const [anio, mes, dia] = franja.fecha.split("-").map(Number);
    const fecha = new Date(anio, mes - 1, dia, 12)
        .toLocaleDateString("es-ES", {
            weekday: "short",
            day: "2-digit",
            month: "2-digit"
        })
        .replace(",", "");

    // El listado de solicitudes solo incluye la hora de inicio; el detalle incluye ambas.
    const horario = franja.horaFin
        ? `${franja.horaInicio}–${franja.horaFin}`
        : franja.horaInicio;
    return `${fecha.charAt(0).toUpperCase()}${fecha.slice(1)} · ${horario}`;
}
