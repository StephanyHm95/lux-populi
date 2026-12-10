console.log("Privacidad.js cargado correctamente.");
// Instanciar Vue
const app = Vue.createApp({
    /** @returns {Object} Estado reactivo de la página de privacidad. */
    data() {
        return {};
    },
    methods: {
        /**
         * Regresa a la página anterior del mismo sitio o a la página de inicio.
         * @returns {void}
         */
        volverAtras() {
            const referrer = document.referrer;
            if (referrer && new URL(referrer).origin === window.location.origin) {
                window.history.back();
                return;
            }

            window.location.assign(enlacePagina("inicio"));
        }
    }
});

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

app.mount("#app");