// ══════════════════════════════════════════════════════════════════════════════
// VELAS KUKÚMITA — Botón ⚙️ de configuración (solo administradores)
// Se carga DESPUÉS de app.js (usa: auth, _esAdminUI).
//
// QUÉ HACE
//   · Dibuja el botón ⚙️ (esquina superior derecha, fijo aunque se haga scroll) solo para los correos de ADMIN_EMAILS.
//   · El panel ⚙️ da acceso a la «Cuadrícula de productos» (admin/cuadricula.js).
//   · Expone window._configSitioUtil (normalizar etiquetas/eventos), que reutiliza cuadricula.js.
// ══════════════════════════════════════════════════════════════════════════════
(function () {
    'use strict';

    // ── Utilidades ──
    function normSlug(s) {
        return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-').trim();
    }
    // «dia-de-muertos» y «dia-muertos» son el mismo evento (en el sitio aparecen escritos de las dos maneras)
    function claveSlug(s) { return normSlug(s).replace(/-(de|del|de-la|de-las|de-los|la|las|los)(?=-)/g, ''); }
    function bonito(s) {
        var t = String(s || '').replace(/[-_]+/g, ' ').trim();
        return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
    }
    var NOMBRES_EVENTO = {
        'navidad': '🎄 Navidad', 'dia-muertos': '💀 Día de Muertos', 'posada': 'Posadas', 'ano-nuevo': 'Año Nuevo',
        'san-valentin': 'San Valentín', 'dia-madres': 'Día de las Madres', 'dia-padre': 'Día del Padre', 'dia-nino': 'Día del Niño',
        'religioso': 'Religioso', 'baby-shower': 'Baby Shower', 'quince-anos': 'Quinceaños', 'primera-comunion': 'Primera Comunión'
    };
    // filtro = «tipo:cirios», «evento:navidad», «especial:masvendido», «especial:oferta»
    function nombreFiltro(filtro) {
        var p = String(filtro || '').split(':'), tipo = p[0], v = p.slice(1).join(':');
        if (tipo === 'especial') return v === 'masvendido' ? 'Más vendidos' : v === 'oferta' ? 'En oferta' : bonito(v);
        if (tipo === 'evento') {
            var n = NOMBRES_EVENTO[v] || NOMBRES_EVENTO[claveSlug(v)] || bonito(v);
            return n.replace(/^[^\wÁÉÍÓÚÑáéíóúñ]+\s*/, '');   // sin el emoji
        }
        return bonito(v);
    }
    window._configSitioUtil = { normSlug: normSlug, claveSlug: claveSlug, nombreFiltro: nombreFiltro };

    function esAdminActual() {
        var u = (typeof auth !== 'undefined') ? auth.currentUser : null;
        return (typeof _esAdminUI === 'function') && _esAdminUI(u);
    }
    function el(tag, cls, txt) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (txt != null) e.textContent = txt;
        return e;
    }

    // ══════════════ Administrador: botón ⚙️ y panel ══════════════
    var btn = null, modal = null;

    function construirModal() {
        if (modal) return;
        modal = el('div', ''); modal.id = 'modalConfigSitio';
        modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-label', 'Configuración del sitio');
        modal.innerHTML =
            '<div class="cfgs-caja">' +
                '<div class="cfgs-cab"><h3>⚙️ Configuración</h3><button type="button" class="cfgs-x" id="cfgSitioCerrar" aria-label="Cerrar">✕</button></div>' +
                '<div class="cfgs-cuerpo">' +
                    '<div class="cfgs-bloque-cuadricula">' +
                        '<button type="button" class="cfgs-cuadricula" id="btnAbrirCuadricula">🧱 Cuadrícula de productos</button>' +
                        '<p class="cfgs-ayuda">Ve todos los productos juntos (10 por fila, solo en computadora) y arrástralos para cambiarlos de posición.</p>' +
                    '</div>' +
                '</div>' +
                '<div class="cfgs-pie">' +
                    '<button type="button" class="cfgs-btn" id="cfgSitioCancelar">Cerrar</button>' +
                '</div>' +
            '</div>';
        document.body.appendChild(modal);
        modal.addEventListener('click', function (e) { if (e.target === modal) cerrarPanel(); });
        document.getElementById('cfgSitioCerrar').addEventListener('click', cerrarPanel);
        document.getElementById('cfgSitioCancelar').addEventListener('click', cerrarPanel);
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('abierto')) cerrarPanel(); });
    }
    function abrirPanel() {
        if (!esAdminActual()) return;
        construirModal();
        modal.classList.add('abierto');
        document.body.style.overflow = 'hidden';
    }
    function cerrarPanel() {
        if (!modal) return;
        modal.classList.remove('abierto');
        document.body.style.overflow = '';
    }

    function crearBoton() {
        if (btn) return;
        btn = el('button', '', '⚙️'); btn.id = 'btnConfigSitio'; btn.type = 'button';
        btn.setAttribute('aria-label', 'Configuración del sitio'); btn.title = 'Configuración';
        btn.style.display = 'none';
        btn.addEventListener('click', abrirPanel);
        document.body.appendChild(btn);
    }
    function actualizarBoton() {
        crearBoton();
        var ok = esAdminActual();
        btn.style.display = ok ? 'flex' : 'none';
        if (!ok) cerrarPanel();
    }
    (function engancharAuth() {
        if (typeof auth === 'undefined' || !auth.onAuthStateChanged || typeof _esAdminUI !== 'function') { setTimeout(engancharAuth, 300); return; }
        crearBoton();
        auth.onAuthStateChanged(actualizarBoton);
        actualizarBoton();
    })();
})();
