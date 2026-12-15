console.log("Calendario.js cargado correctamente.");

const estadosCalendario = [
    "solicitada",
    "enviada",
    "presupuesto_enviado",
    "aceptado",
    "rechazado",
    "cancelada"
];

const app = Vue.createApp({
    /** @returns {Object} Estado del calendario, filtros y formulario de franjas. */
    data() {
        return {
            usuario: null,
            cargando: true,
            cargandoLista: false,
            idCargaLista: 0,
            mostrarFormularioNuevoHueco: false,
            enviando: false,
            eliminandoId: null,
            errorGeneral: "",
            mensajeExito: "",
            errores: {},
            provincias: [],
            franjas: [],
            filtros: {
                ver: "proximas",
                provincia: ""
            },
            formulario: {
                provincia: "",
                fecha: "",
                horaInicio: "",
                horaFin: ""
            }
        };
    },
    computed: {
        /** @returns {string} Fecha mínima permitida para crear una franja. */
        fechaMinima() {
            const hoy = new Date();
            const mes = String(hoy.getMonth() + 1).padStart(2, "0");
            const dia = String(hoy.getDate()).padStart(2, "0");
            return `${hoy.getFullYear()}-${mes}-${dia}`;
        }
    },
    /** Comprueba el rol y carga las provincias y las franjas del calendario. */
    created() {
        this.inicializar();
    },
    methods: {
        enlacePagina,
        formatearFranja,
        /**
         * Devuelve la etiqueta visible asociada a un estado de solicitud.
         * @param {string} estado Estado de la solicitud.
         * @returns {string} Etiqueta traducida o el valor original.
         */
        etiquetaEstado(estado) {
            return {
                solicitada: "Solicitada",
                enviada: "Enviada",
                presupuesto_enviado: "Presupuesto enviado",
                aceptado: "Aceptado",
                rechazado: "Rechazado",
                cancelada: "Cancelada"
            }[estado] || estado;
        },
        /**
         * Valida el acceso administrativo y carga los datos iniciales del calendario.
         * @returns {Promise<void>}
         */
        async inicializar() {
            try {
                this.usuario = await obtenerUsuario();
                if (
                    !this.usuario
                    || !Number.isInteger(this.usuario.id)
                    || typeof this.usuario.nombre !== "string"
                    || !["cliente", "admin"].includes(this.usuario.rol)
                ) {
                    throw new Error("La respuesta de sesión no tiene el formato esperado.");
                }

                if (this.usuario.rol !== "admin") {
                    window.location.assign(
                        this.usuario.rol === "cliente"
                            ? enlacePagina("miSolicitud")
                            : enlacePagina("login")
                    );
                    return;
                }

                const [provincias] = await Promise.all([
                    obtenerProvinciasApi(),
                    this.cargarFranjas()
                ]);
                if (
                    !Array.isArray(provincias)
                    || provincias.length !== 52
                    || provincias.some(provincia => (
                        typeof provincia.codigo !== "string"
                        || typeof provincia.nombre !== "string"
                    ))
                ) {
                    throw new Error("La respuesta de provincias no contiene las 52 provincias esperadas.");
                }
                this.provincias = provincias;
            } catch (error) {
                if (error.response?.status === 401) {
                    window.location.assign(enlacePagina("login"));
                } else {
                    this.errorGeneral = error.response?.data?.error
                        || error.message
                        || "No se pudo preparar el calendario. Inténtalo de nuevo.";
                }
            } finally {
                this.cargando = false;
            }
        },
        /**
         * Consulta y valida las franjas aplicando los filtros actuales.
         * @returns {Promise<void>}
         */
        async cargarFranjas() {
            const idCarga = ++this.idCargaLista;
            this.errorGeneral = "";
            this.cargandoLista = true;
            try {
                const franjas = await obtenerFranjasCalendario(this.filtros);
                if (idCarga !== this.idCargaLista) {
                    return;
                }
                if (
                    !Array.isArray(franjas)
                    || franjas.some(franja => (
                        !Number.isInteger(franja.id)
                        || typeof franja.fecha !== "string"
                        || typeof franja.horaInicio !== "string"
                        || typeof franja.horaFin !== "string"
                        || typeof franja.ocupada !== "boolean"
                        || typeof franja.provincia !== "string"
                        || (
                            franja.solicitud !== null
                            && (
                                !franja.solicitud
                                || !Number.isInteger(franja.solicitud.id)
                                || typeof franja.solicitud.cliente !== "string"
                                || typeof franja.solicitud.municipio !== "string"
                                || !estadosCalendario.includes(franja.solicitud.estado)
                            )
                        )
                    ))
                ) {
                    throw new Error("La respuesta del calendario no tiene el formato esperado.");
                }
                this.franjas = franjas;
            } catch (error) {
                if (idCarga !== this.idCargaLista) {
                    return;
                }
                if (error.response?.status === 401) {
                    window.location.assign(enlacePagina("login"));
                    return;
                }
                this.errorGeneral = error.response?.data?.error
                    || error.message
                    || "No se pudieron cargar los huecos. Inténtalo de nuevo.";
            } finally {
                if (idCarga === this.idCargaLista) {
                    this.cargandoLista = false;
                }
            }
        },
        /**
         * Aplica los filtros seleccionados y recarga el calendario.
         * @returns {Promise<void>}
         */
        aplicarFiltros() {
            this.mensajeExito = "";
            return this.cargarFranjas();
        },
        /**
         * Actualiza un filtro a partir de un evento del formulario.
         * @param {string} campo Filtro que se modifica.
         * @param {Event} evento Evento que contiene el nuevo valor.
         * @returns {Promise<void>}
         */
        actualizarFiltro(campo, evento) {
            if (campo === "ver") {
                this.filtros.ver = evento.target.value;
            } else if (campo === "provincia") {
                this.filtros.provincia = evento.target.value;
            }
            return this.aplicarFiltros();
        },
        /** Prepara y muestra el formulario para crear una franja. */
        iniciarNuevoHueco() {
            this.formulario = {
                provincia: "",
                fecha: "",
                horaInicio: "",
                horaFin: ""
            };
            this.errores = {};
            this.errorGeneral = "";
            this.mensajeExito = "";
            this.mostrarFormularioNuevoHueco = true;
            this.$nextTick(() => this.$refs.provinciaHueco?.focus());
        },
        /** Oculta el formulario de creación y restablece sus valores. */
        cancelarNuevoHueco() {
            this.mostrarFormularioNuevoHueco = false;
            this.formulario = {
                provincia: "",
                fecha: "",
                horaInicio: "",
                horaFin: ""
            };
            this.errores = {};
            this.$nextTick(() => this.$refs.botonCrearHueco?.focus());
        },
        /**
         * Limpia el error de un campo editado y el mensaje general.
         * @param {string} campo Nombre del campo.
         * @returns {void}
         */
        limpiarError(campo) {
            delete this.errores[campo];
            this.errorGeneral = "";
        },
        /**
         * Valida provincia, fecha y horas del formulario de nueva franja.
         * @returns {boolean} `true` si todos los campos son válidos.
         */
        validarFormulario() {
            this.errores = {};
            this.errorGeneral = "";
            const ahora = new Date();
            const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());

            if (!this.provincias.some(provincia => provincia.codigo === this.formulario.provincia)) {
                this.errores.provincia = "Selecciona una provincia.";
            }

            const fechaValida = /^\d{4}-\d{2}-\d{2}$/.test(this.formulario.fecha);
            if (!fechaValida) {
                this.errores.fecha = "Introduce una fecha válida.";
            } else {
                const [anio, mes, dia] = this.formulario.fecha.split("-").map(Number);
                const fechaCalendario = new Date(anio, mes - 1, dia);
                if (
                    fechaCalendario.getFullYear() !== anio
                    || fechaCalendario.getMonth() !== mes - 1
                    || fechaCalendario.getDate() !== dia
                    || fechaCalendario < hoy
                ) {
                    this.errores.fecha = "Elige una fecha futura o de hoy.";
                }
            }

            const formatoHora = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
            if (!formatoHora.test(this.formulario.horaInicio)) {
                this.errores.horaInicio = "Introduce una hora de inicio válida.";
            } else if (fechaValida) {
                const [anio, mes, dia] = this.formulario.fecha.split("-").map(Number);
                const [hora, minuto] = this.formulario.horaInicio.split(":").map(Number);
                if (new Date(anio, mes - 1, dia, hora, minuto) <= ahora) {
                    this.errores.fecha = "El hueco tiene que empezar en el futuro.";
                }
            }
            if (!formatoHora.test(this.formulario.horaFin)) {
                this.errores.horaFin = "Introduce una hora de fin válida.";
            } else if (
                formatoHora.test(this.formulario.horaInicio)
                && this.formulario.horaFin <= this.formulario.horaInicio
            ) {
                this.errores.horaFin = "La hora de fin tiene que ser posterior a la de inicio.";
            }

            return Object.keys(this.errores).length === 0;
        },
        /**
         * Asigna el error de API al campo correspondiente o al mensaje general.
         * @param {Error} error Error devuelto por la API.
         * @returns {void}
         */
        aplicarErrorApi(error) {
            const mensaje = error.response?.data?.error
                || error.message
                || "No se pudo crear el hueco. Inténtalo de nuevo.";
            const campo = error.response?.data?.campo;

            if (campo && Object.prototype.hasOwnProperty.call(this.formulario, campo)) {
                this.errores[campo] = mensaje;
            } else {
                this.errorGeneral = mensaje;
            }
        },
        /**
         * Crea una franja y actualiza el calendario tras confirmar la operación.
         * @returns {Promise<void>}
         */
        async crearFranja() {
            if (this.enviando || !this.validarFormulario()) {
                return;
            }

            this.enviando = true;
            try {
                const datos = {
                    provincia: this.formulario.provincia,
                    fecha: this.formulario.fecha,
                    horaInicio: this.formulario.horaInicio,
                    horaFin: this.formulario.horaFin
                };
                const franja = await crearFranjaApi(datos);
                if (
                    !franja
                    || !Number.isInteger(franja.id)
                    || franja.fecha !== datos.fecha
                    || franja.horaInicio !== datos.horaInicio
                    || franja.horaFin !== datos.horaFin
                    || franja.ocupada !== false
                ) {
                    throw new Error("La respuesta al crear el hueco no tiene el formato esperado.");
                }

                this.formulario = {
                    provincia: "",
                    fecha: "",
                    horaInicio: "",
                    horaFin: ""
                };
                this.filtros.provincia = datos.provincia;
                this.filtros.ver = "proximas";
                await this.cargarFranjas();
                this.mensajeExito = "El hueco se ha creado correctamente.";
                this.mostrarFormularioNuevoHueco = false;
                await this.$nextTick();
                this.$refs.botonCrearHueco?.focus();
            } catch (error) {
                this.aplicarErrorApi(error);
            } finally {
                this.enviando = false;
            }
        },
        /**
         * Elimina una franja libre tras solicitar confirmación.
         * @param {Object} franja Franja que se desea eliminar.
         * @returns {Promise<void>}
         */
        async eliminarFranja(franja) {
            if (
                this.eliminandoId !== null
                || franja.ocupada
                || franja.solicitud
                || !window.confirm(`¿Seguro que quieres eliminar el hueco del ${formatearFranja(franja)}?`)
            ) {
                return;
            }

            this.errorGeneral = "";
            this.mensajeExito = "";
            this.eliminandoId = franja.id;
            try {
                await eliminarFranjaApi(franja.id);
                await this.cargarFranjas();
                this.mensajeExito = "El hueco se ha eliminado correctamente.";
            } catch (error) {
                this.errorGeneral = error.response?.data?.error
                    || error.message
                    || "No se pudo eliminar el hueco. Inténtalo de nuevo.";
            } finally {
                this.eliminandoId = null;
            }
        }
    }
});

app.component("header-component", HeaderComponent);
app.component("footer-component", FooterComponent);
app.component("chat-component", ChatComponent);
app.mount("#app");
