// ══════════════════════════════════════════════════════════════════════════════
// VELAS KUKÚMITA — Cuadrícula de productos (solo administradores, solo computadora)
// Se carga DESPUÉS de config-sitio.js (usa: _esAdminUI, auth, ADMIN_ENDPOINT, listaProductos, mostrarToast,
// cargarDesdeGoogleSheets y window._configSitioUtil).
//
// QUÉ HACE
//   · Botón «🧱 Cuadrícula de productos» dentro del ⚙️: abre una pantalla con TODOS los productos de la hoja, del primero
//     al último, en una sola página y en 10 columnas (solo si la pantalla mide 1024 px o más).
//   · Se arrastra un producto y se suelta sobre la posición donde debe quedar; los demás se recorren. Se puede repetir
//     las veces que se quiera, deshacer, o descartar todo. Nada se escribe en la hoja hasta presionar
//     «Guardar y mover productos» (acción «reordenar» del Apps Script, que vuelve a verificar el token de Firebase).
//   · «☑️ Seleccionar para eliminar»: se marcan varios productos con un clic (o todos los de una zona) y se borran de la hoja de una sola vez
//     (acción «eliminarvarios» del Apps Script: verifica cada fila por su nombre y los de abajo suben sin dejar huecos).
//   · Separación de zonas: una línea marca dónde empieza cada página del sitio (cada 30 productos = 3 filas de 10) y un
//     filtro por evento/celebración, etiqueta, más vendidos u ofertas resalta (o muestra solo) esa zona.
// ══════════════════════════════════════════════════════════════════════════════
(function () {
    'use strict';

    var POR_PAGINA = 30;          // debe coincidir con la paginación del sitio (app.js)
    var ANCHO_MIN_PC = 1024;

    var overlay = null, grid = null, cuerpo = null, selFiltro = null, chkSolo = null;
    var txtEstado = null, btnGuardar = null, btnDeshacer = null, btnDescartar = null, txtMsg = null;
    var items = [], porId = {}, original = [], orden = [], historial = [];
    var celdaEditando = null;
    var btnAjustes = null, menuAjustes = null, chkOscuro = null;
    var observador = null, scrollBloqueado = false, ocultos = [];
    var filtro = '', soloFiltro = false, guardando = false, arrastrando = null, recienId = null;
    // Selección para eliminar varios productos (seleccion: id del producto → true)
    var modoSel = false, seleccion = {};
    var btnSelModo = null, btnSelVisibles = null, btnSelQuitar = null, btnSelEliminar = null, lblSel = null;

    function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function esAdmin() {
        var u = (typeof auth !== 'undefined') ? auth.currentUser : null;
        return (typeof _esAdminUI === 'function') && _esAdminUI(u);
    }
    function esPC() { return window.matchMedia && window.matchMedia('(min-width:' + ANCHO_MIN_PC + 'px)').matches; }
    function U() { return window._configSitioUtil || { normSlug: function (s) { return String(s || '').toLowerCase(); }, claveSlug: function (s) { return String(s || '').toLowerCase(); }, nombreFiltro: function (f) { return f; } }; }
    function dinero(n) { n = Number(n) || 0; return '$' + n.toLocaleString('es-MX', { maximumFractionDigits: 2 }); }
    function toast(m) { if (typeof mostrarToast === 'function') mostrarToast(m); else console.log(m); }

    // ── Modo oscuro (se recuerda en este navegador) ──
    function leerOscuro() { try { return localStorage.getItem('cgModoOscuro') === '1'; } catch (e) { return false; } }
    function guardarOscuro(v) { try { localStorage.setItem('cgModoOscuro', v ? '1' : '0'); } catch (e) { /* sin almacenamiento */ } }
    function aplicarOscuro(v) { if (overlay) overlay.classList.toggle('cg-oscuro', !!v); }

    // ── Datos: los productos de la hoja en su orden actual (id = fila de la hoja − 1) ──
    function cargarItems() {
        var u = U();
        var L = (typeof listaProductos !== 'undefined' && listaProductos) ? listaProductos.slice() : [];
        L.sort(function (a, b) { return a.id - b.id; });
        items = L.map(function (p) {
            return {
                id: p.id,
                fila: p.id + 1,
                nombre: String(p.nombre || ''),
                img: p.imagen || '',
                eventos: String(p.eventos || '').split('|').map(u.claveSlug).filter(function (e) { return e && e !== 'sin-evento' && e !== 'sin'; }),
                tipos: (p.tipos || []).map(u.normSlug).filter(function (t) { return t && t !== 'sin-etiqueta'; }),
                oferta: !!p.oferta,
                mas: !!p.masVendido,
                precio: p.precioNormal || 0,
                sinPrecio: p.modoPrecio === 'sinprecio',   // aún sin precio asignado: no se muestra como $0
                mayoreo: p.precioBazar || 0,
                precioOferta: p.precioOferta || 0
            };
        });
        porId = {}; items.forEach(function (it) { porId[it.id] = it; });
        original = items.map(function (it) { return it.id; });
        orden = items.slice();
        historial = [];
        filtro = ''; soloFiltro = false; recienId = null;
        modoSel = false; seleccion = {};
    }

    function coincide(it, f) {
        if (!f) return true;
        var p = f.split(':'), tipo = p[0], v = p.slice(1).join(':');
        if (tipo === 'evento') return it.eventos.indexOf(v) !== -1;
        if (tipo === 'tipo') return it.tipos.indexOf(v) !== -1;
        if (tipo === 'especial') return v === 'masvendido' ? it.mas : v === 'oferta' ? it.oferta : false;
        return false;
    }

    function llenarFiltro() {
        var u = U(), ev = {}, ti = {}, nMas = 0, nOf = 0;
        items.forEach(function (it) {
            it.eventos.forEach(function (e) { ev[e] = (ev[e] || 0) + 1; });
            it.tipos.forEach(function (t) { ti[t] = (ti[t] || 0) + 1; });
            if (it.mas) nMas++; if (it.oferta) nOf++;
        });
        selFiltro.innerHTML = '';
        function op(parent, valor, texto) { var o = document.createElement('option'); o.value = valor; o.textContent = texto; parent.appendChild(o); }
        op(selFiltro, '', 'Todos los productos (' + items.length + ')');
        var g1 = document.createElement('optgroup'); g1.label = 'Eventos / celebraciones';
        Object.keys(ev).sort().forEach(function (k) { op(g1, 'evento:' + k, u.nombreFiltro('evento:' + k) + ' (' + ev[k] + ')'); });
        if (g1.children.length) selFiltro.appendChild(g1);
        var g2 = document.createElement('optgroup'); g2.label = 'Etiquetas';
        Object.keys(ti).sort().forEach(function (k) { op(g2, 'tipo:' + k, u.nombreFiltro('tipo:' + k) + ' (' + ti[k] + ')'); });
        if (g2.children.length) selFiltro.appendChild(g2);
        var g3 = document.createElement('optgroup'); g3.label = 'Especiales';
        op(g3, 'especial:masvendido', 'Más vendidos (' + nMas + ')'); op(g3, 'especial:oferta', 'En oferta (' + nOf + ')');
        selFiltro.appendChild(g3);
        selFiltro.value = '';
    }

    // ── Pintar la cuadrícula ──
    function cambios() { var n = 0; for (var i = 0; i < orden.length; i++) if (original[i] !== orden[i].id) n++; return n; }

    // Solo se cargan las imágenes que están en pantalla (más un margen); las que quedan lejos se liberan de la memoria.
    // El navegador las vuelve a pedir desde su caché al regresar, así que no se vuelven a descargar.
    function prepararObservador() {
        if (observador) observador.disconnect();
        if (!('IntersectionObserver' in window)) { observador = null; return; }
        observador = new IntersectionObserver(function (entradas) {
            entradas.forEach(function (en) {
                var im = en.target;
                if (en.isIntersecting) { if (!im.getAttribute('src')) im.src = im.getAttribute('data-src'); }
                else if (im.getAttribute('src')) im.removeAttribute('src');
            });
        }, { root: cuerpo, rootMargin: '700px 0px' });
    }
    // Mientras la cuadrícula está abierta: el fondo no se desplaza (mismo bloqueo que usan los demás modales) y se oculta,
    // para que el navegador no lo siga pintando.
    function bloquearFondo() {
        if (!scrollBloqueado && typeof _bloquearScrollBody === 'function') { _bloquearScrollBody(); scrollBloqueado = true; }
        else if (!scrollBloqueado) { document.body.style.overflow = 'hidden'; }
        ocultos = [];
        Array.prototype.forEach.call(document.body.children, function (h) {
            if (h === overlay || /^(SCRIPT|STYLE|LINK|NOSCRIPT)$/.test(h.tagName) || /toast/i.test(h.id + ' ' + h.className)) return;
            ocultos.push([h, h.style.visibility]); h.style.visibility = 'hidden';
        });
    }
    function liberarFondo() {
        ocultos.forEach(function (o) { o[0].style.visibility = o[1]; });
        ocultos = [];
        if (scrollBloqueado) { scrollBloqueado = false; if (typeof _desbloquearScrollBody === 'function') _desbloquearScrollBody(); }
        else document.body.style.overflow = '';
    }

    function pintar() {
        var posOriginal = {}; original.forEach(function (id, i) { posOriginal[id] = i; });
        prepararObservador();
        var frag = document.createDocumentFragment(), solo = !!(soloFiltro && filtro), hayFiltro = !!filtro, coinciden = 0;
        orden.forEach(function (it, i) {
            var ok = coincide(it, filtro);
            if (ok && hayFiltro) coinciden++;
            if (solo && !ok) return;
            if (!solo && i % POR_PAGINA === 0) {
                var pag = Math.floor(i / POR_PAGINA) + 1;
                frag.appendChild(el('div', 'cg-pagina', 'Página ' + pag + ' del sitio · posiciones ' + (i + 1) + ' a ' + Math.min(i + POR_PAGINA, orden.length)));
            }
            var c = el('div', 'cg-celda');
            c.setAttribute('draggable', modoSel ? 'false' : 'true');
            c.setAttribute('data-i', String(i));
            c.title = it.nombre;
            if (posOriginal[it.id] !== i) c.classList.add('cg-cambio');
            if (hayFiltro) c.classList.add(ok ? 'cg-resalta' : 'cg-tenue');
            if (it.id === recienId) c.classList.add('cg-recien');
            if (modoSel && seleccion[it.id]) c.classList.add('cg-marcada');
            var foto = el('div', 'cg-foto');
            if (it.img) { var im = document.createElement('img'); im.setAttribute('data-src', it.img); im.alt = ''; im.decoding = 'async'; im.draggable = false; foto.appendChild(im); if (observador) observador.observe(im); }
            var envoltura = el('div', 'cg-fotowrap');
            envoltura.appendChild(foto);
            var bLapiz = el('button', 'cg-lapiz', '✏️'); bLapiz.type = 'button'; bLapiz.draggable = false;
            bLapiz.title = 'Editar imagen, nombre y precios'; bLapiz.setAttribute('aria-label', 'Editar ' + it.nombre);
            var bBorrar = el('button', 'cg-borrar', '🗑️'); bBorrar.type = 'button'; bBorrar.draggable = false;
            bBorrar.title = 'Eliminar este producto'; bBorrar.setAttribute('aria-label', 'Eliminar ' + it.nombre);
            envoltura.appendChild(bLapiz); envoltura.appendChild(bBorrar);
            c.appendChild(envoltura);
            c.appendChild(el('span', 'cg-pos', String(i + 1)));
            if (posOriginal[it.id] !== i) c.appendChild(el('span', 'cg-antes', 'antes ' + (posOriginal[it.id] + 1)));
            var nom = el('div', 'cg-nombre', it.nombre); nom.setAttribute('data-campo', 'nombre'); nom.title = 'Clic para cambiar el nombre';
            c.appendChild(nom);
            var pr = el('div', 'cg-precio');
            var pn = el('span', 'cg-p-normal', it.sinPrecio && !(Number(it.precio) > 0) ? 'Precio por consultar' : dinero(it.precio)); pn.setAttribute('data-campo', 'precio'); pn.title = 'Clic para cambiar el precio';
            pr.appendChild(pn);
            if (it.precioOferta && it.precioOferta < it.precio) {
                pn.classList.add('cg-tachado');
                var po = el('span', 'cg-p-oferta', dinero(it.precioOferta)); po.setAttribute('data-campo', 'oferta'); po.title = 'Clic para cambiar el precio de oferta';
                pr.appendChild(po);
            }
            c.appendChild(pr);
            frag.appendChild(c);
        });
        grid.innerHTML = '';
        grid.appendChild(frag);
        if (hayFiltro && !coinciden) grid.appendChild(el('div', 'cg-vacio', 'Ningún producto tiene ese filtro.'));
        estado();
    }

    function estado() {
        var n = cambios();
        txtEstado.textContent = orden.length + ' productos · ' + (n ? n + (n === 1 ? ' cambio sin guardar' : ' cambios sin guardar') : 'sin cambios');
        btnGuardar.disabled = guardando || n === 0;
        btnDescartar.disabled = guardando || n === 0;
        btnDeshacer.disabled = guardando || !historial.length;
        refrescarSel();
    }
    // ── Selección para eliminar ──
    function refrescarSel() {
        if (!btnSelModo) return;
        var n = Object.keys(seleccion).length;
        btnSelModo.textContent = modoSel ? '✖ Salir de la selección' : '☑️ Seleccionar para eliminar';
        btnSelModo.disabled = guardando;
        [btnSelVisibles, btnSelQuitar, btnSelEliminar, lblSel].forEach(function (b) { b.style.display = modoSel ? '' : 'none'; });
        btnSelVisibles.disabled = btnSelQuitar.disabled = guardando;
        btnSelEliminar.textContent = '🗑️ Eliminar ' + n;
        btnSelEliminar.disabled = guardando || !n;
        lblSel.textContent = n ? n + (n === 1 ? ' marcado' : ' marcados') : 'Haz clic en las fotos para marcarlas.';
        if (grid) grid.classList.toggle('cg-modo-sel', modoSel);
    }
    // Pone o quita la marca roja (y el arrastre) en las celdas que ya están dibujadas, sin volver a pintar todo
    function marcarCeldas() {
        Array.prototype.forEach.call(grid.querySelectorAll('.cg-celda'), function (c) {
            var it = orden[Number(c.getAttribute('data-i'))];
            c.classList.toggle('cg-marcada', !!(modoSel && it && seleccion[it.id]));
            c.setAttribute('draggable', modoSel ? 'false' : 'true');
        });
    }
    function alternarModoSel() {
        if (guardando) return;
        if (!modoSel && cambios()) { mensaje('Primero guarda o descarta los cambios de posición; luego podrás seleccionar productos para eliminar.', true); return; }
        modoSel = !modoSel; if (!modoSel) seleccion = {};
        mensaje('');
        marcarCeldas(); refrescarSel();
    }
    function marcarVisibles() {
        // Con una zona elegida en el filtro: solo los de esa zona. Sin filtro: todos los productos.
        orden.forEach(function (it) { if (!filtro || coincide(it, filtro)) seleccion[it.id] = true; });
        marcarCeldas(); refrescarSel();
    }
    function quitarMarcas() { seleccion = {}; marcarCeldas(); refrescarSel(); }
    function eliminarSeleccion() {
        if (guardando) return;
        var lista = Object.keys(seleccion).map(function (id) { return porId[id]; }).filter(Boolean);
        var n = lista.length;
        if (!n) return;
        lista.sort(function (a, b) { return a.fila - b.fila; });
        var muestra = lista.slice(0, 8).map(function (it) { return it.nombre; }).join('\n• ');
        if (!window.confirm('Vas a ELIMINAR ' + n + ' producto' + (n > 1 ? 's' : '') + ' de la hoja de Google Sheets (no se puede deshacer y desaparecerán del sitio para todos):\n\n• ' + muestra + (n > 8 ? '\n… y ' + (n - 8) + ' más' : '') + '\n\nLos productos de abajo subirán de fila. ¿Eliminar?')) return;
        if (n >= 10 && !window.confirm('Son ' + n + ' productos. ¿Confirmas otra vez que quieres eliminarlos todos?')) return;
        guardando = true; estado(); mensaje('Eliminando ' + n + ' productos… no cierres esta pantalla.');
        enviar({ accion: 'eliminarvarios', items: lista.map(function (it) { return { fila: it.fila, nombre: it.nombre }; }) }).then(function (d) {
            guardando = false; mensaje('');
            var elim = (d.eliminados || []).length, om = d.omitidos || [];
            if (!elim) {   // no se borró nada: la pantalla sigue abierta para que se pueda revisar
                estado(); mensaje('No se eliminó ningún producto.', true);
                avisoEliminados(d, function () { });
                return;
            }
            toast('🗑️ ' + elim + (elim === 1 ? ' producto eliminado' : ' productos eliminados') + (om.length ? ' · ' + om.length + ' omitidos' : ''));
            // Las filas de abajo subieron: se cierra la cuadrícula y se recarga el catálogo desde la hoja.
            var despues = function () {
                cerrar(true);
                if (typeof cargarDesdeGoogleSheets === 'function') setTimeout(cargarDesdeGoogleSheets, 1200);
            };
            avisoEliminados(d, despues);
        }).catch(function (e) {
            guardando = false; estado();
            mensaje('No se pudo eliminar: ' + traducirError(e) + ' (Si dudas, revisa la hoja: pudo borrarse algo antes del error.)', true);
        });
    }
    function mensaje(t, error) { txtMsg.textContent = t || ''; txtMsg.style.color = error ? '#c0392b' : ''; }

    // ── Mover ──
    function mover(desde, hasta) {
        if (desde === hasta || desde < 0 || hasta < 0 || desde >= orden.length || hasta >= orden.length) return;
        historial.push(orden.slice()); if (historial.length > 200) historial.shift();
        var it = orden.splice(desde, 1)[0];
        orden.splice(hasta, 0, it);        // el producto queda exactamente en la posición donde se soltó
        recienId = it.id;
        mensaje('');
        pintar();
    }
    function deshacer() { if (!historial.length || guardando) return; orden = historial.pop(); recienId = null; mensaje(''); pintar(); }
    function descartar() {
        if (guardando || !cambios()) return;
        if (!window.confirm('¿Descartar todos los cambios de posición que no has guardado?')) return;
        orden = original.map(function (id) { return porId[id]; }); historial = []; recienId = null; mensaje(''); pintar();
    }

    // ── Guardar en la hoja ──
    function guardar() {
        if (guardando) return;
        var n = cambios();
        if (!n) return;
        var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
        if (!esAdmin() || !user) { mensaje('Tu sesión no está autorizada.', true); return; }
        if (!window.confirm('Se van a reacomodar ' + n + ' productos en la hoja de Google Sheets.\n\nTambién cambiará el orden para todos los visitantes del sitio. ¿Guardar y mover los productos?')) return;
        guardando = true; estado(); mensaje('Guardando… no cierres esta pantalla.');
        user.getIdToken(true).then(function (tok) {
            return fetch(ADMIN_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify({
                    idToken: tok, accion: 'reordenar',
                    orden: orden.map(function (it) { return it.fila; }),      // fila actual de cada producto, en el orden nuevo
                    nombres: orden.map(function (it) { return it.nombre; })   // para que el servidor detecte si la hoja cambió
                })
            });
        }).then(function (r) { return r.json(); }).then(function (d) {
            if (!d.ok) throw new Error(d.error || 'Error del servidor');
            toast('✅ Productos reacomodados');
            guardando = false;
            cerrar(true);
            if (typeof cargarDesdeGoogleSheets === 'function') cargarDesdeGoogleSheets();   // recarga el catálogo con el nuevo orden
        }).catch(function (e) {
            var m = String((e && e.message) || e);
            if (/Falta el nombre|Precio inv/i.test(m)) m = 'el Apps Script todavía no tiene la acción de reordenar: pega el codigo.gs nuevo y publícalo otra vez.';
            guardando = false; estado();
            mensaje('No se pudo guardar: ' + m, true);
        });
    }

    // ── Arrastrar y soltar ──
    function celdaDe(e) { return e.target && e.target.closest ? e.target.closest('.cg-celda') : null; }
    function limpiarDestino() { var d = grid.querySelector('.cg-destino'); if (d) d.classList.remove('cg-destino'); }
    function engancharArrastre() {
        grid.addEventListener('dragstart', function (e) {
            var c = celdaDe(e); if (!c || guardando || modoSel) { e.preventDefault(); return; }
            arrastrando = Number(c.getAttribute('data-i'));
            e.dataTransfer.effectAllowed = 'move';
            try { e.dataTransfer.setData('text/plain', String(arrastrando)); } catch (x) { /* nada */ }
            setTimeout(function () { c.classList.add('cg-arrastrando'); }, 0);
        });
        cuerpo.addEventListener('dragover', function (e) {
            if (arrastrando == null) return;
            e.preventDefault(); e.dataTransfer.dropEffect = 'move';
            var c = celdaDe(e);
            if (c && !c.classList.contains('cg-destino')) { limpiarDestino(); c.classList.add('cg-destino'); }
            // desplazamiento automático al acercarse al borde superior / inferior
            var r = cuerpo.getBoundingClientRect();
            if (e.clientY < r.top + 80) cuerpo.scrollTop -= 22; else if (e.clientY > r.bottom - 80) cuerpo.scrollTop += 22;
        });
        cuerpo.addEventListener('drop', function (e) {
            if (arrastrando == null) return;
            e.preventDefault();
            var c = celdaDe(e), desde = arrastrando;
            arrastrando = null;
            if (c) mover(desde, Number(c.getAttribute('data-i'))); else pintar();
        });
        grid.addEventListener('dragend', function () { arrastrando = null; limpiarDestino(); var a = grid.querySelector('.cg-arrastrando'); if (a) a.classList.remove('cg-arrastrando'); });
    }

    // ── Editar (lápiz) y eliminar (papelera) un producto ──
    // Las dos acciones se aplican al instante en la hoja (no esperan a «Guardar y mover productos»), así que se
    // bloquean mientras haya cambios de posición sin guardar: la fila de cada producto cambiaría al guardarlos.
    var modal = null, modalBusy = false;

    function cerrarModal() { if (modal && !modalBusy) { modal.remove(); modal = null; } }
    function abrirModal(titulo) {
        cerrarModal();
        modal = el('div', 'cg-modal-fondo');
        var caja = el('div', 'cg-modal'); caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true');
        caja.appendChild(el('h4', 'cg-modal-titulo', titulo));
        modal.appendChild(caja);
        overlay.appendChild(modal);
        return caja;
    }
    function campo(caja, etiqueta, tipo, valor, extra) {
        var l = el('label', 'cg-campo'); l.appendChild(el('span', '', etiqueta));
        var i = document.createElement('input'); i.type = tipo; i.value = valor == null ? '' : valor;
        if (extra) Object.keys(extra).forEach(function (k) { i.setAttribute(k, extra[k]); });
        l.appendChild(i); caja.appendChild(l); return i;
    }
    function pedirToken() {
        var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
        if (!esAdmin() || !user) return Promise.reject(new Error('Tu sesión no está autorizada.'));
        return user.getIdToken(true);
    }
    function enviar(cuerpo) {
        return pedirToken().then(function (tok) {
            cuerpo.idToken = tok;
            return fetch(ADMIN_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(cuerpo) });
        }).then(function (r) { return r.json(); }).then(function (d) {
            if (!d.ok) throw new Error(d.error || 'Error del servidor');
            return d;
        });
    }
    function traducirError(e) {
        var m = String((e && e.message) || e);
        // Si el Apps Script aún no tiene el código nuevo, cae en la rama de "agregar producto" y responde esto:
        if (/Falta el imagen|Falta la imagen|Falta el nombre|Precio inv/i.test(m)) m = 'el Apps Script todavía no tiene las acciones nuevas: pega el codigo.gs nuevo y publícalo otra vez.';
        return m;
    }
    // Resumen de lo que pasó con las imágenes en ImgBB (enlaces de borrado de un clic cuando existen)
    function avisoImgbb(d, alCerrar) {
        var n = (d.imgbbBorrar || []).length, sin = d.imgbbSinEnlace || 0;
        if (!n && !sin) { alCerrar(); return; }
        var caja = abrirModal('Imágenes en ImgBB');
        if (n) {
            caja.appendChild(el('p', 'cg-modal-txt', 'Para borrarlas también de tu galería de ImgBB abre cada enlace y confirma ahí el borrado:'));
            d.imgbbBorrar.forEach(function (u, i) {
                var a = el('a', 'cg-enlace', 'Borrar imagen ' + (i + 1) + ' en ImgBB ↗'); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer';
                caja.appendChild(a);
            });
        }
        if (sin) caja.appendChild(el('p', 'cg-modal-txt', (sin === 1 ? 'Una imagen' : sin + ' imágenes') + ' se subió antes de que el sistema guardara enlaces de borrado, así que ' + 'tendrás que quitar' + (sin === 1 ? 'la' : 'las') + ' a mano desde tu cuenta de ImgBB.'));
        var f = el('div', 'cg-modal-fila'); var ok = el('button', 'cg-btn principal', 'Listo'); ok.type = 'button';
        ok.addEventListener('click', function () { cerrarModal(); alCerrar(); });
        f.appendChild(ok); caja.appendChild(f);
    }

    // Tras eliminar varios: si el servidor omitió alguno (la hoja había cambiado), se explica cuáles y por qué; luego, lo de ImgBB
    function avisoEliminados(d, alCerrar) {
        var om = d.omitidos || [];
        if (!om.length) { avisoImgbb(d, alCerrar); return; }
        var caja = abrirModal('Algunos productos no se eliminaron');
        caja.appendChild(el('p', 'cg-modal-txt', 'Se eliminaron ' + (d.eliminados || []).length + '. Estos se omitieron para no borrar algo equivocado:'));
        om.slice(0, 12).forEach(function (o) { caja.appendChild(el('p', 'cg-modal-txt', '• ' + o.nombre + ' — ' + o.motivo)); });
        if (om.length > 12) caja.appendChild(el('p', 'cg-modal-txt', '… y ' + (om.length - 12) + ' más.'));
        var f = el('div', 'cg-modal-fila'); var ok = el('button', 'cg-btn principal', 'Continuar'); ok.type = 'button';
        ok.addEventListener('click', function () { cerrarModal(); avisoImgbb(d, alCerrar); });
        f.appendChild(ok); caja.appendChild(f);
    }

    function abrirEditar(it) {
        var caja = abrirModal('✏️ Editar producto');
        var iNombre = campo(caja, 'Nombre', 'text', it.nombre, { maxlength: '200' });
        var iPrecio = campo(caja, 'Precio', 'number', it.precio || '', { min: '0', step: 'any', inputmode: 'decimal' });
        var iMay = campo(caja, 'Precio de mayoreo (opcional)', 'number', it.mayoreo || '', { min: '0', step: 'any', inputmode: 'decimal' });
        var iOf = campo(caja, 'Precio de oferta (opcional, menor al precio)', 'number', it.precioOferta || '', { min: '0', step: 'any', inputmode: 'decimal' });

        var bloqueImg = el('div', 'cg-campo'); bloqueImg.appendChild(el('span', '', 'Imagen principal (elige un archivo para reemplazarla)'));
        var vista = document.createElement('img'); vista.className = 'cg-vista'; vista.alt = ''; if (it.img) vista.src = it.img;
        bloqueImg.appendChild(vista);
        var iFile = document.createElement('input'); iFile.type = 'file'; iFile.accept = 'image/*'; bloqueImg.appendChild(iFile);
        caja.appendChild(bloqueImg);

        var msg = el('div', 'cg-modal-msg'); caja.appendChild(msg);
        var fila = el('div', 'cg-modal-fila');
        var bCancel = el('button', 'cg-btn', 'Cancelar'); bCancel.type = 'button';
        var bGuardar = el('button', 'cg-btn principal', '💾 Guardar'); bGuardar.type = 'button';
        fila.appendChild(bCancel); fila.appendChild(bGuardar); caja.appendChild(fila);

        var nueva = null;   // { base64, nombre, dataUrl }
        iFile.addEventListener('change', function () {
            nueva = null; msg.textContent = ''; msg.style.color = '';
            var f = iFile.files && iFile.files[0]; if (!f) return;
            if (typeof _convertirArchivoImagenProducto !== 'function') { msg.textContent = 'No se pudo preparar la imagen (falta app.js).'; msg.style.color = '#c0392b'; return; }
            msg.textContent = 'Preparando imagen…';
            _convertirArchivoImagenProducto(f).then(function (r) { nueva = r; vista.src = r.dataUrl; msg.textContent = ''; })
                .catch(function (e) { msg.textContent = String(e); msg.style.color = '#c0392b'; iFile.value = ''; });
        });
        bCancel.addEventListener('click', cerrarModal);
        bGuardar.addEventListener('click', function () {
            if (modalBusy) return;
            var nombre = iNombre.value.trim(), precio = iPrecio.value.trim(), may = iMay.value.trim(), of = iOf.value.trim();
            function err(t) { msg.textContent = t; msg.style.color = '#c0392b'; }
            if (!nombre) return err('Escribe el nombre del producto.');
            if (precio === '' || isNaN(Number(precio)) || Number(precio) < 0) return err('Escribe un precio válido.');
            if (may !== '' && (isNaN(Number(may)) || Number(may) < 0)) return err('El precio de mayoreo no es válido.');
            if (of !== '' && (isNaN(Number(of)) || Number(of) < 0)) return err('El precio de oferta no es válido.');
            if (of !== '' && Number(of) >= Number(precio)) return err('El precio de oferta debe ser menor al precio original.');
            modalBusy = true; bGuardar.disabled = true; bCancel.disabled = true;
            msg.style.color = ''; msg.textContent = nueva ? 'Subiendo imagen y guardando…' : 'Guardando…';
            var cuerpo = { accion: 'editarrapido', filaEditar: it.fila, nombreActual: it.nombre, nombre: nombre, precio: precio, precioMayoreo: may, precioOferta: of };
            if (nueva) { cuerpo.imagenNueva = nueva.base64; cuerpo.imagenNombre = nueva.nombre; }
            enviar(cuerpo).then(function (d) {
                modalBusy = false;
                it.nombre = nombre; it.precio = Number(precio); it.mayoreo = may === '' ? 0 : Number(may); it.precioOferta = of === '' ? 0 : Number(of);
                if (d.imagen) it.img = d.imagen;
                cerrarModal(); pintar(); toast('✅ Producto actualizado');
                if (typeof cargarDesdeGoogleSheets === 'function') setTimeout(cargarDesdeGoogleSheets, 1200);
                avisoImgbb(d, function () { });
            }).catch(function (e) {
                modalBusy = false; bGuardar.disabled = false; bCancel.disabled = false;
                err('No se pudo guardar: ' + traducirError(e));
            });
        });
        iNombre.focus();
    }

    function eliminar(it) {
        if (!window.confirm('¿Eliminar «' + it.nombre + '» de la hoja de Google Sheets?\n\nEsta acción no se puede deshacer y el producto desaparecerá del sitio para todos.')) return;
        guardando = true; estado(); mensaje('Eliminando «' + it.nombre + '»… no cierres esta pantalla.');
        enviar({ accion: 'eliminar', filaEditar: it.fila, nombreActual: it.nombre }).then(function (d) {
            guardando = false; mensaje('');
            toast('🗑️ Producto eliminado');
            // Las filas de abajo subieron una posición: se cierra la cuadrícula y se recarga el catálogo desde la hoja.
            var despues = function () {
                cerrar(true);
                if (typeof cargarDesdeGoogleSheets === 'function') setTimeout(cargarDesdeGoogleSheets, 1200);
            };
            avisoImgbb(d, despues);
        }).catch(function (e) {
            guardando = false; estado();
            mensaje('No se pudo eliminar: ' + traducirError(e), true);
        });
    }

    // Clic en el nombre o en un precio: se edita ahí mismo (Enter o clic fuera = guardar, Esc = cancelar).
    var timerRecarga = null;
    function editarEnLinea(it, nodo, campo, celda) {
        if (celdaEditando) return;
        var valor = campo === 'nombre' ? it.nombre : campo === 'precio' ? it.precio : it.precioOferta;
        var inp = document.createElement('input');
        inp.className = 'cg-inline';
        inp.type = campo === 'nombre' ? 'text' : 'number';
        if (campo === 'nombre') inp.maxLength = 200; else { inp.min = '0'; inp.step = 'any'; inp.setAttribute('inputmode', 'decimal'); }
        inp.value = valor == null ? '' : valor;
        celdaEditando = celda; celda.setAttribute('draggable', 'false');
        nodo.replaceWith(inp); inp.focus(); inp.select();
        var terminado = false;
        function salir() { terminado = true; celdaEditando = null; pintar(); }
        function confirmar() {
            if (terminado) return;
            var t = inp.value.trim(), nuevo = { nombre: it.nombre, precio: it.precio, precioOferta: it.precioOferta };
            if (campo === 'nombre') {
                if (!t) { mensaje('El nombre no puede quedar vacío.', true); return salir(); }
                nuevo.nombre = t.replace(/[\r\n\t]+/g, ' ');
            } else {
                if (campo === 'precio' && (t === '' || isNaN(Number(t)) || Number(t) < 0)) { mensaje('Escribe un precio válido.', true); return salir(); }
                if (campo === 'oferta' && t !== '' && (isNaN(Number(t)) || Number(t) < 0)) { mensaje('Escribe un precio de oferta válido.', true); return salir(); }
                if (campo === 'precio') nuevo.precio = Number(t); else nuevo.precioOferta = t === '' ? 0 : Number(t);
            }
            if (nuevo.precioOferta && nuevo.precioOferta >= nuevo.precio) { mensaje('El precio de oferta debe ser menor al precio original.', true); return salir(); }
            if (nuevo.nombre === it.nombre && nuevo.precio === it.precio && nuevo.precioOferta === it.precioOferta) return salir();
            terminado = true; inp.disabled = true; guardando = true; estado(); mensaje('Guardando…');
            enviar({
                accion: 'editarrapido', filaEditar: it.fila, nombreActual: it.nombre, nombre: nuevo.nombre,
                precio: String(nuevo.precio), precioMayoreo: it.mayoreo ? String(it.mayoreo) : '', precioOferta: nuevo.precioOferta ? String(nuevo.precioOferta) : ''
            }).then(function () {
                it.nombre = nuevo.nombre; it.precio = nuevo.precio; it.precioOferta = nuevo.precioOferta;
                guardando = false; celdaEditando = null; mensaje(''); pintar(); toast('✅ Guardado');
                clearTimeout(timerRecarga);
                if (typeof cargarDesdeGoogleSheets === 'function') timerRecarga = setTimeout(cargarDesdeGoogleSheets, 1500);
            }).catch(function (e) {
                guardando = false; celdaEditando = null; pintar();
                mensaje('No se pudo guardar: ' + traducirError(e), true);
            });
        }
        inp.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') { e.preventDefault(); confirmar(); }
            else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!terminado) salir(); }
        });
        inp.addEventListener('blur', confirmar);
    }

    function clicBotonProducto(e) {
        if (modoSel) {   // modo selección: un clic en cualquier parte del producto lo marca o desmarca
            var cs = e.target && e.target.closest ? e.target.closest('.cg-celda') : null;
            if (!cs || guardando) return;
            var its = orden[Number(cs.getAttribute('data-i'))]; if (!its) return;
            if (seleccion[its.id]) delete seleccion[its.id]; else seleccion[its.id] = true;
            cs.classList.toggle('cg-marcada', !!seleccion[its.id]);
            refrescarSel();
            return;
        }
        var b = e.target && e.target.closest ? e.target.closest('.cg-lapiz, .cg-borrar, [data-campo]') : null;
        if (!b || guardando) return;
        e.preventDefault(); e.stopPropagation();
        var c = b.closest('.cg-celda'); if (!c) return;
        var it = orden[Number(c.getAttribute('data-i'))]; if (!it) return;
        if (cambios()) { mensaje('Primero guarda o descarta los cambios de posición; luego podrás editar o eliminar productos.', true); return; }
        if (b.hasAttribute('data-campo')) editarEnLinea(it, b, b.getAttribute('data-campo'), c);
        else if (b.classList.contains('cg-lapiz')) abrirEditar(it); else eliminar(it);
    }

    // ── Construir la pantalla ──
    function construir() {
        if (overlay) return;
        overlay = el('div', ''); overlay.id = 'pantallaCuadricula';
        overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', 'Cuadrícula de productos');

        var cab = el('div', 'cg-cab');
        cab.appendChild(el('h3', 'cg-titulo', '🧱 Cuadrícula de productos'));
        var zona = el('div', 'cg-zona');
        zona.appendChild(el('label', '', 'Zona:'));
        selFiltro = document.createElement('select'); selFiltro.className = 'cg-sel'; selFiltro.setAttribute('aria-label', 'Filtrar por evento, etiqueta o especial');
        zona.appendChild(selFiltro);
        var lblSolo = el('label', 'cg-chk'); chkSolo = document.createElement('input'); chkSolo.type = 'checkbox';
        lblSolo.appendChild(chkSolo); lblSolo.appendChild(document.createTextNode(' Mostrar solo esa zona'));
        zona.appendChild(lblSolo);
        cab.appendChild(zona);
        txtEstado = el('div', 'cg-estado');
        cab.appendChild(txtEstado);
        var acc = el('div', 'cg-acc');
        btnDeshacer = el('button', 'cg-btn', '↩ Deshacer'); btnDeshacer.type = 'button';
        btnDescartar = el('button', 'cg-btn', 'Descartar cambios'); btnDescartar.type = 'button';
        btnGuardar = el('button', 'cg-btn principal', 'Guardar y mover productos'); btnGuardar.type = 'button';
        var btnCerrar = el('button', 'cg-btn', '✕ Cerrar'); btnCerrar.type = 'button';
        btnAjustes = el('button', 'cg-btn cg-ajustes', '⚙️'); btnAjustes.type = 'button';
        btnAjustes.title = 'Ajustes'; btnAjustes.setAttribute('aria-label', 'Ajustes'); btnAjustes.setAttribute('aria-haspopup', 'true');
        [btnDeshacer, btnDescartar, btnGuardar, btnCerrar, btnAjustes].forEach(function (b) { acc.appendChild(b); });
        cab.appendChild(acc);
        overlay.appendChild(cab);

        menuAjustes = el('div', 'cg-ajustes-menu'); menuAjustes.hidden = true;
        var lblOscuro = el('label', 'cg-ajuste');
        chkOscuro = document.createElement('input'); chkOscuro.type = 'checkbox';
        lblOscuro.appendChild(chkOscuro); lblOscuro.appendChild(document.createTextNode(' 🌙 Modo oscuro'));
        menuAjustes.appendChild(lblOscuro);
        overlay.appendChild(menuAjustes);
        chkOscuro.checked = leerOscuro(); aplicarOscuro(chkOscuro.checked);
        chkOscuro.addEventListener('change', function () { aplicarOscuro(chkOscuro.checked); guardarOscuro(chkOscuro.checked); });
        btnAjustes.addEventListener('click', function (e) { e.stopPropagation(); menuAjustes.hidden = !menuAjustes.hidden; });
        overlay.addEventListener('click', function (e) { if (!menuAjustes.hidden && !(e.target.closest && e.target.closest('.cg-ajustes-menu'))) menuAjustes.hidden = true; });

        var barraSel = el('div', 'cg-barra-sel');
        btnSelModo = el('button', 'cg-btn', '☑️ Seleccionar para eliminar'); btnSelModo.type = 'button';
        btnSelVisibles = el('button', 'cg-btn', 'Marcar los visibles'); btnSelVisibles.type = 'button';
        btnSelVisibles.title = 'Marca todos los productos de la zona elegida (o todos, si no hay zona elegida)';
        btnSelQuitar = el('button', 'cg-btn', 'Quitar marcas'); btnSelQuitar.type = 'button';
        btnSelEliminar = el('button', 'cg-btn peligro', '🗑️ Eliminar 0'); btnSelEliminar.type = 'button';
        lblSel = el('span', 'cg-sel-cuenta', '');
        [btnSelModo, btnSelVisibles, btnSelQuitar, btnSelEliminar, lblSel].forEach(function (b) { barraSel.appendChild(b); });
        overlay.appendChild(barraSel);

        var barra = el('div', 'cg-ayuda');
        barra.appendChild(el('span', '', 'Arrastra un producto y suéltalo sobre la posición donde quieres que quede; los demás se recorren. No se guarda nada en la hoja hasta presionar «Guardar y mover productos».'));
        txtMsg = el('span', 'cg-msg'); barra.appendChild(txtMsg);
        overlay.appendChild(barra);

        cuerpo = el('div', 'cg-cuerpo');
        grid = el('div', 'cg-grid');
        cuerpo.appendChild(grid);
        overlay.appendChild(cuerpo);
        document.body.appendChild(overlay);

        selFiltro.addEventListener('change', function () { filtro = selFiltro.value; pintar(); });
        chkSolo.addEventListener('change', function () { soloFiltro = chkSolo.checked; pintar(); });
        btnDeshacer.addEventListener('click', deshacer);
        btnDescartar.addEventListener('click', descartar);
        btnGuardar.addEventListener('click', guardar);
        btnSelModo.addEventListener('click', alternarModoSel);
        btnSelVisibles.addEventListener('click', marcarVisibles);
        btnSelQuitar.addEventListener('click', quitarMarcas);
        btnSelEliminar.addEventListener('click', eliminarSeleccion);
        btnCerrar.addEventListener('click', function () { cerrar(false); });
        engancharArrastre();
        grid.addEventListener('click', clicBotonProducto);
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && overlay.classList.contains('abierta')) { if (modal) cerrarModal(); else if (menuAjustes && !menuAjustes.hidden) menuAjustes.hidden = true; else cerrar(false); }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && overlay.classList.contains('abierta')) { e.preventDefault(); deshacer(); }
        });
    }

    function abrir() {
        if (!esAdmin()) return;
        if (!esPC()) { toast('La cuadrícula de productos solo está disponible en computadora.'); return; }
        if (typeof listaProductos === 'undefined' || !listaProductos || !listaProductos.length) { toast('Aún no se han cargado los productos.'); return; }
        construir();
        cargarItems();
        llenarFiltro();
        chkSolo.checked = false;
        mensaje('');
        var cfg = document.getElementById('cfgSitioCancelar'); if (cfg) cfg.click();   // cierra el panel ⚙️
        overlay.classList.add('abierta');
        bloquearFondo();
        cuerpo.scrollTop = 0;
        pintar();
    }
    function cerrar(forzar) {
        if (!overlay || !overlay.classList.contains('abierta')) return;
        if (guardando) return;
        if (!forzar && cambios() && !window.confirm('Tienes cambios de posición sin guardar. ¿Salir y perderlos?')) return;
        overlay.classList.remove('abierta');
        liberarFondo();
        if (menuAjustes) menuAjustes.hidden = true;
        if (observador) { observador.disconnect(); observador = null; }
        grid.innerHTML = '';
    }

    // El botón vive dentro del panel ⚙️ (config-sitio.js lo dibuja)
    document.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('#btnAbrirCuadricula')) abrir();
    });
})();
