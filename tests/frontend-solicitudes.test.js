// Ejecuta los scripts del navegador con respuestas de API controladas, sin MySQL ni correo.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { File } = require("node:buffer");

function abrirPagina(responder, pagina = "solicitudes") {
    let opciones;
    const llamadas = [], descargas = [], redirecciones = [], archivos = [];
    const api = Object.fromEntries(["get", "post", "put", "delete"].map(metodo => [
        metodo,
        async (...argumentos) => {
            llamadas.push({ metodo, argumentos });
            return { data: await responder(metodo, ...argumentos) };
        }
    ]));
    const contexto = vm.createContext({
        api, Blob, File, FormData, URLSearchParams,
        console: { log() {} },
        enlacePagina: nombre => `/pagina/${nombre}`,
        HeaderComponent: {}, FooterComponent: {}, ChatComponent: {},
        Vue: { createApp(configuracion) {
            opciones = configuracion;
            return { component() {}, mount() {} };
        } },
        window: {
            location: { assign: destino => redirecciones.push(destino) },
            confirm: () => true,
            setTimeout: funcion => funcion()
        },
        URL: {
            createObjectURL: archivo => { archivos.push(archivo); return "blob:presupuesto"; },
            revokeObjectURL() {}
        },
        document: {
            body: { appendChild() {} },
            createElement: () => ({ click() { descargas.push(this.download); }, remove() {} })
        }
    });
    for (const archivo of ["utils/formatters.js", "utils/validators.js", "services/solicitud.js", `pages/${pagina}.js`]) {
        const ruta = path.join(__dirname, "../frontend/assets/js", archivo);
        vm.runInContext(fs.readFileSync(ruta, "utf8"), contexto, { filename: ruta });
    }
    const app = opciones.data();
    for (const [nombre, metodo] of Object.entries(opciones.methods)) app[nombre] = metodo.bind(app);
    app.$refs = { pdfInput: { value: "presupuesto.pdf" } };
    return { app, llamadas, descargas, redirecciones, archivos };
}

function fallo(status, error, blob = false) {
    const cuerpo = { error };
    return { response: { status, data: blob ? new Blob([JSON.stringify(cuerpo)], { type: "application/json" }) : cuerpo } };
}

function detalle(estado = "solicitada") {
    return {
        id: 47, estado,
        accionesPermitidas: estado === "solicitada" ? ["enviar", "cancelar"] : estado === "enviada" ? ["cancelar", "subir_presupuesto"] : [],
        cliente: { nombre: "Cliente", apellidos: "Prueba", email: "cliente@example.test", telefono: "600000001" },
        direccion: "Calle de prueba 1", municipio: "Barcelona", provincia: "Barcelona", codigoPostal: "08001",
        sePuedeModificar: estado === "solicitada",
        franja: { id: 8, fecha: "2026-12-10", horaInicio: "10:00", horaFin: "11:00" },
        simulacion: { tipoInstalacion: "casa", tipoTejado: "plano" },
        presupuesto: estado === "presupuesto_enviado" ? { id: 3, importe: 1200.5 } : null
    };
}

function fila(estado = "solicitada") {
    // La ruta 22 devuelve horaInicio, sin horaFin.
    return { id: 47, cliente: "Cliente Prueba", municipio: "Barcelona", provincia: "Barcelona", tipoInstalacion: "casa", fecha: "2026-12-10", horaInicio: "10:00", estado };
}

test("el panel consulta el listado filtrado y el detalle reales sin exigir horaFin en la lista", async () => {
    const { app, llamadas } = abrirPagina((metodo, url) => url === "/gestion/solicitudes" ? [fila()] : detalle());
    app.filtros = { estado: "solicitada", provincia: "08" };
    await app.cargarSolicitudes();
    await app.verSolicitud(47);
    assert.equal(app.errorGeneral, "");
    assert.equal(app.solicitudes[0].id, 47);
    assert.equal(app.detalle.id, 47);
    assert.equal(llamadas[0].argumentos[0], "/gestion/solicitudes");
    assert.equal(JSON.stringify(llamadas[0].argumentos[1]), JSON.stringify({ params: { estado: "solicitada", provincia: "08" } }));
    assert.equal(llamadas[1].argumentos[0], "/gestion/solicitudes/47");
    assert.match(app.formatearFranja(app.solicitudes[0]), / · 10:00$/);
    assert.match(app.formatearFranja(app.detalle.franja), /10:00–11:00$/);
});

test("el listado distingue filtros sin resultados de un fallo y no muestra datos de ejemplo", async () => {
    let status = 200;
    const { app } = abrirPagina(() => {
        if (status === 200) return [];
        throw fallo(status, "Consulta no disponible");
    });
    app.solicitudes = [fila()];
    await app.cargarSolicitudes();
    assert.equal(app.solicitudes.length, 0);
    assert.equal(app.errorGeneral, "");
    status = 404;
    await app.cargarSolicitudes();
    assert.equal(app.solicitudes.length, 0);
    assert.equal(app.errorGeneral, "Consulta no disponible");
});

test("enviar correo actualiza estado y acciones desde la API y bloquea un segundo envío", async () => {
    const { app, llamadas } = abrirPagina((metodo, url) => {
        if (metodo === "post") return { estado: "enviada" };
        return url === "/gestion/solicitudes" ? [fila("enviada")] : detalle("enviada");
    });
    app.detalle = detalle();
    app.formulario.emailInstalador = " instalador@example.test ";
    await app.enviarAlInstalador();
    assert.equal(llamadas[0].argumentos[0], "/gestion/solicitudes/47/enviar");
    assert.equal(llamadas[0].argumentos[1].emailInstalador, "instalador@example.test");
    assert.equal(app.detalle.estado, "enviada");
    assert.equal(app.solicitudes[0].estado, "enviada");
    assert.ok(app.detalle.accionesPermitidas.includes("subir_presupuesto"));
    assert.match(app.mensajeExito, /enviado/);
    await app.enviarAlInstalador();
    assert.equal(llamadas.filter(llamada => llamada.metodo === "post").length, 1);
});

test("un fallo de correo conserva la solicitud y no anuncia éxito ni repite el envío", async () => {
    const { app, llamadas } = abrirPagina(() => { throw fallo(503, "No se pudo enviar el correo"); });
    app.detalle = detalle();
    app.formulario.emailInstalador = "instalador@example.test";
    app.mensajeExito = "Operación anterior";
    await app.enviarAlInstalador();
    assert.equal(app.detalle.estado, "solicitada");
    assert.equal(app.mensajeExito, "");
    assert.equal(app.errorGeneral, "No se pudo enviar el correo");
    assert.equal(app.accionEnCurso, "");
    assert.equal(llamadas.length, 1);
});

test("la subida envía importe y PDF real aunque el navegador no indique su tipo", async () => {
    const { app, llamadas } = abrirPagina((metodo, url) => {
        if (metodo === "post") return { estado: "presupuesto_enviado" };
        return url === "/gestion/solicitudes" ? [fila("presupuesto_enviado")] : detalle("presupuesto_enviado");
    });
    app.detalle = detalle("enviada");
    app.formulario.importe = "1200.50";
    app.formulario.pdf = new File(["%PDF-1.7\nprueba"], "oferta.PDF");
    await app.subirPresupuesto();
    const [url, datos] = llamadas[0].argumentos;
    assert.equal(url, "/gestion/solicitudes/47/presupuesto");
    assert.ok(datos instanceof FormData);
    assert.equal(datos.get("importe"), "1200.50");
    assert.equal(datos.get("pdf").name, "oferta.PDF");
    assert.equal(datos.get("pdf").type, "application/pdf");
    assert.equal(await datos.get("pdf").text(), "%PDF-1.7\nprueba");
    assert.equal(app.detalle.estado, "presupuesto_enviado");
    assert.equal(app.detalle.presupuesto.importe, 1200.5);
    assert.equal(app.detalle.accionesPermitidas.length, 0);
    assert.equal(app.$refs.pdfInput.value, "");
});

test("la subida rechaza importes fuera del contrato, tipo incorrecto y más de 5 MB", async () => {
    const pdf = new File(["%PDF-1.7"], "oferta.pdf", { type: "application/pdf" });
    const casos = [
        ["12.345", pdf, "importe"], ["100000000", pdf, "importe"], ["0", pdf, "importe"],
        ["10", new File(["texto"], "oferta.txt", { type: "application/pdf" }), "pdf"],
        ["10", new File(["texto"], "oferta.pdf", { type: "text/plain" }), "pdf"],
        ["10", new File([new Uint8Array(5 * 1024 * 1024 + 1)], "oferta.pdf", { type: "application/pdf" }), "pdf"]
    ];
    for (const [importe, archivo, campo] of casos) {
        const { app, llamadas } = abrirPagina(() => { throw new Error("No debe enviar datos inválidos"); });
        app.detalle = detalle("enviada");
        app.formulario.importe = importe;
        app.formulario.pdf = archivo;
        await app.subirPresupuesto();
        assert.ok(app.errores[campo], `${importe} / ${archivo.name}`);
        assert.equal(llamadas.length, 0);
    }
});

test("un detalle pendiente no se reabre después de cambiar los filtros", async () => {
    let terminarDetalle;
    const { app } = abrirPagina((metodo, url) => url === "/gestion/solicitudes"
        ? [] : new Promise(resolve => { terminarDetalle = resolve; }));
    const carga = app.verSolicitud(47);
    await app.actualizarFiltro("estado", { target: { value: "cancelada" } });
    terminarDetalle(detalle());
    await carga;
    assert.equal(app.detalle, null);
    assert.equal(app.filtros.estado, "cancelada");
    assert.equal(app.cargandoDetalle, false);
});

test("una operación guardada conserva el aviso si falla el refresco del detalle", async () => {
    const { app } = abrirPagina((metodo, url) => {
        if (metodo === "post") return { estado: "enviada" };
        if (url === "/gestion/solicitudes") return [fila("enviada")];
        throw fallo(500, "No se pudo recargar el detalle");
    });
    app.detalle = detalle();
    app.formulario.emailInstalador = "instalador@example.test";
    await app.enviarAlInstalador();
    assert.equal(app.errorGeneral, "No se pudo recargar el detalle");
    assert.match(app.mensajeExito, /enviado/);
    assert.equal(app.detalle, null);
    assert.equal(app.solicitudes[0].estado, "enviada");
});

for (const pagina of ["solicitudes", "mi-solicitud"]) {
    function seleccionar(app) { app[pagina === "solicitudes" ? "detalle" : "solicitud"] = detalle("presupuesto_enviado"); }

    test(`${pagina}: descarga PDF por la ruta privada con el nombre de la solicitud`, async () => {
        const pdf = new Blob(["%PDF-1.7\nprueba"], { type: "application/pdf" });
        const { app, llamadas, descargas, archivos } = abrirPagina(() => pdf, pagina);
        seleccionar(app);
        await app.descargarPresupuesto();
        assert.equal(llamadas[0].argumentos[0], "/solicitudes/47/presupuesto");
        assert.equal(llamadas[0].argumentos[1].responseType, "blob");
        assert.deepEqual(descargas, ["presupuesto-47.pdf"]);
        assert.equal(archivos[0], pdf);
        assert.equal(app.errorGeneral, "");
    });

    test(`${pagina}: muestra errores Blob, detecta sesión caducada y no guarda HTML como PDF`, async () => {
        let modo = 404;
        const { app, descargas, redirecciones } = abrirPagina(() => {
            if (modo === 200) return new Blob(["<html>Error</html>"], { type: "text/html" });
            throw fallo(modo, modo === 401 ? "Sesión caducada" : "No se encontró el PDF", true);
        }, pagina);
        seleccionar(app);
        await app.descargarPresupuesto();
        assert.equal(app.errorGeneral, "No se encontró el PDF");
        modo = 401;
        await app.descargarPresupuesto();
        assert.deepEqual(redirecciones, ["/pagina/login"]);
        modo = 200;
        await app.descargarPresupuesto();
        assert.match(app.errorGeneral, /formato esperado/);
        assert.equal(descargas.length, 0);
    });
}
