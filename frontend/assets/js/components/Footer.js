// Componente para el pie de página
const FooterComponent = {
  // Expone funciones para que puedan utilizarse desde la plantilla de Vue.
  methods: {
    /**
     * Construye enlaces internos relativos a la ubicación actual.
     * @param {string} nombrePagina Clave de página admitida por el mapa de rutas.
     * @returns {string} Ruta relativa de destino.
     */
    enlacePagina
  },
  // Plantilla HTML que Vue renderiza para mostrar el aviso y el enlace.
  template: `
    <footer class="lp-footer">
      <div class="lp-footer__inner">
        <p class="lp-footer__notice">Estimación orientativa, no vinculante.</p>
        <!-- El enlace se calcula según la ubicación de la página actual. -->
        <a class="lp-footer__link" :href="enlacePagina('privacidad')">
          Política de privacidad
        </a>
      </div>
    </footer>
  `
};
