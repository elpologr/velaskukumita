// ══════════════════════════════════════════════════════════════
// Configuración de Velas Kukumita.
// Aquí viven los valores que cambian según el entorno (links, IDs, correos, teléfono).
// Si mueves la hoja, creas un nuevo despliegue del Apps Script, cambias el WhatsApp
// del negocio o agregas un administrador, solo editas este archivo y subes el cambio.
// Se carga ANTES que app.js (ver index.html). Si lo editas, sube también el
// número de versión de <script src="config.js?v=..."> en index.html.
// ══════════════════════════════════════════════════════════════
const CONFIG = {
  // URL de despliegue del Apps Script (codigo.gs): agregar / editar / mover / eliminar productos,
  // portada, mesas, festividades, etc. Termina en /exec.
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbyDp6hVMXjv8pNpbpmadzilQN-pOC2jitBiV1bn6meNdDteKEw-814ZvicOPYmxdTcH/exec",

  // Hoja de cálculo del catálogo de Velas (pública, se lee como CSV vía gviz).
  // La Hoja 1 es el catálogo; las demás pestañas (Portada, Mesas, Festividades…) viven en esta misma hoja.
  SHEET_ID: "1jin2wMYingvbPD2csGxIbm5AhulfRvCRvIzAKJTUNMw",

  // Dirección pública del sitio (sin «/» al final). La usa el QR y «Copiar link» de la página.
  URL_SITIO: "https://velaskukumita.com",

  // WhatsApp del negocio, en formato internacional y sin «+» ni espacios (52 = México).
  // Lo usan los botones de WhatsApp, «Pedir cotización» y la consulta de precios dentro de app.js.
  WHATSAPP: "524431469161",

  // Cloudflare Worker para compartir en redes sociales (imagen del producto en WhatsApp, Facebook, etc.).
  // VACÍO ("") a propósito: el Worker de Velas está en la ruta del dominio (velaskukumita.com), así que
  // los links normales del sitio ya pasan por él y NO hay que cambiarlos. Solo ponle una URL
  // (…workers.dev) si algún día usas un Worker que redirige en lugar de dejar pasar la petición.
  OG_WORKER_URL: "",

  // Configuración web de Firebase. Estos valores no son secretos: la seguridad real
  // está en las reglas de Firebase, en los dominios autorizados y en la verificación
  // del token que hace el Apps Script.
  FIREBASE: {
    apiKey: "AIzaSyBc_AUz1lfgAPFuQd9oKvDYGm1lyrHALGs",
    authDomain: "velas-kukumita.firebaseapp.com",
    projectId: "velas-kukumita",
    storageBucket: "velas-kukumita.firebasestorage.app",
    messagingSenderId: "76727611900",
    appId: "1:76727611900:web:8eb54f485d2da99e40c279",
    measurementId: "G-KPV214PPVY",
  },

  // Correos con permiso de administrador (solo para MOSTRAR u ocultar los botones de administración;
  // la verificación real la repite el servidor con ADMIN_EMAILS en codigo.gs, así que
  // si agregas uno aquí, agrégalo también allá).
  CORREOS_ADMIN: [
    "celvapreciosa27@gmail.com",
    "celvaguzman72@gmail.com",
    "velaskuku@gmail.com",
    "dulceprincesa086@gmail.com",
  ],

  // Curso de Velas de Semilla (modulos/curso.js). Estos textos son solo de RESPALDO: los que manda son los de la
  // pestaña «Configuración» de la hoja privada «Clientes Curso Velas» (nombre, precio, formas de pago, video…).
  // El video y la lista de compradores NO están aquí: viven en esa hoja, así nadie puede verlos en el código de la página.
  CURSO: {
    NOMBRE: "Curso de Velas de Semilla",
    PRECIO: "$10",                       // texto que se muestra (agrégale la moneda si quieres, ej. "$10 USD")
    FORMAS_DE_PAGO: "transferencia o PayPal",   // aparece en el aviso de «cómo pagar»
    // WhatsApp de quien VENDE el curso (mismo formato que CONFIG.WHATSAPP: sin «+» ni espacios, con 52 al inicio).
    // Si lo dejas vacío (""), el botón «Curso de velas» escribe al WhatsApp del negocio (CONFIG.WHATSAPP).
    WHATSAPP: "",
    // Mensaje que se escribe solo al tocar «Curso de velas». {curso} se cambia por el nombre del curso.
    MENSAJE_WHATSAPP: "Hola, me interesa comprar el {curso}. ¿Me puedes dar los datos de pago?",
  },
};
