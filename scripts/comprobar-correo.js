// Comprobar la configuración del correo sin enviar ningún mensaje.
const path = require("node:path");
const nodemailer = require("nodemailer");
const { emailValido } = require("../backend/servicios/email");

async function comprobarCorreo() {
    const entorno = require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });
    if (entorno.error && entorno.error.code !== "ENOENT") {
        console.error("No se pudo leer el archivo .env.");
        process.exitCode = 1;
        return;
    }

    const host = process.env.SMTP_HOST;
    const puerto = Number(process.env.SMTP_PUERTO);
    const emailEmpresa = process.env.EMAIL_EMPRESA;
    const usuario = process.env.SMTP_USUARIO;
    const contrasena = process.env.SMTP_CONTRASENA;
    const seguro = process.env.SMTP_SEGURO;
    const errores = [];

    if (!host || !host.trim()) errores.push("Falta SMTP_HOST.");
    if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) {
        errores.push("SMTP_PUERTO debe ser un entero entre 1 y 65535.");
    }
    if (!emailValido(emailEmpresa)) errores.push("EMAIL_EMPRESA debe ser un correo válido.");
    if (usuario && !contrasena) errores.push("Falta SMTP_CONTRASENA.");
    if (contrasena && !usuario) errores.push("Falta SMTP_USUARIO.");
    if (seguro !== undefined && seguro !== "true" && seguro !== "false") {
        errores.push("SMTP_SEGURO debe ser true o false, o no estar definido.");
    }
    if (errores.length) {
        for (const error of errores) console.error(error);
        process.exitCode = 1;
        return;
    }

    const opciones = {
        host,
        port: puerto,
        secure: seguro === undefined ? puerto === 465 : seguro === "true",
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 20000
    };
    if (usuario) opciones.auth = { user: usuario, pass: contrasena };

    let transporte;
    try {
        transporte = nodemailer.createTransport(opciones);
        await transporte.verify();
        console.log("Conexión SMTP comprobada. No se ha enviado ningún mensaje.");
    } catch (error) {
        const mensajes = {
            EAUTH: "No se pudo autenticar la cuenta SMTP.",
            EDNS: "No se pudo localizar el servidor SMTP.",
            ETIMEDOUT: "El servidor SMTP no respondió a tiempo.",
            ECONNECTION: "No se pudo conectar con el servidor SMTP.",
            ESOCKET: "No se pudo establecer la conexión SMTP. Revisa el puerto y el cifrado.",
            ETLS: "No se pudo establecer la conexión cifrada SMTP."
        };
        console.error(mensajes[error.code] || "No se pudo comprobar el correo. Revisa la configuración SMTP.");
        process.exitCode = 1;
    } finally {
        if (transporte) transporte.close();
    }
}

comprobarCorreo().catch(() => {
    console.error("No se pudo comprobar el correo. Revisa la configuración SMTP.");
    process.exitCode = 1;
});
