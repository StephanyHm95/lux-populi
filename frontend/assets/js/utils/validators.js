/*
 * Este archivo reúne funciones para validar los datos introducidos
 * en los formularios antes de enviarlos al servidor.
 */


/**
 * Comprueba que el código postal tenga cinco dígitos y un prefijo provincial español.
 * @param {*} cp Valor que se desea validar.
 * @returns {boolean} `true` si el código postal es válido.
 */
function validarCodigoPostal(cp) {
    if (typeof cp !== "string" || !/^\d{5}$/.test(cp)) {
        return false;
    }

    const codigoProvincia = Number(cp.slice(0, 2));
    return codigoProvincia >= 1 && codigoProvincia <= 52;
}


/**
 * Comprueba el formato básico de una dirección de correo electrónico.
 * @param {*} email Valor que se desea validar.
 * @returns {boolean} `true` si el correo tiene el formato esperado.
 */
function validarEmail(email) {
    return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}


/**
 * Comprueba que el teléfono contenga exactamente nueve dígitos.
 * @param {*} telefono Valor que se desea validar.
 * @returns {boolean} `true` si el teléfono es válido.
 */
function validarTelefono(telefono) {
    return typeof telefono === "string" && /^\d{9}$/.test(telefono.trim());
}


/**
 * Comprueba que la contraseña tenga al menos ocho caracteres.
 * @param {*} password Valor que se desea validar.
 * @returns {boolean} `true` si cumple la longitud mínima.
 */
function validarPassword(password) {
    return typeof password === "string" && password.length >= 8;
}

/**
 * Comprueba que dos contraseñas sean cadenas idénticas.
 * @param {*} password Primera contraseña.
 * @param {*} password2 Segunda contraseña.
 * @returns {boolean} `true` si ambas contraseñas coinciden.
 */
function validarPasswordsCoinciden(password, password2) {
    return typeof password === "string"
        && typeof password2 === "string"
        && password === password2;
}

/**
 * Comprueba que el texto no esté vacío y respete la longitud máxima.
 * @param {*} texto Texto que se desea validar.
 * @param {number} longitudMaxima Número máximo de caracteres.
 * @returns {boolean} `true` si el texto cumple ambas condiciones.
 */
function validarTexto(texto, longitudMaxima) {
    if (
        typeof texto !== "string"
        || !Number.isInteger(longitudMaxima)
        || longitudMaxima < 1
    ) {
        return false;
    }

    const textoRecortado = texto.trim();

    return textoRecortado.length > 0
        && textoRecortado.length <= longitudMaxima;
}

/**
 * Comprueba que el valor represente un número finito mayor que cero.
 * @param {*} valor Valor que se desea validar.
 * @returns {boolean} `true` si el número es positivo.
 */
function validarNumeroPositivo(valor) {
    if (typeof valor !== "number" && typeof valor !== "string") {
        return false;
    }

    const numero = Number(valor);
    return Number.isFinite(numero) && numero > 0;
}

/**
 * Comprueba que el valor sea un entero igual o superior al mínimo indicado.
 * @param {*} valor Valor que se desea validar.
 * @param {number} minimo Límite inferior incluido.
 * @returns {boolean} `true` si el valor cumple los requisitos.
 */
function validarEnteroMinimo(valor, minimo) {
    if (
        (typeof valor !== "number" && typeof valor !== "string")
        || (typeof valor === "string" && valor.trim() === "")
        || !Number.isInteger(minimo)
    ) {
        return false;
    }

    const numero = Number(valor);

    return Number.isFinite(numero)
        && Number.isInteger(numero)
        && numero >= minimo;
}