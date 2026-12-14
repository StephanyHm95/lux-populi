// Estas pruebas usan una base de datos temporal y no cambian los datos del proyecto.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const mysql = require("mysql2/promise");
require("dotenv").config({ quiet: true });

test("cierre del backend con sesiones, parámetros y franjas en MySQL", { timeout: 120000 }, async t => {
    assert.ok(["localhost", "127.0.0.1", "::1"].includes(process.env.DB_HOST), "Las pruebas solo se ejecutan en MySQL local");
    const nombrePruebas = "luxpopuli_pruebas_" + process.pid + "_" + Date.now();
    const nombreAnterior = process.env.DB_NOMBRE;
    let administracion, db, servidor, baseCreada = false;
    try {
        administracion = await mysql.createConnection({
            host: process.env.DB_HOST, port: Number(process.env.DB_PUERTO),
            user: process.env.DB_USER, password: process.env.DB_CONTRASENA
        });
        await administracion.query("CREATE DATABASE `" + nombrePruebas + "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        baseCreada = true;
        process.env.DB_NOMBRE = nombrePruebas;
        db = require("../backend/db");
        const sql = await fs.readFile(path.join(__dirname, "../database/luxpopuli.sql"), "utf8");
        const conexion = await db.getConnection();
        try {
            await conexion.query("SET FOREIGN_KEY_CHECKS = 0");
            for (const tabla of sql.matchAll(/CREATE TABLE `[\s\S]*?;/g)) await conexion.query(tabla[0]);
            await conexion.query("SET FOREIGN_KEY_CHECKS = 1");
            for (const tabla of ["provincia", "parametro"]) {
                const insertar = sql.match(new RegExp("INSERT INTO `" + tabla + "` VALUES[\\s\\S]*?;"));
                assert.ok(insertar, "Faltan los datos iniciales de " + tabla);
                await conexion.query(insertar[0]);
            }
        } finally {
            conexion.release();
        }

        const express = require("express");
        const session = require("express-session");
        const bcrypt = require("bcryptjs");
        const password = "Prueba2026!";
        const hash = await bcrypt.hash(password, 4);
        const usuarios = {};
        for (const rol of ["cliente", "admin"]) {
            const email = "cierre-" + rol + "@example.test";
            const [insertar] = await db.query(
                "INSERT INTO usuario (nombre, apellidos, email, telefono, password_hash, rol) VALUES (?, 'Prueba', ?, '600000001', ?, ?)",
                [rol, email, hash, rol]
            );
            usuarios[rol] = { id: insertar.insertId, email, password };
        }
        const app = express();
        app.use(express.json());
        app.use(session({ secret: "cierre-backend-pruebas-locales", resave: false, saveUninitialized: false }));
        app.get("/sesion-de-prueba", (req, res) => {
            req.session.anonima = true;
            res.json({ ok: true });
        });
        app.use("/api/auth", require("../backend/rutas/auth"));
        app.use("/api/parametros", require("../backend/rutas/parametros"));
        app.use("/api/franjas", require("../backend/rutas/franjas"));
        servidor = await new Promise((resolve, reject) => {
            const local = app.listen(0, "127.0.0.1", () => resolve(local));
            local.once("error", reject);
        });
        const base = "http://127.0.0.1:" + servidor.address().port;
        async function pedir(ruta, datos, cookie, metodo) {
            const headers = {};
            if (datos !== undefined) headers["Content-Type"] = "application/json";
            if (cookie) headers.Cookie = cookie;
            const respuesta = await fetch(base + ruta, {
                method: metodo || (datos === undefined ? "GET" : "POST"), headers,
                body: datos === undefined ? undefined : JSON.stringify(datos), signal: AbortSignal.timeout(20000)
            });
            return {
                status: respuesta.status, body: await respuesta.json(),
                cookie: respuesta.headers.get("set-cookie")?.split(";")[0]
            };
        }
        async function iniciarSesion(rol, cookie) {
            const usuario = usuarios[rol];
            const respuesta = await pedir("/api/auth/login", { email: usuario.email, password }, cookie);
            assert.equal(respuesta.status, 200);
            assert.ok(respuesta.cookie, "El login debe devolver una cookie de sesión");
            assert.equal(respuesta.body.id, usuario.id);
            assert.equal(respuesta.body.rol, rol);
            return respuesta.cookie;
        }
        async function leerValores() {
            const [filas] = await db.query("SELECT clave, valor FROM parametro ORDER BY clave");
            return filas.map(fila => ({ clave: fila.clave, valor: Number(fila.valor) }));
        }
        async function fechaFutura(dias) {
            const [[fila]] = await db.query("SELECT DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL ? DAY), '%Y-%m-%d') AS fecha", [dias]);
            return fila.fecha;
        }

        await t.test("el login renueva la sesión anónima y permite consultar la cuenta", async () => {
            const anonima = await pedir("/sesion-de-prueba");
            assert.equal(anonima.status, 200);
            assert.ok(anonima.cookie);
            const cookie = await iniciarSesion("cliente", anonima.cookie);
            assert.notEqual(cookie, anonima.cookie);
            assert.equal((await pedir("/api/auth/yo", undefined, anonima.cookie)).status, 401);
            const actual = await pedir("/api/auth/yo", undefined, cookie);
            assert.equal(actual.status, 200);
            assert.equal(actual.body.id, usuarios.cliente.id);
            assert.equal(actual.body.rol, "cliente");
        });

        await t.test("volver a iniciar sesión con la misma cuenta invalida la cookie anterior", async () => {
            const anterior = await iniciarSesion("cliente");
            const nueva = await iniciarSesion("cliente", anterior);
            assert.notEqual(nueva, anterior);
            assert.equal((await pedir("/api/auth/yo", undefined, anterior)).status, 401);
            assert.equal((await pedir("/api/auth/yo", undefined, nueva)).status, 200);
        });

        await t.test("pasar de cliente a administrador cambia la cookie y sus permisos", async () => {
            const cliente = await iniciarSesion("cliente");
            assert.equal((await pedir("/api/parametros", undefined, cliente)).status, 403);
            const admin = await iniciarSesion("admin", cliente);
            assert.notEqual(admin, cliente);
            assert.equal((await pedir("/api/auth/yo", undefined, cliente)).status, 401);
            assert.equal((await pedir("/api/parametros", undefined, cliente)).status, 401);
            const actual = await pedir("/api/auth/yo", undefined, admin);
            assert.equal(actual.status, 200);
            assert.equal(actual.body.id, usuarios.admin.id);
            assert.equal(actual.body.rol, "admin");
            assert.equal((await pedir("/api/parametros", undefined, admin)).status, 200);
        });

        await t.test("un login incorrecto conserva la sesión que ya estaba abierta", async () => {
            const admin = await iniciarSesion("admin");
            const fallo = await pedir("/api/auth/login", { email: usuarios.cliente.email, password: "Incorrecta2026!" }, admin);
            assert.equal(fallo.status, 401);
            const actual = await pedir("/api/auth/yo", undefined, admin);
            assert.equal(actual.status, 200);
            assert.equal(actual.body.id, usuarios.admin.id);
            assert.equal(actual.body.rol, "admin");
            assert.equal((await pedir("/api/parametros", undefined, admin)).status, 200);
        });

        const admin = await iniciarSesion("admin");
        await t.test("se guardan los parámetros válidos y los límites de DECIMAL(10,4)", async () => {
            const casos = [
                { precioKwp: 1500, potenciaPanel: 0.45, precioLuz: 0.22, precioCompensacion: 0.08 },
                { precioKwp: 999999.9999, potenciaPanel: 0.0001, precioLuz: 0.1234, precioCompensacion: 0.0001 }
            ];
            for (const datos of casos) {
                const respuesta = await pedir("/api/parametros", datos, admin, "PUT");
                assert.equal(respuesta.status, 200);
                assert.deepEqual(respuesta.body, datos);
                const consulta = await pedir("/api/parametros", undefined, admin);
                assert.equal(consulta.status, 200);
                assert.deepEqual(consulta.body, datos);
            }
        });

        await t.test("un segundo parámetro fuera de rango o precisión no modifica ninguno", async () => {
            const anteriores = await leerValores();
            for (const potenciaPanel of [1000000, 0.00001]) {
                const respuesta = await pedir("/api/parametros", {
                    precioKwp: 1700, potenciaPanel, precioLuz: 0.25, precioCompensacion: 0.09
                }, admin, "PUT");
                assert.equal(respuesta.status, 400, "potenciaPanel=" + potenciaPanel);
                assert.equal(respuesta.body.campo, "potenciaPanel");
                assert.deepEqual(await leerValores(), anteriores);
            }
        });

        await t.test("un fallo de MySQL en el segundo parámetro deshace todos los cambios", async () => {
            const anteriores = await leerValores();
            assert.notEqual(anteriores.find(fila => fila.clave === "precio_kwp").valor, 1700);
            await db.query(`CREATE TRIGGER bloquear_segundo_parametro BEFORE UPDATE ON parametro
                FOR EACH ROW BEGIN
                    IF OLD.clave = 'potencia_panel' THEN
                        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Fallo de prueba en el segundo parametro';
                    END IF;
                END`);
            try {
                const respuesta = await pedir("/api/parametros", {
                    precioKwp: 1700, potenciaPanel: 0.5, precioLuz: 0.25, precioCompensacion: 0.09
                }, admin, "PUT");
                assert.equal(respuesta.status, 500);
                assert.deepEqual(await leerValores(), anteriores);
            } finally {
                await db.query("DROP TRIGGER bloquear_segundo_parametro");
            }
        });

        await t.test("la consulta de franjas rechaza provincias inválidas y acepta 08", async () => {
            for (const consulta of ["provincia=53", "provincia=abc", "provincia=00", "provincia=008", "provincia=08&provincia=28"]) {
                const respuesta = await pedir("/api/franjas/libres?" + consulta);
                assert.equal(respuesta.status, 400, consulta);
                assert.equal(respuesta.body.campo, "provincia");
                const gestion = await pedir("/api/franjas?" + consulta, undefined, admin);
                assert.equal(gestion.status, 400, consulta);
                assert.equal(gestion.body.campo, "provincia");
            }
            const fecha = await fechaFutura(30);
            for (const provincia of ["53", "abc", "00", "008", ["08", "28"]]) {
                const respuesta = await pedir("/api/franjas", { provincia, fecha, horaInicio: "09:00", horaFin: "10:00" }, admin);
                assert.equal(respuesta.status, 400, JSON.stringify(provincia));
                assert.equal(respuesta.body.campo, "provincia");
            }
            assert.equal((await pedir("/api/franjas", undefined, admin)).status, 200);
            const alta = await pedir("/api/franjas", { provincia: "08", fecha, horaInicio: "09:00", horaFin: "10:00" }, admin);
            assert.equal(alta.status, 201);
            const respuesta = await pedir("/api/franjas/libres?provincia=08");
            assert.equal(respuesta.status, 200);
            assert.ok(Array.isArray(respuesta.body));
            assert.ok(respuesta.body.some(franja => franja.id === alta.body.id && franja.fecha === fecha && franja.horaInicio === "09:00"));
            const gestion = await pedir("/api/franjas?provincia=08", undefined, admin);
            assert.equal(gestion.status, 200);
            assert.ok(gestion.body.some(franja => franja.id === alta.body.id));
        });

        await t.test("dos altas simultáneas solapadas guardan una sola franja", async () => {
            const fecha = await fechaFutura(31);
            await db.query("CREATE TRIGGER retrasar_alta_franja BEFORE INSERT ON franja FOR EACH ROW SET @pausa_prueba_franja = SLEEP(0.25)");
            try {
                const respuestas = await Promise.all([
                    pedir("/api/franjas", { provincia: "08", fecha, horaInicio: "10:00", horaFin: "12:00" }, admin),
                    pedir("/api/franjas", { provincia: "08", fecha, horaInicio: "11:00", horaFin: "13:00" }, admin)
                ]);
                assert.deepEqual(respuestas.map(respuesta => respuesta.status).sort((a, b) => a - b), [201, 409]);
                const [[cuenta]] = await db.query(
                    "SELECT COUNT(*) AS total FROM franja f JOIN provincia p ON p.id = f.provincia_id WHERE p.codigo = '08' AND f.fecha = ?",
                    [fecha]
                );
                assert.equal(cuenta.total, 1);
            } finally {
                await db.query("DROP TRIGGER retrasar_alta_franja");
            }
        });

        await t.test("las franjas adyacentes y de distintas provincias se pueden guardar", async () => {
            const fecha = await fechaFutura(32);
            const respuestas = await Promise.all([
                pedir("/api/franjas", { provincia: "08", fecha, horaInicio: "10:00", horaFin: "12:00" }, admin),
                pedir("/api/franjas", { provincia: "08", fecha, horaInicio: "12:00", horaFin: "14:00" }, admin),
                pedir("/api/franjas", { provincia: "28", fecha, horaInicio: "10:00", horaFin: "12:00" }, admin)
            ]);
            assert.deepEqual(respuestas.map(respuesta => respuesta.status), [201, 201, 201]);
            const [cuentas] = await db.query(
                "SELECT p.codigo, COUNT(*) AS total FROM franja f JOIN provincia p ON p.id = f.provincia_id WHERE f.fecha = ? GROUP BY p.codigo ORDER BY p.codigo",
                [fecha]
            );
            assert.deepEqual(cuentas.map(fila => ({ codigo: fila.codigo, total: fila.total })), [
                { codigo: "08", total: 2 }, { codigo: "28", total: 1 }
            ]);
        });
    } finally {
        const erroresLimpieza = [];
        async function limpiar(operacion) {
            try { await operacion(); } catch (error) { erroresLimpieza.push(error); }
        }
        if (servidor) await limpiar(() => new Promise((resolve, reject) => {
            servidor.close(error => error ? reject(error) : resolve());
            servidor.closeAllConnections();
        }));
        if (db) await limpiar(() => db.end());
        if (baseCreada) await limpiar(async () => {
            assert.match(nombrePruebas, /^luxpopuli_pruebas_\d+_\d+$/);
            await administracion.query("DROP DATABASE `" + nombrePruebas + "`");
        });
        if (administracion) await limpiar(() => administracion.end());
        if (nombreAnterior === undefined) delete process.env.DB_NOMBRE;
        else process.env.DB_NOMBRE = nombreAnterior;
        if (erroresLimpieza.length) throw new AggregateError(erroresLimpieza, "No se pudieron limpiar todos los datos temporales de la prueba");
    }
});
