console.log("Solicitudes.js cargado correctamente.");

const estadosSolicitudAdmin = [
    "solicitada",
    "enviada",
    "presupuesto_enviado",
    "aceptado",
    "rechazado",
    "cancelada"
];
const accionesSolicitudAdmin = ["enviar", "cancelar", "subir_presupuesto"];
const tamanoMaximoPdf = 5 * 1024 * 1024;

const app = Vue.createApp({
    data() {
        return {
            usuario: null,
            cargando: true,
            cargandoLista: false,
            idCargaLista: 0,
            cargandoDetalle: false,
            idCargaDetalle: 0,
            errorGeneral: "",
            mensajeExito: "",
            estados: estadosSolicitudAdmin,
            provincias: [],
            solicitudes: [],
            filtros: {
                estado: "todos",
                provincia: ""
            },
            detalle: null,
            formulario: {
                emailInstalador: "",
                importe: "",
                pdf: null
            },
            errores: {},
            accionEnCurso: ""
        };
    },
    computed: {
        datosSimulacion() {
            if (!this.detalle) {
                return [];
            }

            const simulacion = this.detalle.simulacion;
            const campos = [
                ["Tipo de instalación", this.etiquetaTipo(simulacion.tipoInstalacion)],
                ["Código postal", simulacion.codigoPostal],
                ["Tipo de tejado", simulacion.tipoTejado === "inclinado" ? "Inclinado" : "Plano"],
                ["Superficie", this.formatearMedida(simulacion.superficie, "m²")],
                ["Consumo mensual", this.formatearMedida(simulacion.consumoMensual, "kWh/mes")],
                ["Número de viviendas", simulacion.numViviendas],
                ["Consumo por vivienda", this.formatearMedida(simulacion.consumoVivienda, "kWh/mes")],
                ["Incluye zonas comunes", simulacion.incluirZonasComunes],
                ["Consumo de zonas comunes", this.formatearMedida(simulacion.consumoZonasComunes, "kWh/mes")],
                ["Paneles", simulacion.panelesFinales],
                ["Potencia instalada", this.formatearMedida(simulacion.potenciaInstalada, "kWp")],
                ["El tejado limita la instalación", simulacion.tejadoLimita],
                ["Coste estimado", this.formatearValor(simulacion.coste, "euros")],
                ["Ahorro anual", this.formatearValor(simulacion.ahorroAnual, "euros")],
                ["Amortización", this.formatearMedida(simulacion.amortizacion, "años")],
                ["Coste por vivienda", this.formatearValor(simulacion.costePorVivienda, "euros")],
                ["Ahorro por vivienda", this.formatearValor(simulacion.ahorroPorVivienda, "euros")]
            ];

            return campos.map(([nombre, valor]) => ({
                nombre,
                valor: valor === null || valor === undefined ? "No aplica" : valor
            }));
        }
    },
    created() {
        this.inicializar();
    },
    methods: {
        enlacePagina,
        formatearEuros,
        formatearNumero,
        formatearFranja,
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
        etiquetaTipo(tipo) {
            return tipo === "edificio" ? "Edificio" : "Casa";
        },
        formatearMedida(valor, unidad) {
            return valor === null || valor === undefined
                ? null
                : `${formatearNumero(valor)} ${unidad}`;
        },
        formatearValor(valor, tipo) {
            if (valor === null || valor === undefined) {
                return null;
            }
            return tipo === "euros" ? formatearEuros(valor) : formatearNumero(valor);
        },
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
                    api.get("/provincias").then(respuesta => respuesta.data),
                    this.cargarSolicitudes()
                ]);
                if (!Array.isArray(provincias)) {
                    throw new Error("La lista de provincias no tiene el formato esperado.");
                }
                this.provincias = provincias;
            } catch (error) {
                if (error.response?.status === 401) {
                    window.location.assign(enlacePagina("login"));
                } else {
                    this.errorGeneral = error.response?.data?.error
                        || error.message
                        || "No se pudo preparar el panel de solicitudes. Inténtalo de nuevo.";
                }
            } finally {
                this.cargando = false;
            }
        },
        async cargarSolicitudes(cerrarDetalle = false) {
            const idCarga = ++this.idCargaLista;
            if (cerrarDetalle) {
                // Una respuesta anterior no debe reabrir el detalle tras cambiar de filtro.
                this.idCargaDetalle++;
                this.cargandoDetalle = false;
                this.detalle = null;
                this.limpiarFormularioAccion();
            }
            this.errorGeneral = "";
            this.mensajeExito = "";
            this.cargandoLista = true;

            try {
                const solicitudes = await obtenerSolicitudesGestion(this.filtros);
                if (idCarga !== this.idCargaLista) {
                    return;
                }
                if (
                    !Array.isArray(solicitudes)
                    || solicitudes.some(solicitud => (
                        !Number.isInteger(solicitud.id)
                        || typeof solicitud.cliente !== "string"
                        || typeof solicitud.municipio !== "string"
                        || typeof solicitud.provincia !== "string"
                        || !["casa", "edificio"].includes(solicitud.tipoInstalacion)
                        || typeof solicitud.fecha !== "string"
                        || typeof solicitud.horaInicio !== "string"
                        || !estadosSolicitudAdmin.includes(solicitud.estado)
                    ))
                ) {
                    throw new Error("La respuesta de solicitudes no tiene el formato esperado.");
                }
                this.solicitudes = solicitudes;
                return true;
            } catch (error) {
                if (idCarga !== this.idCargaLista) {
                    return;
                }
                this.solicitudes = [];
                if (error.response?.status === 401) {
                    window.location.assign(enlacePagina("login"));
                    return;
                }
                this.errorGeneral = error.response?.data?.error
                    || error.message
                    || "No se pudieron cargar las solicitudes. Inténtalo de nuevo.";
                return false;
            } finally {
                if (idCarga === this.idCargaLista) {
                    this.cargandoLista = false;
                }
            }
        },
        aplicarFiltros() {
            return this.cargarSolicitudes(true);
        },
        actualizarFiltro(campo, evento) {
            if (this.accionEnCurso) {
                return;
            }
            if (campo === "estado") {
                this.filtros.estado = evento.target.value;
            } else if (campo === "provincia") {
                this.filtros.provincia = evento.target.value;
            }
            return this.aplicarFiltros();
        },
        limpiarFormularioAccion() {
            this.formulario = {
                emailInstalador: "",
                importe: "",
                pdf: null
            };
            this.errores = {};
        },
        async verSolicitud(id) {
            const idCarga = ++this.idCargaDetalle;
            this.detalle = null;
            this.limpiarFormularioAccion();
            this.errorGeneral = "";
            this.mensajeExito = "";
            this.cargandoDetalle = true;

            try {
                const detalle = await obtenerDetalleSolicitudGestion(id);
                if (idCarga !== this.idCargaDetalle) {
                    return false;
                }
                if (
                    !detalle
                    || !Number.isInteger(detalle.id)
                    || !estadosSolicitudAdmin.includes(detalle.estado)
                    || !Array.isArray(detalle.accionesPermitidas)
                    || detalle.accionesPermitidas.some(accion => !accionesSolicitudAdmin.includes(accion))
                    || !detalle.cliente
                    || typeof detalle.cliente.nombre !== "string"
                    || typeof detalle.cliente.apellidos !== "string"
                    || typeof detalle.cliente.email !== "string"
                    || typeof detalle.cliente.telefono !== "string"
                    || typeof detalle.direccion !== "string"
                    || typeof detalle.municipio !== "string"
                    || typeof detalle.provincia !== "string"
                    || !detalle.franja
                    || !detalle.simulacion
                    || (detalle.presupuesto !== null && typeof detalle.presupuesto !== "object")
                ) {
                    throw new Error("El detalle de solicitud no tiene el formato esperado.");
                }
                this.detalle = detalle;
                return true;
            } catch (error) {
                if (idCarga !== this.idCargaDetalle) {
                    return false;
                }
                if (error.response?.status === 401) {
                    window.location.assign(enlacePagina("login"));
                } else {
                    this.errorGeneral = error.response?.data?.error
                        || error.message
                        || "No se pudo consultar el detalle. Inténtalo de nuevo.";
                }
                return false;
            } finally {
                if (idCarga === this.idCargaDetalle) {
                    this.cargandoDetalle = false;
                }
            }
        },
        limpiarError(campo) {
            delete this.errores[campo];
            this.errorGeneral = "";
        },
        aplicarErrorApi(error, mensajeAlternativo) {
            if (error.response?.status === 401) {
                window.location.assign(enlacePagina("login"));
                return;
            }
            const mensaje = error.response?.data?.error
                || error.message
                || mensajeAlternativo;
            const campo = error.response?.data?.campo;

            if (campo && Object.prototype.hasOwnProperty.call(this.formulario, campo)) {
                this.errores[campo] = mensaje;
            } else {
                this.errorGeneral = mensaje;
            }
        },
        async actualizarTrasAccion(mensaje, solicitudId) {
            await this.verSolicitud(solicitudId);
            const errorDetalle = this.errorGeneral;
            await this.cargarSolicitudes();
            // La operación ya se guardó aunque falle una de las consultas posteriores.
            if (errorDetalle) this.errorGeneral = errorDetalle;
            this.mensajeExito = mensaje;
        },
        async enviarAlInstalador() {
            if (this.accionEnCurso || !this.detalle?.accionesPermitidas.includes("enviar")) {
                return;
            }

            const email = this.formulario.emailInstalador.trim();
            this.errores = {};
            if (!validarEmail(email) || email.length > 150) {
                this.errores.emailInstalador = "Introduce un email válido de hasta 150 caracteres.";
                return;
            }

            this.errorGeneral = "";
            this.mensajeExito = "";
            this.accionEnCurso = "enviar";
            const solicitudId = this.detalle.id;
            try {
                const respuesta = await enviarSolicitudAlInstalador(solicitudId, {
                    emailInstalador: email
                });
                if (!respuesta || respuesta.estado !== "enviada") {
                    throw new Error("La respuesta de envío no tiene el formato esperado.");
                }
                await this.actualizarTrasAccion("La solicitud se ha enviado al instalador.", solicitudId);
            } catch (error) {
                this.aplicarErrorApi(error, "No se ha podido enviar el email. Inténtalo de nuevo.");
            } finally {
                this.accionEnCurso = "";
            }
        },
        seleccionarPdf(evento) {
            this.formulario.pdf = evento.target.files[0] || null;
            this.limpiarError("pdf");
            if (!this.formulario.pdf) {
                return;
            }

            if (!this.esArchivoPdf(this.formulario.pdf)) {
                this.errores.pdf = "Selecciona un archivo PDF.";
            } else if (this.formulario.pdf.size > tamanoMaximoPdf) {
                this.errores.pdf = "El archivo no puede superar los 5 MB.";
            }
        },
        esArchivoPdf(archivo) {
            const extensionPdf = archivo.name.toLowerCase().endsWith(".pdf");
            return extensionPdf && (archivo.type === "application/pdf" || !archivo.type);
        },
        async subirPresupuesto() {
            if (this.accionEnCurso || !this.detalle?.accionesPermitidas.includes("subir_presupuesto")) {
                return;
            }

            this.errores = {};
            const textoImporte = String(this.formulario.importe).trim();
            const importe = Number(textoImporte);
            if (!/^\d+(\.\d{1,2})?$/.test(textoImporte) || !Number.isFinite(importe) || importe <= 0 || importe > 99999999.99) {
                this.errores.importe = "Introduce un importe entre 0,01 y 99999999,99 €, con hasta dos decimales.";
            }
            if (!this.formulario.pdf) {
                this.errores.pdf = "Selecciona el PDF del presupuesto.";
            } else if (
                !this.esArchivoPdf(this.formulario.pdf)
                || this.formulario.pdf.size > tamanoMaximoPdf
            ) {
                this.errores.pdf = this.formulario.pdf.size > tamanoMaximoPdf
                    ? "El archivo no puede superar los 5 MB."
                    : "Selecciona un archivo PDF.";
            }
            if (Object.keys(this.errores).length > 0) {
                return;
            }

            const datos = new FormData();
            datos.append("importe", textoImporte);
            // Algunos navegadores no indican el tipo del archivo seleccionado.
            const archivo = this.formulario.pdf;
            const pdf = archivo.type ? archivo : new Blob([archivo], { type: "application/pdf" });
            datos.append("pdf", pdf, archivo.name);
            this.errorGeneral = "";
            this.mensajeExito = "";
            this.accionEnCurso = "presupuesto";
            const solicitudId = this.detalle.id;

            try {
                const respuesta = await subirPresupuestoSolicitud(solicitudId, datos);
                if (!respuesta || respuesta.estado !== "presupuesto_enviado") {
                    throw new Error("La respuesta de subida del presupuesto no tiene el formato esperado.");
                }
                this.limpiarFormularioAccion();
                if (this.$refs.pdfInput) {
                    this.$refs.pdfInput.value = "";
                }
                await this.actualizarTrasAccion("El presupuesto se ha subido correctamente.", solicitudId);
            } catch (error) {
                this.aplicarErrorApi(error, "No se pudo subir el presupuesto. Inténtalo de nuevo.");
            } finally {
                this.accionEnCurso = "";
            }
        },
        async cancelarSolicitud() {
            if (
                this.accionEnCurso
                || !this.detalle?.accionesPermitidas.includes("cancelar")
                || !window.confirm("¿Seguro que quieres cancelar esta solicitud?")
            ) {
                return;
            }

            this.errorGeneral = "";
            this.mensajeExito = "";
            this.accionEnCurso = "cancelar";
            const solicitudId = this.detalle.id;
            try {
                await cancelarSolicitudApi(solicitudId);
                await this.actualizarTrasAccion("La solicitud se ha cancelado.", solicitudId);
            } catch (error) {
                this.aplicarErrorApi(error, "No se pudo cancelar la solicitud. Inténtalo de nuevo.");
            } finally {
                this.accionEnCurso = "";
            }
        },
        async obtenerMensajeError(error, mensajeAlternativo) {
            if (error.response?.status === 401) {
                window.location.assign(enlacePagina("login"));
            }
            const datos = error.response?.data;
            if (datos instanceof Blob) {
                try {
                    const cuerpo = JSON.parse(await datos.text());
                    return cuerpo.error || mensajeAlternativo;
                } catch {
                    return mensajeAlternativo;
                }
            }
            return datos?.error || error.message || mensajeAlternativo;
        },
        async descargarPresupuesto() {
            if (this.accionEnCurso || !this.detalle?.presupuesto) {
                return;
            }

            this.errorGeneral = "";
            this.mensajeExito = "";
            this.accionEnCurso = "descargar";
            const solicitudId = this.detalle.id;
            try {
                const archivo = await descargarPresupuestoApi(solicitudId);
                if (!(archivo instanceof Blob) || archivo.type.split(";")[0] !== "application/pdf") {
                    throw new Error("El archivo descargado no tiene el formato esperado.");
                }

                const url = URL.createObjectURL(archivo);
                const enlace = document.createElement("a");
                enlace.href = url;
                enlace.download = `presupuesto-${solicitudId}.pdf`;
                document.body.appendChild(enlace);
                enlace.click();
                enlace.remove();
                window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            } catch (error) {
                this.errorGeneral = await this.obtenerMensajeError(
                    error,
                    "No se pudo descargar el presupuesto. Inténtalo de nuevo."
                );
            } finally {
                this.accionEnCurso = "";
            }
        }
    }
});

app.component("header-component", HeaderComponent);
app.component("footer-component", FooterComponent);
app.component("chat-component", ChatComponent);
app.mount("#app");
