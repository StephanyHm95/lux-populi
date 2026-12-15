console.log("Index.js cargado correctamente.");
// Crea la aplicación Vue de la página de inicio.
const app = Vue.createApp({
    /** @returns {Object} Estado reactivo de la página de inicio. */
    data() {
        // La página no necesita estado reactivo propio por ahora.
        return {};
    },
    methods: {
 
        /**
         * Construye un enlace interno relativo a la página actual.
         * @param {string} nombrePagina Clave de página admitida.
         * @returns {string} Ruta relativa de destino.
         */
        enlacePagina
    }
});

// Registra los componentes compartidos que usa la página.
app.component(
    "header-component",
    HeaderComponent
);

app.component(
    "footer-component",
    FooterComponent
);

app.component(
    "chat-component",
    ChatComponent
);

// Conecta la aplicación Vue con el elemento raíz del HTML.
app.mount("#app");