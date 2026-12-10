// Componente para el encabezado de la aplicación
const HeaderComponent = {
  // Estado reactivo que controla la sesión y la interacción con el menú.
  /** @returns {Object} Estado inicial de la cabecera. */
  data() {
    return {
      usuario: null,
      cargando: true,
      errorSesion: "",
      menuAbierto: false,
      saliendo: false
    };
  },
  // Valores derivados del usuario autenticado, simplifica la plantilla.
  computed: {
    /** @returns {boolean} Si la sesión pertenece a un cliente. */
    esCliente() {
      return this.usuario?.rol === "cliente";
    },
    /** @returns {boolean} Si la sesión pertenece a un administrador. */
    esAdmin() {
      return this.usuario?.rol === "admin";
    },
    /** @returns {string} Saludo para el usuario autenticado o cadena vacía. */
    saludo() {
      return this.usuario ? `Hola, ${this.usuario.nombre}` : "";
    }
  },
  
  /** Registra el evento de autenticación y consulta la sesión al montar el componente. */
  created() {
    window.addEventListener("lux-populi:usuario-autenticado", this.actualizarUsuario);
    this.cargarUsuario();
  },
  /** Elimina el listener global cuando se desmonta la cabecera. */
  beforeUnmount() {
    window.removeEventListener("lux-populi:usuario-autenticado", this.actualizarUsuario);
  },
  methods: {
    // Hace disponible la función compartida de rutas en la plantilla.
    enlacePagina,

    /**
     * Actualiza el usuario a partir del evento de autenticación de la aplicación.
     * @param {CustomEvent} evento Evento que contiene el usuario en `detail`.
     * @returns {void}
     */
    actualizarUsuario(evento) {
      const usuario = evento.detail;
      if (
        !usuario
        || !Number.isInteger(usuario.id)
        || typeof usuario.nombre !== "string"
        || !["cliente", "admin"].includes(usuario.rol)
      ) {
        this.errorSesion = "No se pudo actualizar la sesión.";
        return;
      }

      this.usuario = usuario;
      this.errorSesion = "";
      this.cargando = false;
    },

    /**
     * Carga la sesión y actualiza el estado de autenticación de la cabecera.
     * @returns {Promise<void>}
     */
    async cargarUsuario() {
      try {
        const usuario = await obtenerUsuario();
        // Validar que la respuesta tenga el formato esperado
        if (
          !usuario // Validar que el objeto usuario exista
          || !Number.isInteger(usuario.id) // Validar que el ID sea un número entero
          || typeof usuario.nombre !== "string" // Validar que el nombre sea una cadena de texto
          || !["cliente", "admin"].includes(usuario.rol) // Validar que el rol sea uno de los valores permitidos
        ) {
          throw new Error("La respuesta de sesión no tiene el formato esperado.");
        }

        this.usuario = usuario;

      } catch (error) {
        // Un 401 significa que no hay sesión: se mostrará el menú de visitante.
        if (error.response?.status !== 401) {
          this.errorSesion = error.response?.data?.error
            || error.message
            || "No se pudo comprobar la sesión.";
        }
      } finally {
        // Permite mostrar la navegación cuando termina la comprobación.
        this.cargando = false;
      }
    },

    /**
     * Cierra la sesión actual y redirige a la página de inicio.
     * @returns {Promise<void>}
     */
    async cerrarSesion() {
      this.saliendo = true;
      this.errorSesion = "";

      try {
        const respuesta = await cerrarSesionApi();
        if (!respuesta.ok) {
          throw new Error("No se pudo cerrar la sesión.");
        }

        this.usuario = null;
        this.menuAbierto = false;
        window.location.assign(enlacePagina("inicio"));
      } catch (error) {
        this.errorSesion = error.response?.data?.error
          || "No se pudo cerrar la sesión. Inténtalo de nuevo.";
      } finally {
        this.saliendo = false;
      }
    }
  },
  // Renderiza navegación distinta según el estado de sesión y el rol.
  template: `
    <header class="lp-header">
      <div class="lp-header__inner">
        <a class="lp-header__brand" :href="enlacePagina('inicio')" aria-label="Lux Populi, inicio">
          <img
            class="lp-header__brand-logo"
            src="/assets/img/Lux%20Populi%20%C2%B7%20horizontal.svg"
            alt=""
            width="181"
            height="40"
          >
        </a>

        <button
          class="lp-header__toggle"
          type="button"
          :aria-expanded="menuAbierto"
          aria-controls="lp-header-navigation"
          :aria-label="menuAbierto ? 'Cerrar menú' : 'Abrir menú'"
          @click="menuAbierto = !menuAbierto"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <nav
          id="lp-header-navigation"
          class="lp-header__navigation"
          :class="{ 'lp-header__navigation--open': menuAbierto }"
          aria-label="Navegación principal"
        >
          <!-- No muestra enlaces hasta conocer el resultado de la sesión. -->
          <template v-if="!cargando && !errorSesion">
            <!-- Visitantes pueden acceder a las páginas públicas y al login. -->
            <template v-if="!usuario">
              <a class="lp-header__link" :href="enlacePagina('inicio')" @click="menuAbierto = false">
                Inicio
              </a>
              <a class="lp-header__link" :href="enlacePagina('calculadora')" @click="menuAbierto = false">
                Calculadora
              </a>
              <a class="lp-header__link" :href="enlacePagina('login')" @click="menuAbierto = false">
                Iniciar sesión
              </a>
            </template>

            <!-- Clientes y administradores ven su saludo y la opción de salir. -->
            <template v-else-if="esCliente || esAdmin">
              <span class="lp-header__account">{{ saludo }}</span>
              <button
                class="lp-header__button"
                type="button"
                :disabled="saliendo"
                @click="cerrarSesion"
              >
                {{ saliendo ? "Saliendo…" : "Salir" }}
              </button>
            </template>
          </template>

          <p v-if="errorSesion" class="lp-header__error text-danger" role="alert" aria-live="polite">
            {{ errorSesion }}
          </p>
        </nav>
      </div>
    </header>
  `
};
