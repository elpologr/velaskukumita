// PROYECTO: Velas Kukúmita · Ruta: admin/subida-masiva.js (carpeta admin del repo). Se carga DESPUÉS de app.js.
// «Lote de productos»: eliges hasta MAX_LOTE imágenes de una vez (100, 200, 500…) y se van cargando UNA POR UNA en el mismo formulario de «Agregar producto».
// Cada imagen es un producto: llenas nombre / precio / etiquetas, presionas «Guardar y continuar» y pasa sola a la siguiente imagen.
// COLA (activada por defecto): el producto NO espera al servidor; se guarda en una cola en memoria y se publica uno tras otro en segundo plano
// mientras sigues editando el siguiente. Así 500 productos no cuestan 500 esperas.
// Solo funciona en ESTA página: usa el guardado normal de Velas (_enviarProductoAdmin → su Apps Script), con las mismas reglas y permisos.
// Las imágenes ya publicadas se anotan en este navegador (por nombre de archivo): si recargas y eliges la misma carpeta, se omiten.
(function () {
    'use strict';

    var MAX_LOTE = 1000;         // imágenes por lote
    var MAX_COLA = 100;          // máximo de productos esperando publicarse (cada uno guarda su imagen en memoria)
    var REINTENTOS = 2;          // reintentos automáticos cuando el servidor respondió con un error (ocupado, etc.)
    var LLAVE_GUARDADAS = 'velas_lote_guardadas_v1';

    var cola = [];               // archivos del lote, en orden
    var pos = 0;                 // posición actual
    var activo = false;
    var guardadasEnLote = 0;     // publicados directamente (sin cola) en este lote
    var instantanea = null;      // lo que se conserva de un producto al siguiente
    var precargada = null;       // { i, promesa }: la imagen siguiente ya convirtiéndose

    var pendientes = [];         // productos listos esperando publicarse: { cuerpo, nombre, archivo, intentos }
    var fallidos = [];           // productos que no se pudieron publicar
    var publicando = false;
    var publicados = 0;          // publicados por la cola desde el último aviso final
    var actualPub = '';          // nombre del producto que se está publicando ahora
    var omitidasError = [];      // imágenes que no se pudieron leer

    function $(id) { return document.getElementById(id); }
    function avisar(t) { if (typeof mostrarToast === 'function') mostrarToast(t); }
    function pausa(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function enCola() { var c = $('slCola'); return !c || c.checked; }

    function leerGuardadas() { try { return JSON.parse(localStorage.getItem(LLAVE_GUARDADAS) || '[]'); } catch (e) { return []; } }
    function anotarGuardada(nombre) {
        try {
            var l = leerGuardadas();
            if (l.indexOf(nombre) === -1) { l.push(nombre); localStorage.setItem(LLAVE_GUARDADAS, JSON.stringify(l)); }
        } catch (e) { }
    }

    function nombreSugerido(archivo) {
        var n = (archivo.name || '').replace(/\.[^.]+$/, '').replace(/[_\-]+/g, ' ').replace(/\s*\(\d+\)\s*$/, '').replace(/\s+/g, ' ').trim();
        if (!n || /^(img|dsc|image|imagen|foto|photo|whatsapp|gemini|screenshot|captura|pxl|\d+)\b/i.test(n)) return '';
        return n.charAt(0).toUpperCase() + n.slice(1);
    }

    // ── Lo que se conserva al pasar al siguiente (opcional): precios, medidas, descripción, etiquetas, oferta ──
    function tomarInstantanea() {
        var mantener = $('slMantener');
        if (!mantener || !mantener.checked) return null;
        var campos = {};
        ['inputPrecioProducto', 'inputPrecioMayoreoProducto', 'inputStockProducto', 'inputAltoProducto', 'inputAnchoProducto',
         'inputDescripcionProducto', 'inputPrecioOfertaProducto', 'inputEventoOtroProducto'].forEach(function (id) {
            var el = $(id); if (el) campos[id] = el.value;
        });
        var checks = {};
        ['inputEnOfertaProducto', 'inputMasVendidoProducto', 'inputMostrarTextoImagenProducto'].forEach(function (id) {
            var el = $(id); if (el) checks[id] = el.checked;
        });
        function marcados(sel) { return Array.prototype.map.call(document.querySelectorAll(sel + ':checked'), function (c) { return c.value; }); }
        var modo = (typeof _lpModo === 'function') ? _lpModo('add') : 'precio';
        return {
            campos: campos, checks: checks,
            principal: marcados('.chk-etiqueta-principal-producto'),
            eventos: marcados('.chk-evento-producto'),
            modo: (modo === 'sinprecio') ? 'sinprecio' : 'precio'   // «Revisar precios» lleva una lista propia por producto: no se arrastra
        };
    }
    function aplicarInstantanea(s) {
        if (!s) return;
        Object.keys(s.campos).forEach(function (id) { var el = $(id); if (el) el.value = s.campos[id]; });
        Object.keys(s.checks).forEach(function (id) { var el = $(id); if (el) el.checked = s.checks[id]; });
        function marcar(sel, valores) {
            Array.prototype.forEach.call(document.querySelectorAll(sel), function (c) { c.checked = valores.indexOf(c.value) !== -1; });
        }
        marcar('.chk-etiqueta-principal-producto', s.principal);
        marcar('.chk-evento-producto', s.eventos);
        try { _lpCargar('add', s.modo, []); } catch (e) { }
        try { _toggleZonaOfertaProducto(); } catch (e) { }
        try { _actualizarTextoSobreImagen(); } catch (e) { }
    }

    // ── Pantalla del panel ──
    function pintar() {
        var elegir = $('slElegir'), panel = $('slPanel'), estado = $('slEstado');
        if (!elegir || !panel) return;
        elegir.style.display = activo ? 'none' : '';
        panel.style.display = activo ? '' : 'none';
        if (activo) {
            var total = cola.length;
            $('slContador').textContent = 'Imagen ' + (pos + 1) + ' de ' + total;
            $('slArchivo').textContent = cola[pos] ? cola[pos].name : '';
            $('slBarra').style.width = Math.round((pos / total) * 100) + '%';
        }
        // Estado de la publicación (se ve aunque ya hayas salido del lote, mientras haya algo pendiente)
        var hayEstado = pendientes.length || publicando || fallidos.length;
        estado.style.display = hayEstado ? '' : 'none';
        if (hayEstado) {
            var t = '✅ Publicados: ' + publicados + ' · ⏳ En cola: ' + pendientes.length;
            if (fallidos.length) t += ' · ⚠️ Fallaron: ' + fallidos.length;
            $('slEstadoTexto').textContent = t;
            $('slEstadoActual').textContent = (publicando && actualPub) ? ('Publicando: ' + actualPub) : '';
            $('slEstadoAviso').textContent = (pendientes.length || publicando) ? 'No cierres ni recargues la página hasta que la cola llegue a 0.' : '';
            var bR = $('slReintentar');
            bR.style.display = fallidos.length ? '' : 'none';
            bR.textContent = 'Reintentar ' + fallidos.length + ' que fallaron';
            var lista = $('slFallidos');
            lista.style.display = fallidos.length ? '' : 'none';
            lista.textContent = fallidos.length ? ('No se publicaron: ' + fallidos.map(function (f) { return f.nombre + (f.dudoso ? ' (pudo haberse guardado)' : ''); }).join(', ')) : '';
        }
        var cont = $('slGuardadas');
        if (cont) cont.textContent = guardadasEnLote ? ('✅ ' + guardadasEnLote + ' guardados en este lote') : '';
    }

    function textoBotonGuardar() { return (pos >= cola.length - 1) ? '💾 Guardar y terminar' : '💾 Guardar y continuar'; }
    function refrescarBoton() {
        var b = $('btnGuardarProductoAdmin');
        if (b && activo && !b.disabled) b.textContent = textoBotonGuardar();
    }

    // ── Conversión de la imagen (se adelanta la siguiente mientras editas la actual) ──
    function convertir(i) {
        if (precargada && precargada.i === i) { var p = precargada.promesa; precargada = null; return p; }
        return _convertirArchivoImagenProducto(cola[i]);
    }
    function precargarSiguiente() {
        var i = pos + 1;
        if (i >= cola.length) { precargada = null; return; }
        var p = _convertirArchivoImagenProducto(cola[i]);
        p.catch(function () { });   // si falla, el error se maneja cuando le toque
        precargada = { i: i, promesa: p };
    }

    // ── Cargar la imagen actual en el formulario ──
    async function cargarActual() {
        while (activo && cola[pos]) {
            pintar();
            var archivo = cola[pos], r;
            try {
                r = await convertir(pos);
            } catch (err) {
                omitidasError.push(archivo.name);
                avisar('No pude leer «' + archivo.name + '» (' + (err && err.message ? err.message : err) + '). La salto.');
                pos++;
                if (pos >= cola.length) { terminar(); return; }
                continue;
            }
            if (!activo) return;
            r.enfoqueX = 50; r.enfoqueY = 50;
            _adminImagenesProducto = [r];
            _renderizarGaleriaImagenesProducto();
            _actualizarContadorImagenesProducto();
            _statusAdmin('', false);
            var nom = $('inputNombreProducto');
            if (nom && !nom.value) nom.value = nombreSugerido(archivo);
            aplicarInstantanea(instantanea);
            refrescarBoton();
            precargarSiguiente();
            var cuerpo = document.querySelector('#pantallaAdminProductos .pantalla-perfil-body');
            if (cuerpo) cuerpo.scrollTop = 0;
            if (nom) { try { nom.focus({ preventScroll: true }); nom.select(); } catch (e) { } }
            return;
        }
    }

    // ── Fin del lote / de la cola ──
    function avisoFinal() {
        if (activo || pendientes.length || publicando) return;
        if (publicados || guardadasEnLote) {
            var total = publicados + guardadasEnLote;
            var extra = fallidos.length ? (' Fallaron ' + fallidos.length + ': usa «Reintentar».') : '';
            avisar('🎉 Lote terminado: ' + total + ' productos publicados.' + extra);
            if (typeof cargarDesdeGoogleSheets === 'function') setTimeout(cargarDesdeGoogleSheets, 1500);
        }
        publicados = 0; guardadasEnLote = 0;
        pintar();
    }

    function terminar() {
        activo = false; cola = []; pos = 0; instantanea = null; precargada = null;
        var b = $('btnGuardarProductoAdmin'); if (b && !b.disabled) b.textContent = '💾 Guardar producto';
        if (omitidasError.length) { avisar('No se pudieron leer ' + omitidasError.length + ' imágenes: ' + omitidasError.join(', ')); omitidasError = []; }
        pintar();
        if (pendientes.length || publicando) avisar('Revisaste todas las imágenes. Sigo publicando ' + pendientes.length + ' en segundo plano; no cierres la página.');
        else avisoFinal();
    }

    function avanzar() {
        pos++;
        if (pos >= cola.length) { terminar(); return false; }
        return true;
    }

    // ── Publicación en segundo plano (uno tras otro, en el mismo orden en que los guardaste) ──
    async function enviarItem(it) {
        var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
        if (!_esAdminUI(user)) { var e = new Error('Tu sesión no está autorizada.'); e.delServidor = true; throw e; }
        var idToken = await user.getIdToken(true);
        return _enviarProductoAdmin(it.cuerpo, idToken);
    }

    async function bombear() {
        if (publicando) return;
        publicando = true;
        try {
            while (pendientes.length) {
                var it = pendientes[0];
                actualPub = it.nombre;
                pintar();
                if (typeof navigator !== 'undefined' && navigator.onLine === false) { await pausa(3000); continue; }   // sin internet: espera sin gastar intentos
                try {
                    await enviarItem(it);
                    pendientes.shift();
                    publicados++;
                    anotarGuardada(it.archivo);
                } catch (err) {
                    console.error('Lote: no se pudo publicar «' + it.nombre + '»:', err);
                    it.error = (err && err.message) || 'Error';
                    if (err && err.delServidor && it.intentos < REINTENTOS) {
                        // El servidor respondió con un error: el producto NO se escribió, es seguro reintentar
                        it.intentos++;
                        await pausa(4000 * it.intentos);
                    } else {
                        pendientes.shift();
                        it.dudoso = !(err && err.delServidor);   // falló la conexión: pudo haberse guardado igual
                        fallidos.push(it);
                    }
                }
                pintar();
            }
        } finally {
            publicando = false; actualPub = '';
            pintar();
            avisoFinal();
        }
    }

    function reintentarFallidos() {
        if (!fallidos.length) return;
        if (fallidos.some(function (f) { return f.dudoso; }) &&
            !window.confirm('Algunos pudieron haberse guardado aunque falló la conexión. Revisa el catálogo primero para no duplicarlos. ¿Reintentar de todos modos?')) return;
        fallidos.forEach(function (f) { f.intentos = 0; f.dudoso = false; pendientes.push(f); });
        fallidos = [];
        pintar();
        bombear();
    }

    // ── API que usa guardarProductoAdmin (app.js) ──
    function hayLugar() {
        if (pendientes.length >= MAX_COLA) { avisar('Hay ' + MAX_COLA + ' productos esperando publicarse. Espera un momento y vuelve a guardar.'); return false; }
        return true;
    }
    function encolar(cuerpo, nombre) {
        pendientes.push({ cuerpo: cuerpo, nombre: nombre, archivo: cola[pos] ? cola[pos].name : '', intentos: 0 });
        pintar();
        bombear();
    }
    // Se llama cuando el producto ya se publicó (directo) o ya quedó en la cola: limpia el formulario y pasa a la siguiente imagen
    async function alGuardar(directo) {
        if (directo && cola[pos]) { anotarGuardada(cola[pos].name); guardadasEnLote++; }
        instantanea = tomarInstantanea();
        limpiarFormularioProducto();
        if (avanzar()) await cargarActual();
    }

    // ── Entradas del panel ──
    function elegirArchivos() {
        var u = typeof auth !== 'undefined' ? auth.currentUser : null;
        if (typeof _esAdminUI === 'function' && !_esAdminUI(u)) { avisar('Tu sesión no está autorizada.'); return; }
        var inp = $('slArchivos');
        if (inp) inp.click();
    }

    async function alElegir(ev) {
        var inp = ev.target;
        var arch = Array.prototype.slice.call(inp.files || []).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|heic)$/i.test(f.name); });
        inp.value = '';
        if (!arch.length) return;
        if (activo) { avisar('Ya hay un lote en curso.'); return; }
        if (_adminImagenesProducto.length || (($('inputNombreProducto') || {}).value || '').trim()) {
            if (!window.confirm('El formulario tiene datos sin guardar. Si empiezas un lote se borrarán. ¿Continuar?')) return;
        }
        arch.sort(function (a, b) { return a.name.localeCompare(b.name, 'es', { numeric: true, sensitivity: 'base' }); });
        var hechas = leerGuardadas(), omitidas = 0;
        arch = arch.filter(function (f) { if (hechas.indexOf(f.name) !== -1) { omitidas++; return false; } return true; });
        if (arch.length > MAX_LOTE) { avisar('Máximo ' + MAX_LOTE + ' imágenes por lote: tomé las primeras ' + MAX_LOTE + '. El resto lo subes en otro lote.'); arch = arch.slice(0, MAX_LOTE); }
        if (!arch.length) { avisar('Todas esas imágenes ya estaban publicadas (' + omitidas + ').'); return; }
        cola = arch; pos = 0; guardadasEnLote = 0; instantanea = null; precargada = null; omitidasError = []; activo = true;
        limpiarFormularioProducto();
        if (omitidas) avisar('Se omitieron ' + omitidas + ' imágenes que ya habías publicado.');
        await cargarActual();
    }

    async function saltar() {
        if (!activo) return;
        if (typeof _adminGuardando !== 'undefined' && _adminGuardando) { avisar('Espera a que termine de guardar.'); return; }
        instantanea = tomarInstantanea();
        limpiarFormularioProducto();
        if (avanzar()) await cargarActual();
    }

    function salir() {
        if (typeof _adminGuardando !== 'undefined' && _adminGuardando) { avisar('Espera a que termine de guardar.'); return; }
        var msg = '¿Salir del lote? Lo ya publicado se queda publicado.' +
            (pendientes.length ? ' Los ' + pendientes.length + ' que están en cola se seguirán publicando (no cierres la página).' : '') +
            ' Si eliges la misma carpeta otra vez, se omitirán las ya publicadas.';
        if (!window.confirm(msg)) return;
        limpiarFormularioProducto();
        terminar();
    }

    function olvidarGuardadas() {
        if (!window.confirm('¿Borrar la lista de imágenes ya publicadas en este navegador? (Solo afecta a la función de omitir repetidas.)')) return;
        try { localStorage.removeItem(LLAVE_GUARDADAS); } catch (e) { }
        avisar('Lista borrada.');
    }

    function montar() {
        var cuerpo = document.querySelector('#pantallaAdminProductos .pantalla-perfil-body');
        if (!cuerpo || $('slBarra')) return;
        var caja = document.createElement('div');
        caja.className = 'sl-caja';
        caja.innerHTML =
            '<div id="slElegir" class="sl-elegir">' +
              '<span class="sl-titulo">¿Qué vas a subir?</span>' +
              '<div class="sl-botones">' +
                '<button type="button" class="sl-btn sl-activo" disabled>Un producto</button>' +
                '<button type="button" class="sl-btn" id="slBtnLote">📦 Lote de productos</button>' +
              '</div>' +
              '<p class="sl-nota">Lote: elige hasta ' + MAX_LOTE + ' imágenes (cada una es un producto) y se cargan una por una en este formulario.</p>' +
              '<label class="sl-check"><input type="checkbox" id="slCola" checked> Publicar en segundo plano mientras sigo con la siguiente imagen (recomendado)</label>' +
              '<button type="button" class="sl-link" id="slOlvidar">Borrar lista de ya publicadas</button>' +
            '</div>' +
            '<div id="slPanel" class="sl-panel" style="display:none">' +
              '<div class="sl-fila"><strong id="slContador"></strong><span id="slGuardadas" class="sl-ok"></span></div>' +
              '<div class="sl-pista"><div id="slBarra" class="sl-barra"></div></div>' +
              '<div id="slArchivo" class="sl-archivo"></div>' +
              '<label class="sl-check"><input type="checkbox" id="slMantener" checked> Mantener precios, medidas, descripción y etiquetas del producto anterior</label>' +
              '<div class="sl-botones">' +
                '<button type="button" class="sl-btn" id="slSaltar">Saltar esta imagen</button>' +
                '<button type="button" class="sl-btn sl-peligro" id="slSalir">Salir del lote</button>' +
              '</div>' +
            '</div>' +
            '<div id="slEstado" class="sl-estado" style="display:none">' +
              '<strong id="slEstadoTexto"></strong>' +
              '<span id="slEstadoActual" class="sl-archivo"></span>' +
              '<span id="slEstadoAviso" class="sl-aviso"></span>' +
              '<span id="slFallidos" class="sl-fallidos" style="display:none"></span>' +
              '<button type="button" class="sl-btn" id="slReintentar" style="display:none"></button>' +
            '</div>' +
            '<input type="file" id="slArchivos" accept="image/*" multiple style="display:none">';
        cuerpo.insertBefore(caja, cuerpo.firstChild);
        $('slBtnLote').addEventListener('click', elegirArchivos);
        $('slArchivos').addEventListener('change', alElegir);
        $('slSaltar').addEventListener('click', saltar);
        $('slSalir').addEventListener('click', salir);
        $('slOlvidar').addEventListener('click', olvidarGuardadas);
        $('slReintentar').addEventListener('click', reintentarFallidos);
        pintar();
    }

    // Avisa antes de cerrar la página si todavía hay productos sin publicar
    window.addEventListener('beforeunload', function (e) {
        if (pendientes.length || publicando) { e.preventDefault(); e.returnValue = ''; return ''; }
    });

    window.SubidaMasiva = {
        activo: function () { return activo; },
        textoBtn: textoBotonGuardar,
        enCola: enCola,
        hayLugar: hayLugar,
        encolar: encolar,
        alGuardar: alGuardar
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
})();
