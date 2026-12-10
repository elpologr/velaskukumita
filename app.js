// ============================================================
// VELAS KUKUMITA — app.js
// JavaScript extraído y organizado desde index.html.
// Incluye:
//   - cargarCatalogo()  : fetch dinámico desde Google Sheets CSV
//   - Drawer lateral
//   - Modales (Producto, QR, Bazar, Uber, Tienda)
//   - Sistema de Favoritos y Carrito
//   - Filtros de productos
//   - Paginación
//   - Compartir (WhatsApp, Facebook, Instagram)
//   - Modo Oscuro, Píldoras, Carruseles, etc.
// ============================================================

// ── Helper: ejecuta fn cuando el DOM esté listo (funciona aunque DOMContentLoaded ya disparó) ──
function _ready(fn) {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', fn);
    } else {
        fn();
    }
}

// ── DATOS DE VIDEOS POR RED SOCIAL ──
// Reemplaza los IDs de YouTube/URLs con los tuyos reales
var _videosRedes = {
    youtube: [
        // Formato: { tipo: 'youtube', id: 'VIDEO_ID', titulo: 'Título' }
        { tipo: 'youtube', id: 'dQw4w9WgXcQ', titulo: 'Video de YouTube 1' },
        { tipo: 'youtube', id: 'dQw4w9WgXcQ', titulo: 'Video de YouTube 2' },
        { tipo: 'youtube', id: 'dQw4w9WgXcQ', titulo: 'Video de YouTube 3' },
        { tipo: 'youtube', id: 'dQw4w9WgXcQ', titulo: 'Video de YouTube 4' },
        { tipo: 'youtube', id: 'dQw4w9WgXcQ', titulo: 'Video de YouTube 5' },
        { tipo: 'youtube', id: 'dQw4w9WgXcQ', titulo: 'Video de YouTube 6' }
    ],
    facebook: [
        // Formato: { tipo: 'facebook', url: 'URL_DEL_VIDEO', titulo: 'Título' }
        // Para videos de Facebook usa la URL completa del video público
        // Ejemplo: { tipo: 'facebook', url: 'https://www.facebook.com/velaskukumita/videos/123456789', titulo: 'Video FB 1' }
    ],
    instagram: [
        // Formato: { tipo: 'instagram', url: 'URL_DEL_REEL', titulo: 'Título' }
        // Ejemplo: { tipo: 'instagram', url: 'https://www.instagram.com/p/CODIGO/', titulo: 'Reel 1' }
    ],
    tiktok: [
        // Formato: { tipo: 'tiktok', url: 'URL_DEL_VIDEO', titulo: 'Título' }
        // Ejemplo: { tipo: 'tiktok', url: 'https://www.tiktok.com/@velaskukumita/video/123456', titulo: 'TikTok 1' }
    ]
};

var _redActiva = null;

function filtrarVideosRed(red) {
    // Si ya está activa la misma red, colapsar
    if (_redActiva === red) {
        _redActiva = null;
        document.getElementById('panelVideosRedes').style.display = 'none';
        _resetBotonesRed();
        detenerTodosLosVideos();
        return;
    }
    _redActiva = red;
    detenerTodosLosVideos();
    _resetBotonesRed();

    // Marcar botón activo con borde más fuerte
    var ids = { youtube:'btnRedYT', facebook:'btnRedFB', instagram:'btnRedIG', tiktok:'btnRedTT' };
    var btn = document.getElementById(ids[red]);
    if (btn) btn.style.boxShadow = '0 0 0 3px rgba(0,0,0,0.18)';

    var videos = (_videosRedes[red] || []).slice(0, 6);
    var grid = document.getElementById('gridVideosRedes');
    grid.innerHTML = '';

    if (videos.length === 0) {
        grid.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:28px; color:#aaa; font-size:0.9rem;">Próximamente agregaremos videos de esta red social. 🎬</div>';
    } else {
        videos.forEach(function(v, i) {
            var celda = document.createElement('div');
            celda.style.cssText = 'border-radius:10px; overflow:hidden; background:#111; position:relative; aspect-ratio:16/9;';

            if (v.tipo === 'youtube') {
                // Thumbnail clicable → carga iframe solo al hacer clic
                celda.innerHTML =
                    '<div class="video-thumb-wrap" data-videoidx="' + i + '" style="width:100%;height:100%;cursor:pointer;position:relative;" onclick="cargarVideoInline(this,' + JSON.stringify(v).replace(/"/g,'&quot;') + ')">' +
                    '<img src="https://img.youtube.com/vi/' + v.id + '/hqdefault.jpg" style="width:100%;height:100%;object-fit:cover;display:block;" loading="lazy">' +
                    '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.28);">' +
                    '<div style="width:52px;height:52px;background:rgba(255,0,0,0.88);border-radius:50%;display:flex;align-items:center;justify-content:center;">' +
                    '<svg width="22" height="22" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg></div></div>' +
                    (v.titulo ? '<div style="position:absolute;bottom:0;left:0;right:0;background:linear-gradient(transparent,rgba(0,0,0,0.7));color:white;font-size:0.7rem;padding:14px 8px 6px;font-weight:600;">' + v.titulo + '</div>' : '') +
                    '</div>';
            } else {
                // Facebook / Instagram / TikTok — placeholder con botón abrir en nueva pestaña
                celda.style.cssText += 'display:flex;flex-direction:column;align-items:center;justify-content:center;background:#1a1a2e;';
                var iconos = { facebook:'🎬', instagram:'🎞️', tiktok:'🎵' };
                celda.innerHTML =
                    '<div style="font-size:2rem;margin-bottom:8px;">' + (iconos[v.tipo]||'▶️') + '</div>' +
                    '<div style="color:#ccc;font-size:0.75rem;text-align:center;padding:0 8px;margin-bottom:10px;">' + (v.titulo || 'Ver video') + '</div>' +
                    '<a href="' + v.url + '" target="_blank" style="background:rgba(255,255,255,0.15);color:white;border:1.5px solid rgba(255,255,255,0.3);border-radius:20px;padding:7px 16px;font-size:0.78rem;font-weight:700;text-decoration:none;font-family:inherit;">Ver video ↗</a>';
            }
            grid.appendChild(celda);
        });
    }

    document.getElementById('panelVideosRedes').style.display = 'block';
}

function cargarVideoInline(wrap, v) {
    // Detener todos los otros iframes activos
    detenerTodosLosVideos();
    var iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube.com/embed/' + v.id + '?autoplay=1&rel=0';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
    iframe.allowFullscreen = true;
    iframe.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:none;';
    iframe.setAttribute('allowfullscreen','');
    wrap.parentElement.innerHTML = '';
    wrap.parentElement.appendChild(iframe);
}

function detenerTodosLosVideos() {
    document.querySelectorAll('#gridVideosRedes iframe').forEach(function(f) {
        var src = f.src;
        f.src = '';
        f.src = src.replace('?autoplay=1', '?autoplay=0').replace('&autoplay=1','');
    });
    // Reemplazar iframes activos con el thumbnail otra vez si el panel está visible
    var grid = document.getElementById('gridVideosRedes');
    if (grid && _redActiva) {
        var videos = (_videosRedes[_redActiva] || []).slice(0, 6);
        var iframes = grid.querySelectorAll('iframe');
        iframes.forEach(function(f) {
            var celda = f.parentElement;
            var idx = Array.from(grid.children).indexOf(celda);
            if (idx >= 0 && videos[idx] && videos[idx].tipo === 'youtube') {
                var v = videos[idx];
                celda.innerHTML =
                    '<div class="video-thumb-wrap" style="width:100%;height:100%;cursor:pointer;position:relative;" onclick="cargarVideoInline(this,' + JSON.stringify(v).replace(/"/g,'&quot;') + ')">' +
                    '<img src="https://img.youtube.com/vi/' + v.id + '/hqdefault.jpg" style="width:100%;height:100%;object-fit:cover;display:block;">' +
                    '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.28);">' +
                    '<div style="width:52px;height:52px;background:rgba(255,0,0,0.88);border-radius:50%;display:flex;align-items:center;justify-content:center;">' +
                    '<svg width="22" height="22" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg></div></div>' +
                    (v.titulo ? '<div style="position:absolute;bottom:0;left:0;right:0;background:linear-gradient(transparent,rgba(0,0,0,0.7));color:white;font-size:0.7rem;padding:14px 8px 6px;font-weight:600;">' + v.titulo + '</div>' : '') +
                    '</div>';
            }
        });
    }
}

function _resetBotonesRed() {
    ['btnRedYT','btnRedFB','btnRedIG','btnRedTT'].forEach(function(id){
        var b = document.getElementById(id);
        if (b) b.style.boxShadow = 'none';
    });
}



// ══════════════════════════════════════════════════════════════════════════════
// CATÁLOGO DESDE GOOGLE SHEETS
// ──────────────────────────────────────────────────────────────────────────────
// Los productos se cargan automáticamente desde tu hoja de cálculo pública.
// Para editar productos: abre el link de Google Sheets y modifica las filas.
//
// 🔧 CONFIGURACIÓN — cambia solo esta línea si mueves la hoja:
var SHEET_ID = CONFIG.SHEET_ID;

// 🔧 URL del Cloudflare Worker para compartir en redes sociales (WhatsApp, Facebook, etc.)
// El worker sirve la imagen y datos del producto en la vista previa del link.
// Se configura en config.js (CONFIG.OG_WORKER_URL). Vacío = desactivado (los links compartidos mostrarán el logo del sitio).
var OG_WORKER_URL = CONFIG.OG_WORKER_URL;
// ──────────────────────────────────────────────────────────────────────────────
// COLUMNAS ESPERADAS EN LA HOJA (fila 1 = encabezados, datos desde fila 2):
//   A(0):  Nombre
//   B(1):  precio
//   C(2):  precio mayoreo
//   D(3):  Descripcion
//   E(4):  video youtube
//   F(5):  Imagen
//   G(6):  EtiquetaPrincipal
//   H(7):  EtiquetaEvento
//   I(8):  en oferta          (escribe "si" para activar)
//   J(9):  mas vendido        (escribe "si" para activar)
//   K(10): Alto
//   L(11): Ancho
//   M(12): SubImagen          (URLs separadas por coma)
//   N(13): existencia         (número de piezas en stock)
// ══════════════════════════════════════════════════════════════════════════════

var listaProductos = [];

// ── Parser de CSV que maneja campos entre comillas con comas internas ──
function parsearCSV(texto) {
    var lineas = [];
    var filaActual = [];
    var campoActual = '';
    var dentroDeComillas = false;

    for (var i = 0; i < texto.length; i++) {
        var c = texto[i];
        if (c === '"') {
            if (dentroDeComillas && texto[i + 1] === '"') {
                campoActual += '"';
                i++;
            } else {
                dentroDeComillas = !dentroDeComillas;
            }
        } else if (c === ',' && !dentroDeComillas) {
            filaActual.push(campoActual.trim());
            campoActual = '';
        } else if ((c === '\n' || c === '\r') && !dentroDeComillas) {
            if (c === '\r' && texto[i + 1] === '\n') i++;
            filaActual.push(campoActual.trim());
            if (filaActual.some(function(f) { return f !== ''; })) {
                lineas.push(filaActual);
            }
            filaActual = [];
            campoActual = '';
        } else {
            campoActual += c;
        }
    }
    // Última celda
    filaActual.push(campoActual.trim());
    if (filaActual.some(function(f) { return f !== ''; })) lineas.push(filaActual);
    return lineas;
}

// ── Convierte filas CSV en objetos de producto ──
// ── Lista de precios de un producto («Revisar precios») ──
// Se guarda en la hoja como "Nombre::precio::urlImagen;;Nombre::precio::urlImagen".
// La imagen de cada artículo es opcional (las listas antiguas "Nombre::precio" siguen funcionando).
function _parseListaPrecios(texto) {
    return String(texto || '').split(';;').map(function (t) {
        var p = t.split('::');
        if (p.length < 2) return null;
        var nombre = p[0].trim();
        var sinPrecio = String(p[1]).trim().toLowerCase() === 'sinprecio';   // artículo al que aún no se le pone precio
        var precio = sinPrecio ? 0 : parseFloat(p[1]);
        if (!nombre || isNaN(precio)) return null;
        var img = (p[2] || '').trim();
        if (!/^https:\/\//i.test(img)) img = '';
        return sinPrecio ? { nombre: nombre, precio: 0, img: img, sinPrecio: true } : { nombre: nombre, precio: precio, img: img };
    }).filter(Boolean);
}
function _serializarListaPrecios(lista) {
    return (lista || []).map(function (x) {
        var img = /^https:\/\//i.test(x.img || '') ? String(x.img).replace(/(::|;;|\s)/g, '') : '';
        return String(x.nombre).replace(/(::|;;)/g, ' ').trim() + '::' + (x.sinPrecio ? 'sinprecio' : x.precio) + (img ? '::' + img : '');
    }).join(';;');
}
function _listaPreciosCard(card) {
    try { return JSON.parse(card.getAttribute('data-lista-precios') || '[]'); } catch (e) { return []; }
}
function _esRevisarPrecios(card) {
    return !!card && card.getAttribute('data-modo-precio') === 'revisar' && _listaPreciosCard(card).length > 0;
}
// ── «Sin precio»: producto al que aún no se le pone precio (columna T = "sinprecio") ──
function _esSinPrecio(card) {
    return !!card && card.getAttribute('data-modo-precio') === 'sinprecio';
}
function _consultarPrecioWA(nombre) {
    var texto = 'Hola, me interesa el producto: ' + nombre + '. Vi que su precio aún no está asignado en la página, ¿me puedes informar el precio real?';
    window.open('https://wa.me/' + CONFIG.WHATSAPP + '?text=' + encodeURIComponent(texto), '_blank');
}
// Administradores → abre la ventanita para fijar el precio (sin-precio.js); cualquier otra persona → consulta por WhatsApp
function _accionSinPrecio(card) {
    if (!card) return;
    var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
    if (typeof _esAdminUI === 'function' && _esAdminUI(user) && typeof window.abrirFijarPrecio === 'function') {
        window.abrirFijarPrecio(card);
        return;
    }
    _consultarPrecioWA((card.getAttribute('data-nombre') || 'Producto').trim());
}
function _formatoPrecio(n) {
    n = parseFloat(n) || 0;
    return '$' + (Math.round(n) === n ? String(n) : n.toFixed(2)) + ' MXN';
}

// ── Miniaturas para el catálogo ──
// Las fotos se guardan en tamaño grande (hasta 1200 px) pero cada tarjeta las muestra en ~160–340 px. En el celular
// el navegador descarta de memoria las fotos grandes que salen de pantalla y las vuelve a decodificar al hacer scroll
// (se ven huecos o «invisibles» un instante). Aquí cada tarjeta pide una versión reducida (WebP, 360 o 640 px de ancho)
// mediante srcset: el atributo src y la propiedad img.src siguen siendo la imagen original, así que el modal, el
// carrito, las mesas y los enlaces para compartir no cambian. Si la miniatura falla, la tarjeta vuelve sola a la original.
// Para desactivarlo: poner USAR_MINIATURAS_CATALOGO en false.
// (Para probar sin miniaturas sin editar nada: abrir la página con ?miniaturas=0 al final de la dirección.)
var USAR_MINIATURAS_CATALOGO = !/[?&]miniaturas=0(&|$)/.test(location.search);
function _miniaturaCatalogo(url, ancho) {
    if (!USAR_MINIATURAS_CATALOGO || !url || !/^https:\/\/i\.ibb\.co\//i.test(url)) return '';
    return 'https://wsrv.nl/?url=' + encodeURIComponent(url) + '&w=' + ancho + '&output=webp&q=80&we';
}
function _aplicarMiniaturaCatalogo(img, url) {
    var chica = _miniaturaCatalogo(url, 360), grande = _miniaturaCatalogo(url, 640);
    if (!chica) return;
    img.srcset = chica + ' 360w, ' + grande + ' 640w';
    img.sizes = '(max-width: 768px) 50vw, 340px';
    // Si la miniatura se queda tardando demasiado (no falla, pero no llega), se usa la imagen original
    if (img.loading !== 'lazy') {
        var t = setTimeout(function() { if (img.hasAttribute('srcset') && !img.complete) _alFallarImagenCatalogo(img); }, 8000);
        img.addEventListener('load', function() { clearTimeout(t); }, { once: true });
    }
}
// Si la miniatura no carga, se quita el srcset y se usa la imagen original; solo si ésta también falla sale el marcador
function _alFallarImagenCatalogo(img) {
    if (img.hasAttribute('srcset')) {
        img.removeAttribute('srcset'); img.removeAttribute('sizes');
        img.src = img.getAttribute('src');
        return true;
    }
    return false;
}

function csvAProductos(filas) {
    if (filas.length < 2) return [];
    // Omitir la fila de encabezados (fila 0)
    var productos = [];
    for (var i = 1; i < filas.length; i++) {
        var f = filas[i];
        var get = function(idx) { return (f[idx] || '').trim(); };

        // Saltar filas sin nombre
        if (!get(0)) continue;

        // Nuevo orden de columnas (Google Sheets):
        // A=0  nombre
        // B=1  precio
        // C=2  precioMayoreo (antes precioBazar)
        // D=3  descripcion
        // E=4  video youtube
        // F=5  Imagen (URL principal + extras separadas por coma)
        // G=6  EtiquetaPrincipal
        // H=7  EtiquetaEvento
        // I=8  en oferta  (si / vacío)
        // J=9  mas vendido (si / vacío)
        // K=10 Alto
        // L=11 Ancho
        // M=12 SubImagen (URLs o nombres separados por coma)
        // N=13 existencia (número de piezas en stock)
        // O=14 Configuración del bazar (fecha/hora) — NO tocar aquí, se lee aparte en aplicarConfigBazar()
        // P=15 Enfoque de CADA imagen ("X,Y" en % por imagen, separados por "|"), alineado con la columna F
        // Q=16 Precio de Oferta (opcional; solo se muestra si "en oferta" = si)
        // R=17 Texto sobre la imagen (opcional; se dibuja arriba al centro de la tarjeta, NO es el nombre)
        // S=18 Mostrar ese texto ("no" = oculto; vacío o "si" = visible)
        // T=19 Modo de precio ("revisar" = botón «Revisar precios» con lista; vacío = precio normal)
        // U=20 Lista de precios: "Nombre::precio;;Nombre::precio" (solo si T = revisar). La columna B guarda el precio más bajo.

        // Video principal (E=4)
        var videoPrincipal = get(4).replace(/^"+|"+$/g, '').trim();

        // Imágenes: columna F=5
        var _rawImg = get(5).replace(/^"+|"+$/g, '').trim();
        var imagenesExtra = _rawImg
            ? _rawImg.split(',').map(function(s) { return s.trim().replace(/^"+|"+$/g, ''); }).filter(Boolean)
            : [];

        // EtiquetaPrincipal G=6
        var _rawTipos = get(6).replace(/^"+|"+$/g, '').trim();
        var tiposArray = _rawTipos
            ? _rawTipos.split(/[|,]/).map(function(s) { return s.trim().replace(/^"+|"+$/g, '').toLowerCase(); }).filter(Boolean)
            : ['arreglo'];
        var tipoPrincipal = tiposArray[0] || 'arreglo';

        // Oferta y Más Vendido (I=8, J=9)
        var enOferta   = get(8).toLowerCase()  === 'si' ? 1 : 0;
        var masVendido = get(9).toLowerCase() === 'si' ? 1 : 0;

        // Existencia (N=13)
        var existencia = parseInt(get(13).replace(/[^0-9]/g, '')) || 0;

        // Precio de Oferta (Q=16)
        var precioOferta = parseFloat(get(16).replace(/[^0-9.]/g, '')) || 0;

        productos.push({
            id:           i,
            nombre:       get(0),
            precioNormal: parseFloat(get(1).replace(/[^0-9.]/g, '')) || 0,
            precioBazar:  parseFloat(get(2).replace(/[^0-9.]/g, '')) || 0,
            descripcion:  get(3),
            video:        videoPrincipal,
            imagen:       imagenesExtra[0] || '',
            imagenes:     imagenesExtra,
            forma:        '',
            tipo:         tipoPrincipal,
            tipos:        tiposArray,
            eventos:      get(7)
                            ? get(7).split(/[,|]/).map(function(s){
                                return s.trim().toLowerCase()
                                    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // quitar acentos
                                    .replace(/\s+/g, '-'); // espacios → guiones (ej: "baby shower" → "baby-shower")
                              }).filter(Boolean).join('|')
                            : '',
            etiquetas:    tiposArray,
            aditivos:     [],
            oferta:       enOferta,
            precioOferta: precioOferta,
            textoImagen:  get(17).replace(/^"+|"+$/g, '').trim(),
            mostrarTextoImagen: get(18).trim().toLowerCase() !== 'no',
            listaPrecios: _parseListaPrecios(get(20)),
            modoPrecio:   (get(19).toLowerCase() === 'revisar' && _parseListaPrecios(get(20)).length) ? 'revisar' : (get(19).trim().toLowerCase() === 'sinprecio' ? 'sinprecio' : 'precio'),
            masVendido:   masVendido,
            alto:         get(10),
            ancho:        get(11),
            existencia:   existencia,
            enfoqueImagen: get(15),
            // Enfoques por imagen, en el mismo orden que "imagenes" ("X,Y" o '' cada uno).
            // Compatible con datos viejos: si solo hay un valor guardado (sin "|"),
            // se toma como el enfoque de la 1a imagen nada más.
            enfoquesImagenes: get(15) ? get(15).split('|') : [],
            redYoutube:   [],
            redFacebook:  [],
            redInstagram: [],
            redTiktok:    [],
            subImagenes:  (function() {
                // Columna M (índice 12): SubImagen — valores separados por coma
                var rawSub = (f[12] || '').trim().replace(/^"+|"+$/g, '').trim();
                return rawSub
                    ? rawSub.split(',').map(function(s){ return s.trim().replace(/^"+|"+$/g, ''); }).filter(Boolean)
                    : [];
            })()
        });
    }
    return productos;
}

// Convierte el valor guardado de enfoqueImagen ("X,Y" en %, ej. "50,20") en
// un valor de CSS object-position listo para usar. Devuelve '' si no hay
// nada guardado (en ese caso cada zona conserva su comportamiento de
// siempre — no se toca nada por compatibilidad con productos existentes).
function _objectPositionDesdeEnfoque(valor) {
    if (!valor) return '';
    var partes = String(valor).split(',');
    var x = parseFloat(partes[0]);
    var y = parseFloat(partes[1]);
    if (isNaN(x) || isNaN(y)) return '';
    x = Math.max(0, Math.min(100, x));
    y = Math.max(0, Math.min(100, y));
    return x + '% ' + y + '%';
}

// ── Mostrar estado de carga en el grid ──
function mostrarEstadoCarga(mensaje, esError) {
    var grid = document.getElementById('gridProductos');
    if (!grid) return;
    grid.innerHTML =
        '<div style="grid-column:1/-1; text-align:center; padding:60px 20px; color:' +
        (esError ? '#c0392b' : '#8c7565') + ';">' +
        '<div style="font-size:2rem; margin-bottom:12px;">' + (esError ? '⚠️' : '⏳') + '</div>' +
        '<p style="font-size:1rem; font-weight:600;">' + mensaje + '</p>' +
        (esError ? '<p style="font-size:0.85rem; color:#999; margin-top:8px;">Revisa que la hoja esté publicada como CSV en Google Sheets.</p>' : '') +
        '</div>';
}

// ══════════════════════════════════════════════════════════════════════════════
// renderizarCatalogoCompleto()
// Lee listaProductos y genera dinámicamente cada tarjeta .card-dinamica
// ══════════════════════════════════════════════════════════════════════════════
// Construye UNA tarjeta de producto del catálogo (.card-dinamica).
function _crearCardProducto(p) {
        var card = document.createElement('div');
        card.className = 'card-dinamica';
        var _cardOriginal = function() { return card; };
        card._cardOriginal = _cardOriginal;

        // ── Data-attributes necesarios para filtros y modal ──
        card.setAttribute('data-num',             String(p.id));
        card.setAttribute('data-idx',             String(p.id));
        card.setAttribute('data-sheet-row',       String(p.id + 1));
        card.setAttribute('data-forma',           p.forma || '');
        card.setAttribute('data-evento',          p.eventos || '');
        card.setAttribute('data-precio',          String(parseInt(p.precioNormal, 10) || 0));
        card.setAttribute('data-precio-bazar',    String(parseInt(p.precioBazar,  10) || ''));
        card.setAttribute('data-precio-oferta',   String(parseFloat(p.precioOferta) || ''));
        card.setAttribute('data-texto-imagen',    p.textoImagen || '');
        card.setAttribute('data-modo-precio',     p.modoPrecio === 'revisar' ? 'revisar' : (p.modoPrecio === 'sinprecio' ? 'sinprecio' : ''));
        card.setAttribute('data-lista-precios',   JSON.stringify(p.listaPrecios || []));
        card.setAttribute('data-mostrar-texto-imagen', p.mostrarTextoImagen === false ? '0' : '1');
        card.setAttribute('data-tipo',            p.tipo  || 'arreglo');
        card.setAttribute('data-tipos',           (p.tipos || [p.tipo || 'arreglo']).join('|'));
        card.setAttribute('data-nombre',          p.nombre);
        card.setAttribute('data-imagenes',        JSON.stringify(p.imagenes || []));
        card.setAttribute('data-enfoques-imagenes', JSON.stringify(p.enfoquesImagenes || []));
        card.setAttribute('data-descripcion',     p.descripcion || '');
        card.setAttribute('data-alto',             p.alto || '');
        card.setAttribute('data-ancho',            p.ancho || '');
        card.setAttribute('data-video',           p.video || '');
        card.setAttribute('data-oferta',          String(p.oferta || 0));
        card.setAttribute('data-oferta-desc',     p.ofertaDesc || '');
        card.setAttribute('data-oferta-duracion', p.ofertaDuracion || '');
        card.setAttribute('data-mas-vendido',     String(p.masVendido || 0));
        card.setAttribute('data-mas-vendido-imagenes', JSON.stringify(p.masVendidoImagenes || []));
        card.setAttribute('data-sub-imagenes', JSON.stringify(p.subImagenes || []));
        card.setAttribute('data-existencia',   String(p.existencia || 0));
        card.setAttribute('data-enfoque-imagen', p.enfoqueImagen || '');
        card.setAttribute('data-red-youtube',     JSON.stringify(p.redYoutube   || []));
        card.setAttribute('data-red-facebook',    JSON.stringify(p.redFacebook  || []));
        card.setAttribute('data-red-instagram',   JSON.stringify(p.redInstagram || []));
        card.setAttribute('data-red-tiktok',      JSON.stringify(p.redTiktok    || []));
        card.style.cursor = 'pointer';

        // ── Imagen principal ──
        var imgContenedor = document.createElement('div');
        imgContenedor.className = 'img-contenedor-dinamico';
        var img = document.createElement('img');
        img.src = p.imagen;
        _aplicarMiniaturaCatalogo(img, p.imagen);
        img.alt = p.nombre;
        var _enfoqueCard = _objectPositionDesdeEnfoque(p.enfoqueImagen);
        img.style.cssText = 'width:100%; height:100%; object-fit:cover; object-position:' + (_enfoqueCard || 'center') + ';';
        img.onerror = function() {
            if (_alFallarImagenCatalogo(this)) return;
            if (typeof mostrarPlaceholder === 'function') mostrarPlaceholder(this);
        };
        imgContenedor.appendChild(img);

        // ── Texto sobre la imagen (arriba al centro; aparte del nombre) ──
        // Si el administrador lo ocultó, el elemento existe pero no se ve (solo el administrador lo ve atenuado, para poder reactivarlo).
        if (p.textoImagen) {
            var txtImg = document.createElement('div');
            txtImg.className = 'texto-sobre-imagen' + (p.mostrarTextoImagen === false ? ' texto-sobre-imagen-oculto' : '');
            txtImg.textContent = p.textoImagen;
            imgContenedor.appendChild(txtImg);
            if (_roTextoCard) _roTextoCard.observe(imgContenedor);

            // Botón del administrador (👁️ / 🚫) para ocultar o volver a mostrar ese texto sin entrar a «Editar producto»
            var btnTxt = document.createElement('button');
            btnTxt.type = 'button';
            btnTxt.className = 'btn-texto-card';
            btnTxt.textContent = (p.mostrarTextoImagen === false) ? '🚫' : '👁️';
            btnTxt.title = (p.mostrarTextoImagen === false) ? 'Mostrar el texto sobre la imagen' : 'Ocultar el texto sobre la imagen';
            btnTxt.setAttribute('aria-label', btnTxt.title);
            btnTxt.addEventListener('click', function (e) {
                e.stopPropagation();
                e.preventDefault();
                _alternarTextoImagenCard(card);
            });
            imgContenedor.appendChild(btnTxt);
        }

        // ── Botón "hay más fotos" (solo si el producto tiene 2 o más imágenes) ──
        // Al tocarlo, cambia el <img> principal a la SIGUIENTE imagen del producto.
        // No se precarga nada: cada imagen se pide al servidor justo cuando el
        // usuario la pide, tocando este botón (ver _cambiarImagenCard()).
        if (p.imagenes && p.imagenes.length > 1) {
            var masImagenesIndicador = document.createElement('button');
            masImagenesIndicador.type = 'button';
            masImagenesIndicador.className = 'card-mas-imagenes';
            masImagenesIndicador.setAttribute('aria-label', 'Ver otra foto de ' + p.nombre);
            masImagenesIndicador.innerHTML = '<span class="card-mas-imagenes-flecha">›</span>';
            masImagenesIndicador.addEventListener('click', function(e) {
                e.stopPropagation();
                e.preventDefault();
                _cambiarImagenCard(card, img);
            });
            imgContenedor.appendChild(masImagenesIndicador);
        }

        card.appendChild(imgContenedor);

        // ── Botón favorito (corazón) ──
        var btnLike = document.createElement('button');
        btnLike.className = 'btn-like';
        btnLike.setAttribute('aria-label', 'Me gusta ' + p.nombre);
        btnLike.innerHTML = '🤍';
        btnLike.addEventListener('click', function(e) {
            e.stopPropagation();
            var idx = parseInt(card.getAttribute('data-idx'));
            if (!isNaN(idx)) toggleLike(idx, btnLike);
        });
        imgContenedor.appendChild(btnLike);

        // ── Botón carrito rápido ──
        var btnCartCard = document.createElement('button');
        btnCartCard.className = 'btn-carrito-card';
        btnCartCard.setAttribute('aria-label', 'Agregar al carrito ' + p.nombre);
        btnCartCard.innerHTML = '🛒';
        btnCartCard.addEventListener('click', function(e) {
            e.stopPropagation();
            if (p.modoPrecio === 'revisar') { abrirListaPrecios(_cardOriginal()); return; }
            if (p.modoPrecio === 'sinprecio') { _consultarPrecioWA(p.nombre); return; }
            if (typeof abrirModalCantidad === 'function') abrirModalCantidad(_cardOriginal());
        });
        imgContenedor.appendChild(btnCartCard);

        // ── Título ──
        var infoDiv = document.createElement('div');
        infoDiv.style.cssText = 'margin-top:10px; flex-grow:1;';
        var h3 = document.createElement('h3');
        h3.style.cssText = 'font-size:18px; margin:5px 0;';
        h3.textContent = p.nombre;
        infoDiv.appendChild(h3);
        card.appendChild(infoDiv);

        // ── Aditivos ──
        if (p.aditivos && p.aditivos.length > 0) {
            var aditivosWrap = document.createElement('div');
            aditivosWrap.style.cssText = 'font-size:11px; border-top:1px solid #eee; padding-top:6px;';
            var aditivosFlex = document.createElement('div');
            aditivosFlex.style.cssText = 'display:flex; gap:5px; margin-top:3px; justify-content:center;';

            p.aditivos.forEach(function(ad) {
                var rec = document.createElement('div');
                rec.className = 'recuadro-item';
                rec.title = ad.titulo;
                rec.style.cssText = 'width:32px; height:32px; border:1px solid #ccc; border-radius:4px; overflow:hidden;';
                if (ad.link) {
                    rec.style.cursor = 'pointer';
                    rec.addEventListener('click', function(e) {
                        e.stopPropagation();
                        window.location.href = ad.link;
                    });
                }
                var adImg = document.createElement('img');
                adImg.src = ad.imagen;
                adImg.style.cssText = 'width:100%; height:100%; object-fit:cover;';
                rec.appendChild(adImg);
                aditivosFlex.appendChild(rec);
            });

            aditivosWrap.appendChild(aditivosFlex);
            card.appendChild(aditivosWrap);
        }

        // ── Precios ──
        var preciosBloque = document.createElement('div');
        preciosBloque.className = 'card-precios-bloque';

        if (p.modoPrecio === 'sinprecio') {
            // Sin precio: franja roja. Administradores → «Falta fijar precio» (abre el editor de precio); público → consulta por WhatsApp
            var franjaSP = document.createElement('div');
            franjaSP.className = 'card-sin-precio';
            franjaSP.setAttribute('role', 'button');
            franjaSP.tabIndex = 0;
            franjaSP.innerHTML = '<span class="csp-publico">💬 Precio aún no asignado · pregúntalo por WhatsApp</span>' +
                                 '<span class="csp-admin">⚠️ Falta fijar precio · toca para ponerlo</span>';
            var _accionFranja = function(e) {
                e.stopPropagation();
                e.preventDefault();
                _accionSinPrecio(_cardOriginal());
            };
            franjaSP.addEventListener('click', _accionFranja);
            franjaSP.addEventListener('keydown', function(e) { if (e.key === 'Enter' || e.key === ' ') _accionFranja(e); });
            preciosBloque.appendChild(franjaSP);
        } else if (p.modoPrecio === 'revisar') {
            // Producto con varios artículos y precios: en lugar del precio se muestra el botón «Revisar precios»
            var btnRevisar = document.createElement('button');
            btnRevisar.type = 'button';
            btnRevisar.className = 'card-btn-revisar-precios';
            btnRevisar.textContent = '🔎 Revisar precios';
            btnRevisar.addEventListener('click', function(e) {
                e.stopPropagation();
                e.preventDefault();
                abrirListaPrecios(_cardOriginal());
            });
            preciosBloque.appendChild(btnRevisar);
        } else {
        var precioNormalDiv = document.createElement('div');
        precioNormalDiv.className = 'card-precio-normal';
        precioNormalDiv.innerHTML =
            '<span class="card-precio-etiqueta">Precio</span>' +
            '<span class="card-precio-valor">$' + (p.precioNormal || '') + ' MXN</span>';
        preciosBloque.appendChild(precioNormalDiv);
        }

        if (p.modoPrecio !== 'revisar' && p.modoPrecio !== 'sinprecio' && p.precioBazar) {
            var precioBazarDiv = document.createElement('div');
            precioBazarDiv.className = 'card-precio-mayoreo-bloque visible';
            precioBazarDiv.innerHTML =
                '<span class="card-precio-mayoreo-etiqueta">Precio Mayoreo</span>' +
                '<span class="card-precio-mayoreo-badge">$' + p.precioBazar + ' MXN</span>';
            preciosBloque.appendChild(precioBazarDiv);
        }
        card.appendChild(preciosBloque);

        // ── Abrir modal al hacer clic en la card ──
        card.addEventListener('click', function(e) {
            if (e.target.closest('.btn-like')) return;
            if (e.target.closest('.btn-carrito-card')) return;
            if (e.target.closest('.card-btn-revisar-precios')) return;
            if (e.target.closest('.card-sin-precio')) return;
            if (typeof abrirModalProducto === 'function') {
                abrirModalProducto(_cardOriginal());
            }
        });

        return card;
}
window._crearCardProducto = _crearCardProducto;

function renderizarCatalogoCompleto() {
    var grid = document.getElementById('gridProductos');
    if (!grid) { console.warn('renderizarCatalogoCompleto: #gridProductos no encontrado'); return; }
    grid.innerHTML = '';

    // ORDEN INVERSO: el producto de la fila MÁS ALTA de la hoja se pinta primero (el más nuevo es el #1 de la página).
    // Solo cambia el orden de las tarjetas en pantalla; listaProductos, los id y las filas de la hoja no se tocan
    // (así «mover», «editar», las mesas y la cuadrícula siguen apuntando a la fila correcta).
    listaProductos.slice().reverse().forEach(function(p) {
        grid.appendChild(_crearCardProducto(p));
    });

    // Marco «recorte de tijeras» para agregar un producto: solo lo ven los administradores y solo en la
    // última página, después del último producto (lo muestra/oculta actualizarMarcoAgregar() de la paginación).
    var marcoAgregar = document.createElement('button');
    marcoAgregar.type = 'button';
    marcoAgregar.id = 'marcoAgregarProducto';
    marcoAgregar.className = 'marco-agregar-producto';
    marcoAgregar.setAttribute('aria-label', 'Agregar producto');
    marcoAgregar.innerHTML = '<span class="marco-agregar-tijeras" aria-hidden="true">✂</span>' +
        '<span class="marco-agregar-mas" aria-hidden="true">+</span>' +
        '<span class="marco-agregar-texto">Agregar producto</span>';
    marcoAgregar.addEventListener('click', function() {
        if (typeof abrirPantallaAdminProductos === 'function') abrirPantallaAdminProductos();
    });
    grid.appendChild(marcoAgregar);
    // Sincronizar corazones con favoritos guardados
    if (typeof syncBotonesLike === 'function') syncBotonesLike();
}

// ── Botón "hay más fotos" de las cards del catálogo (fuera del modal del
// producto): avanza a la SIGUIENTE imagen del producto, pidiéndola al vuelo.
// No se precargan las demás fotos de ningún producto: cada <img> de card
// solo tiene un src (el de la imagen principal) hasta que el usuario toca
// este botón, momento en el que recién se cambia el src y el navegador pide
// esa imagen puntual — así el catálogo sigue siendo liviano aunque cada
// producto tenga varias fotos.
function _cambiarImagenCard(card, imgEl) {
    var imagenes;
    try { imagenes = JSON.parse(card.getAttribute('data-imagenes') || '[]'); } catch (e) { imagenes = []; }
    if (!imagenes.length) return;

    var enfoques;
    try { enfoques = JSON.parse(card.getAttribute('data-enfoques-imagenes') || '[]'); } catch (e) { enfoques = []; }

    var idxActual = parseInt(card.getAttribute('data-img-actual'), 10);
    if (isNaN(idxActual)) idxActual = 0;
    var idxSiguiente = (idxActual + 1) % imagenes.length;

    card.setAttribute('data-img-actual', String(idxSiguiente));
    imgEl.src = imagenes[idxSiguiente];
    imgEl.style.objectPosition = _objectPositionDesdeEnfoque(enfoques[idxSiguiente]) || 'center';
}

// ══════════════════════════════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════════════════════════════
// OPEN GRAPH DINÁMICO — actualiza meta tags según el producto en la URL
// ══════════════════════════════════════════════════════════════════════════════

function _actualizarMetaOG(titulo, descripcion, imagen, url) {
    function setMeta(id, valor) {
        var el = document.getElementById(id);
        if (el && valor) el.setAttribute('content', valor);
    }
    var urlFinal = url || window.location.href;
    setMeta('og-url',         urlFinal);
    setMeta('og-title',       titulo + ' — Velas Kukumita');
    setMeta('og-description', descripcion || 'Descubre este producto en Velas Kukumita.');
    setMeta('og-image',       imagen);
    setMeta('tw-title',       titulo + ' — Velas Kukumita');
    setMeta('tw-description', descripcion || 'Descubre este producto en Velas Kukumita.');
    setMeta('tw-image',       imagen);
    // Actualizar también el <title> de la página
    document.title = titulo + ' — Velas Kukumita';
}

function _abrirProductoDesdeURL() {
    var params = new URLSearchParams(window.location.search);
    var nombreParam = params.get('producto');
    if (!nombreParam) return;

    var nombreBuscado = decodeURIComponent(nombreParam).trim().toLowerCase();

    // Buscar la card que coincida con el nombre
    var cardEncontrada = null;
    document.querySelectorAll('.card-dinamica').forEach(function(card) {
        var nombreCard = (card.getAttribute('data-nombre') || '').trim().toLowerCase();
        if (nombreCard === nombreBuscado) cardEncontrada = card;
    });

    if (!cardEncontrada) return;

    // Actualizar meta OG con los datos del producto
    var nombre    = cardEncontrada.getAttribute('data-nombre') || '';
    var desc      = cardEncontrada.getAttribute('data-descripcion') || '';
    var imagenes  = [];
    try { imagenes = JSON.parse(cardEncontrada.getAttribute('data-imagenes') || '[]'); } catch(e) {}
    var imagen    = imagenes[0] || '';
    var urlProd   = window.location.href.split('?')[0] + '?producto=' + encodeURIComponent(nombre);

    _actualizarMetaOG(nombre, desc, imagen, urlProd);

    // Abrir el modal del producto con un pequeño retraso para que la UI esté lista
    setTimeout(function() {
        if (typeof abrirModalProducto === 'function') abrirModalProducto(cardEncontrada);
    }, 300);
}

// Restaurar meta OG genéricos al cerrar el modal
(function() {
    var _tituloOriginal    = document.title;
    var _ogTitleOriginal   = 'Velas Kukumita — Arreglos y Productos Artesanales';
    var _ogDescOriginal    = 'Descubre nuestros hermosos arreglos y productos artesanales de Velas Kukumita.';

    document.addEventListener('modalProductoCerrado', function() {
        document.title = _tituloOriginal;
        function setMeta(id, val) { var el=document.getElementById(id); if(el) el.setAttribute('content',val); }
        setMeta('og-title',       _ogTitleOriginal);
        setMeta('og-description', _ogDescOriginal);
        setMeta('og-image',       'https://velaskukumita.com/imagenes/logo-velas-kukumita.jpg');
        setMeta('tw-title',       _ogTitleOriginal);
        setMeta('tw-description', _ogDescOriginal);
        setMeta('tw-image',       'https://velaskukumita.com/imagenes/logo-velas-kukumita.jpg');
    });
})();

// CARGA DESDE GOOGLE SHEETS (CSV público)
// ══════════════════════════════════════════════════════════════════════════════
function cargarDesdeGoogleSheets() {
    var csvUrl = 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/gviz/tq?tqx=out:csv';

    mostrarEstadoCarga('Cargando catálogo desde Google Sheets…', false);

    fetch(csvUrl)
        .then(function(res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.text();
        })
        .then(function(texto) {
          var filas = parsearCSV(texto);

          // ── DIAGNÓSTICO: imprime las primeras 3 filas del CSV en consola ──
          console.group('[Kukumita] RAW CSV — primeras 3 filas');
          for (var _di = 0; _di < Math.min(3, filas.length); _di++) {
              console.log('Fila ' + _di + ' (' + filas[_di].length + ' columnas):');
              filas[_di].forEach(function(val, idx) {
                  if (val) console.log('  [' + idx + '] = ' + val.substring(0, 80));
              });
          }
          console.groupEnd();

          var productos = csvAProductos(filas);

          // ── Columna O (índice 14), filas 2 a 9: configuración del bazar ──
          // Cada dato vive ahora en su propia fila (ver comentario completo
          // más abajo, junto a parsearConfigBazar). Se juntan todas las filas
          // no vacías de la columna O y se le pasan juntas al parser, que
          // busca cada etiqueta ("Día:", "Mes:", etc.) sin importar en cuál
          // fila esté.
          var _filasConfigBazar = [];
          for (var _fb = 1; _fb <= 9; _fb++) { // filas 2 a 10 de la hoja
              if (filas[_fb] && typeof filas[_fb][14] !== 'undefined' && filas[_fb][14]) {
                  _filasConfigBazar.push(filas[_fb][14]);
              }
          }
          if (_filasConfigBazar.length) {
              aplicarConfigBazar(_filasConfigBazar.join('\n'));
          }

          if (productos.length === 0) {
              mostrarEstadoCarga('La hoja está vacía o no tiene el formato correcto.', true);
              return;
          }

          listaProductos = productos;
          renderizarCatalogoCompleto();

          // Re-ejecutar los scripts que procesan las cards (subtags, aditivos, miniaturas, etc.)
          if (typeof syncBotonesLike === 'function') syncBotonesLike();

          // Disparar evento para que otros sistemas (paginación, filtros) se enteren
          document.dispatchEvent(new CustomEvent('catalogoCargado'));

          // Refrescar el aviso de "filas ocupadas" del panel Agregar producto,
          // por si estaba abierto o el admin lo abre después.
          if (typeof _actualizarInfoFilasOcupadas === 'function') _actualizarInfoFilasOcupadas();

          // Marcar que la carga inicial ya terminó (evita scroll automático al top)
          setTimeout(function() { window._cargaInicialCompletada = true; }, 500);

          // Refrescar carruseles de ofertas/más vendidos con las nuevas cards
          if (typeof window.refrescarCarruseles === 'function') {
              setTimeout(function() { window.refrescarCarruseles(); }, 50);
          }

          // ── Leer ?producto= de la URL y abrir ese modal automáticamente ──
          _abrirProductoDesdeURL();

          // Log de diagnostico: precios y tipos de cada producto (visible en DevTools > Consola)
          console.group('[Kukumita] Catalogo cargado — ' + listaProductos.length + ' productos');
          listaProductos.forEach(function(p) {
              console.log(
                  p.nombre +
                  ' | precio=$' + p.precioNormal +
                  ' | imagen=' + (p.imagen ? p.imagen.substring(0,40)+'…' : 'SIN IMAGEN') +
                  ' | oferta=' + p.oferta +
                  ' | masVendido=' + p.masVendido +
                  ' | tipos=[' + (p.tipos || [p.tipo]).join('|') + ']'
              );
          });
          console.groupEnd();
        })
        .catch(function(err) {
            console.error('Error cargando Google Sheets:', err);
            mostrarEstadoCarga(
                'No se pudo cargar el catálogo. ¿La hoja está publicada como CSV?',
                true
            );
        });
}

// Iniciar carga al cargar la página
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', cargarDesdeGoogleSheets);
} else {
    cargarDesdeGoogleSheets();
}

// ══════════════════════════════════════════════════════════════════════════════
// CONFIGURACIÓN DE BAZAR DESDE GOOGLE SHEETS (columna O, filas 2 a 10)
// ──────────────────────────────────────────────────────────────────────────────
// Columna O (índice 14). Cada dato va en su propia fila:
//   Fila 1  (encabezado, no se lee): Info Bazar
//   Fila 2:  Día: 25
//   Fila 3:  Mes: Septiembre
//   Fila 4:  Año: 2026
//   Fila 5:  Hora de Inicio: 8:00am
//   Fila 6:  Hora Final: 9:00pm
//   Fila 7:  Lugar: Poliforum                (opcional, puede quedar vacío)
//   Fila 8:  Imagen: https://i.ibb.co/99rDcJzS/poliforum.webp
//   Fila 9:  Descripcion del Aviso: En este momento no nos encontramos en
//            ningún bazar, pero estaremos vendiendo en bazar el día
//            (dia de la semana y numero del dia del mes) de (mes) de (Año)
//            en (Lugar), de (Hora inicial) a (Hora Final):
//   Fila 10: Descripcion baja: ¡Los esperamos allá!...
//
// La "Imagen" es la foto que se usa tanto de fondo del botón "Búscanos en
// Bazar" como dentro del submenu/modal del bazar. "Descripcion del Aviso" y
// "Descripcion baja" son los dos textos del submenu — ambos totalmente
// editables desde la hoja. Dentro de "Descripcion del Aviso" se pueden usar
// estos textos entre paréntesis y la página los reemplaza automáticamente
// por el dato real (ver _rellenarPlantillaAvisoBazar más abajo):
//   (dia de la semana y numero del dia del mes), (mes), (Año), (Lugar),
//   (Hora inicial), (Hora Final)
//
// El parser busca cada etiqueta ("Día:", "Mes:", etc.) sin importar en cuál
// de esas filas esté exactamente, así que el orden no es crítico — pero para
// mantenerlo simple, usa siempre una etiqueta por fila como en el ejemplo.
// Todo esto también se puede editar sin tocar la hoja directamente: dentro
// del submenu de "Búscanos en Bazar" hay un botón ⚙️ visible solo para los
// correos admin (ADMIN_EMAILS), que abre un formulario y guarda los cambios
// en estas mismas filas a través del Apps Script.
// ══════════════════════════════════════════════════════════════════════════════
var _MESES_BAZAR = {
    ene:{i:0,n:'enero'}, feb:{i:1,n:'febrero'}, mar:{i:2,n:'marzo'}, abr:{i:3,n:'abril'},
    may:{i:4,n:'mayo'}, jun:{i:5,n:'junio'}, jul:{i:6,n:'julio'}, ago:{i:7,n:'agosto'},
    sep:{i:8,n:'septiembre'}, set:{i:8,n:'septiembre'}, oct:{i:9,n:'octubre'},
    nov:{i:10,n:'noviembre'}, dic:{i:11,n:'diciembre'}
};
var _DIAS_SEMANA_BAZAR = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];

// Última configuración de bazar aplicada con éxito — se usa para pre-llenar
// el formulario de administración cuando el admin toca el engranaje ⚙️.
var _configBazarActual = null;

// Escapa HTML básico (se usa antes de insertar texto libre de la hoja con innerHTML)
function _escapeHtmlBazar(str) {
    return String(str || '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Convierte el texto combinado de las celdas O2..O10 en un objeto
// { dia, mesIndex, mesNombre, anio, horaInicio, horaFinal, lugar, imagen, avisoTexto, descripcionBaja }
function parsearConfigBazar(texto) {
    if (!texto) return null;
    texto = String(texto).replace(/["']/g, '');

    // Cada fila puede venir separada por salto de línea (varias celdas) o por
    // coma (formato viejo, todo en una sola celda) — el valor se corta en lo
    // que venga primero. Para los dos textos largos (aviso y descripción
    // baja) se corta solo en el salto de línea, para no partir el texto si
    // el admin usa comas dentro de su redacción.
    function extraer(clave) {
        var re = new RegExp(clave + '\\s*:\\s*([^,\\n]+)', 'i');
        var m = texto.match(re);
        return m ? m[1].trim() : '';
    }
    function extraerLinea(clave) {
        var re = new RegExp(clave + '\\s*:\\s*([^\\n]+)', 'i');
        var m = texto.match(re);
        return m ? m[1].trim() : '';
    }

    var diaTxt    = extraer('d[ií]as?');
    var mesTxt    = extraer('mes');
    var anioTxt   = extraer('a[ñn]o');
    var horaIni   = extraer('hora\\s*(?:de\\s*)?inicio');
    var horaFin   = extraer('hora\\s*final');
    var lugarTxt  = extraerLinea('lugar');
    var imagenTxt = extraerLinea('imagen');
    var avisoTxt      = extraerLinea('descripci[oó]n\\s*del\\s*aviso');
    var descBajaTxt   = extraerLinea('descripci[oó]n\\s*baja');

    var dia    = parseInt(diaTxt, 10);
    var anio   = parseInt(anioTxt, 10);
    var mesKey = (mesTxt || '').toLowerCase().substring(0, 3);
    var mesInfo = _MESES_BAZAR[mesKey];

    if (!dia || !anio || !mesInfo) return null; // celdas vacías o con formato inesperado

    return {
        dia: dia,
        mesIndex: mesInfo.i,
        mesNombre: mesInfo.n,
        anio: anio,
        horaInicio: horaIni || '',
        horaFinal: horaFin || '',
        lugar: (lugarTxt || '').trim(),
        imagen: (imagenTxt || '').trim(),
        avisoTexto: (avisoTxt || '').trim(),
        descripcionBaja: (descBajaTxt || '').trim()
    };
}

// Sustituye los textos entre paréntesis de la plantilla de "Descripcion del
// Aviso" por los datos reales, resaltando en <strong> cada dato sustituido
// (igual que se veía antes, cuando el texto estaba fijo en el código). Si
// falta "Lugar" o alguna hora, quita con cuidado ese pedacito de la frase
// para no dejar "en , de a" con huecos raros.
function _rellenarPlantillaAvisoBazar(cfg, diaSemana) {
    var plantilla = _escapeHtmlBazar(cfg.avisoTexto);

    var diaCompleto = diaSemana + ' ' + cfg.dia;
    plantilla = plantilla.replace(
        /\(\s*dia\s+de\s+la\s+semana\s+y\s+n[uú]mero\s+del\s+dia\s+del\s+mes\s*\)/i,
        '<strong style="color:#8c7565;">' + diaCompleto + '</strong>'
    );
    plantilla = plantilla.replace(/\(\s*mes\s*\)/i, '<strong>' + cfg.mesNombre + '</strong>');
    plantilla = plantilla.replace(/\(\s*a[ñn]o\s*\)/i, '<strong>' + cfg.anio + '</strong>');

    if (cfg.lugar) {
        plantilla = plantilla.replace(/\(\s*lugar\s*\)/i, '<strong>' + _escapeHtmlBazar(cfg.lugar) + '</strong>');
    } else {
        // Sin lugar definido: se quita "en (Lugar)" completo (con el espacio de antes)
        plantilla = plantilla.replace(/\s*en\s*\(\s*lugar\s*\)/i, '');
    }

    if (cfg.horaInicio && cfg.horaFinal) {
        plantilla = plantilla.replace(/\(\s*hora\s+inicial\s*\)/i, '<strong>' + cfg.horaInicio + '</strong>');
        plantilla = plantilla.replace(/\(\s*hora\s+final\s*\)/i, '<strong>' + cfg.horaFinal + '</strong>');
    } else {
        // Sin horas definidas: se quita ", de (Hora inicial) a (Hora Final)" completo
        plantilla = plantilla.replace(/,?\s*de\s*\(\s*hora\s+inicial\s*\)\s*a\s*\(\s*hora\s+final\s*\)/i, '');
    }

    return plantilla;
}

// Aplica la configuración de bazar (fecha/hora/textos/imagen) al modal, al
// botón "Búscanos en Bazar" y al contador regresivo
function aplicarConfigBazar(rawTexto) {
    var cfg = parsearConfigBazar(rawTexto);
    if (!cfg) return; // si las celdas están vacías o con formato inesperado, se deja el contenido tal cual esté
    _configBazarActual = cfg;

    var diaSemana = _DIAS_SEMANA_BAZAR[new Date(cfg.anio, cfg.mesIndex, cfg.dia).getDay()];
    var mesAbrev  = cfg.mesNombre.substring(0, 3);

    // Contador regresivo (definido en el <script> del modal de bazar)
    if (typeof window._configurarFechaBazar === 'function') {
        window._configurarFechaBazar(cfg.anio, cfg.mesIndex, cfg.dia);
    }

    // Recuadro del día dentro del modal
    var contenedor = document.getElementById('bazarDiasContenedor');
    if (contenedor) {
        contenedor.innerHTML =
            '<div style="flex:1; min-width:100px; display:flex; flex-direction:column; align-items:center; gap:4px; background:#fff; border-radius:10px; padding:10px 8px; border:1px solid #e8ddd5; text-align:center;">' +
                '<span style="font-size:1.5rem;">🗓️</span>' +
                '<p style="margin:0; font-size:0.82rem; font-weight:800; color:#362a22; line-height:1.3;">' + diaSemana + '<br>' + cfg.dia + ' ' + mesAbrev + '</p>' +
                (cfg.horaInicio || cfg.horaFinal
                    ? '<p style="margin:0; font-size:0.75rem; color:#8c7565; line-height:1.4;">' + cfg.horaInicio + '<br>— ' + cfg.horaFinal + '</p>'
                    : '') +
            '</div>';
    }

    // Texto del aviso — viene de la fila "Descripcion del Aviso:" de la
    // columna O; se le rellenan los datos reales en los textos entre
    // paréntesis. Si esa fila viene vacía, se deja un texto por defecto
    // razonable para que el submenu nunca se quede en blanco.
    var aviso = document.getElementById('bazarAvisoTexto');
    if (aviso) {
        if (cfg.avisoTexto) {
            aviso.innerHTML = _rellenarPlantillaAvisoBazar(cfg, diaSemana);
        } else {
            aviso.innerHTML = 'En este momento <strong>no nos encontramos en ningún bazar</strong>, pero estaremos vendiendo en bazar el día <strong style="color:#8c7565;">' +
                diaSemana + ' ' + cfg.dia + ' de ' + cfg.mesNombre + ' de ' + cfg.anio + '</strong>' +
                (cfg.lugar ? ' en <strong>' + _escapeHtmlBazar(cfg.lugar) + '</strong>' : '') +
                (cfg.horaInicio && cfg.horaFinal ? ', de <strong>' + cfg.horaInicio + '</strong> a <strong>' + cfg.horaFinal + '</strong>' : '') +
                ':';
        }
    }

    // Descripción baja — viene de la fila "Descripcion baja:" de la columna
    // O. Si viene vacía, se deja el texto por defecto que ya traía la página.
    var descBaja = document.getElementById('bazarDescBajaTexto');
    if (descBaja && cfg.descripcionBaja) {
        descBaja.textContent = cfg.descripcionBaja;
    }

    // ── Imagen del bazar (fila "Imagen:" de la columna O) ──
    // Se usa en dos lugares: la foto grande de arriba del submenu, y el
    // fondo del botón "Búscanos en Bazar" de la pantalla principal. Si la
    // celda está vacía se dejan las imágenes por defecto tal como estaban.
    if (cfg.imagen) {
        var imgSuperior = document.getElementById('bazarImgSuperior');
        if (imgSuperior) imgSuperior.src = cfg.imagen;

        var btnBazar = document.getElementById('btnBazarPrincipal');
        if (btnBazar) {
            btnBazar.style.backgroundImage = "url('" + cfg.imagen.replace(/'/g, "\\'") + "')";
        }
    }
}



// ===== PAGINACIÓN DE 30 PRODUCTOS POR PÁGINA =====
(function() {
    const POR_PAGINA = 30;
    let paginaActual = 1;
    let tarjetasVisibles = [];

    function obtenerTarjetasVisibles() {
        return Array.from(document.querySelectorAll('#gridProductos .card-dinamica'))
            .filter(function(c) { return !c.classList.contains('oculto'); });
    }

    function calcularTotalPaginas() {
        return Math.ceil(tarjetasVisibles.length / POR_PAGINA);
    }

    function mostrarPagina(num) {
        paginaActual = num;
        var inicio = (num - 1) * POR_PAGINA;
        var fin = inicio + POR_PAGINA;
        // Quita paginacion-oculto a todas las tarjetas normales
        document.querySelectorAll('#gridProductos .card-dinamica').forEach(function(c) {
            c.classList.remove('paginacion-oculto');
        });
        // Oculta las que no están en la página actual (sólo de las visibles)
        tarjetasVisibles.forEach(function(card, i) {
            if (i < inicio || i >= fin) {
                card.classList.add('paginacion-oculto');
            }
        });
        renderControles();
        actualizarMarcoAgregar();
        if (_scrollAlCambiarPagina) {
            var grid = document.getElementById('gridProductos');
            if (grid) {
                grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }
    }

    var _scrollAlCambiarPagina = false;

    // Marco «Agregar producto»: solo administradores, solo en la ÚLTIMA página de los productos
    // y solo si no hay filtro activo (si no, «después del último producto» no tendría sentido).
    // Con la BÚSQUEDA global activa también se muestra, al final de los resultados (aunque sea uno solo o ninguno).
    function actualizarMarcoAgregar() {
        var marco = document.getElementById('marcoAgregarProducto');
        if (!marco) return;
        var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
        var admin = (typeof _esAdminUI === 'function') && _esAdminUI(user);
        var total = document.querySelectorAll('#gridProductos .card-dinamica').length;
        var enUltima = total > 0 && tarjetasVisibles.length === total &&
            paginaActual === calcularTotalPaginas();
        var buscando = document.body.classList.contains('busqueda-global-activa');
        var enUltimaBusqueda = buscando && total > 0 &&
            paginaActual === Math.max(1, calcularTotalPaginas());
        marco.classList.toggle('visible', !!(admin && (enUltima || enUltimaBusqueda)));
    }
    window.actualizarMarcoAgregar = actualizarMarcoAgregar;

    function renderControles() {
        const total = calcularTotalPaginas();
        const inicio = (paginaActual - 1) * POR_PAGINA;
        const mostradas = tarjetasVisibles.slice(inicio, inicio + POR_PAGINA).length;
        const hayTarjetas = document.querySelectorAll('#gridProductos .card-dinamica').length > 0;
        const infoTexto = tarjetasVisibles.length > 0
            ? "Mostrando " + (inicio+1) + "\u2013" + (inicio+mostradas) + " de " + tarjetasVisibles.length + " productos"
            : (hayTarjetas ? 'Sin resultados para ese filtro' : '');

        ['pagInfoArriba', 'pagInfoAbajo'].forEach(function(id) {
            var el = document.getElementById(id);
            if (el) el.textContent = infoTexto;
        });

        ['pagControlesArriba', 'pagControlesAbajo'].forEach(function(id) {
            var cont = document.getElementById(id);
            if (!cont) return;
            cont.innerHTML = '';
            if (total <= 1) return;

            var btnPrev = document.createElement('button');
            btnPrev.className = 'btn-pag';
            btnPrev.textContent = '\u2190 Anterior';
            btnPrev.disabled = paginaActual === 1;
            btnPrev.onclick = function() { _scrollAlCambiarPagina = true; mostrarPagina(paginaActual - 1); _scrollAlCambiarPagina = false; };
            cont.appendChild(btnPrev);

            for (var i = 1; i <= total; i++) {
                (function(pg) {
                    var btn = document.createElement('button');
                    btn.className = 'btn-pag' + (pg === paginaActual ? ' activo' : '');
                    btn.textContent = pg;
                    btn.onclick = function() { _scrollAlCambiarPagina = true; mostrarPagina(pg); _scrollAlCambiarPagina = false; };
                    cont.appendChild(btn);
                })(i);
            }

            var btnNext = document.createElement('button');
            btnNext.className = 'btn-pag';
            btnNext.textContent = 'Siguiente \u2192';
            btnNext.disabled = paginaActual === total;
            btnNext.onclick = function() { _scrollAlCambiarPagina = true; mostrarPagina(paginaActual + 1); _scrollAlCambiarPagina = false; };
            cont.appendChild(btnNext);
        });
    }

    function actualizarPaginacion() {
        tarjetasVisibles = obtenerTarjetasVisibles();
        // Siempre arrancar en página 1 y en el top de la pantalla
        // (se eliminó la restauración desde hash para evitar scroll automático al recargar)
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        mostrarPagina(1);
    }

    // Escuchar el evento de catálogo cargado (Google Sheets) en lugar de usar un timeout fijo
    document.addEventListener('catalogoCargado', function() {
        // Detectar el modo activo antes de que el catálogo cargara
        var btnActivo = document.querySelector('.btn-modo-velas.activo');
        var mapaIDs = {
            'btnModoTodosProductos': 'mostrar_todo',
            'btnModoTodos':          'todos',
            'btnModoArreglos':       'arreglos',
            'btnModoDecoraciones':   'decoraciones',
            'btnModoCentrosMesa':    'centros_mesa',
            'btnModoEtiquetas':      'etiquetas'
        };
        var modoActual = btnActivo ? (mapaIDs[btnActivo.id] || 'mostrar_todo') : 'mostrar_todo';

        if (typeof window.cambiarModoVelas === 'function') {
            // Pasar por mostrar_todo para que la paginacion cuente todas las cards...
            window.cambiarModoVelas('mostrar_todo');
            // ...luego restaurar el modo activo de inmediato para mantener el layout correcto.
            window.cambiarModoVelas(modoActual);
        } else {
            actualizarPaginacion();
        }
        // Si hay palabras en alguna barra de búsqueda (por ejemplo, al volver de editar un producto, que recarga la hoja),
        // la búsqueda se vuelve a aplicar para que no se cancele ni regrese a los productos generales.
        _reaplicarBusquedaEscrita(modoActual);
    });

    function _reaplicarBusquedaEscrita(modo) {
        // 1) Barra de búsqueda global (busca en todo el catálogo)
        var global = document.getElementById('inputBusquedaGlobal');
        if (global && global.value.trim() && typeof window.busquedaGlobal === 'function') {
            window.busquedaGlobal(global.value);
            return;
        }
        // 2) Barra del panel activo (Todos / Arreglos / Etiquetas / Decoraciones / Centros de mesa)
        var panelDeModo = { mostrar_todo: 'todos', todos: 'todos', arreglos: 'arreglos', etiquetas: 'etiquetas', decoraciones: 'decoraciones', centros_mesa: 'centros_mesa' };
        var inputDePanel = { todos: 'inputBusquedaTodos', arreglos: 'inputBusquedaArreglos', etiquetas: 'inputBusquedaEtiquetas', decoraciones: 'inputBusquedaDecoraciones', centros_mesa: 'inputBusquedaCentrosMesa' };
        var panel = panelDeModo[modo] || 'todos';
        var inp = document.getElementById(inputDePanel[panel]);
        if (inp && inp.value.trim() && typeof window.filtrarPorNombreUnificadoInmediato === 'function') {
            window.filtrarPorNombreUnificadoInmediato(panel);
        }
    }

    // También respaldo con _ready por si el catálogo ya estaba listo al iniciar
    _ready(function() {
        // Solo dispara si ya hay tarjetas en el grid (catálogo estático o carga muy rápida)
        setTimeout(function() {
            if (document.querySelectorAll('#gridProductos .card-dinamica').length > 0) {
                actualizarPaginacion();
            }
        }, 300);
    });

    window.actualizarPaginacion = actualizarPaginacion;
})();



        // ===== BANNER: IMÁGENES ALEATORIAS DEL CATÁLOGO =====
        // Se ejecuta después de que el catálogo cargue para tener las cards disponibles
        function _llenarBannerAleatorio() {
            const tarjetasCatalogo = document.querySelectorAll('.card-dinamica');
            const imagenesCatalogo = [];

            tarjetasCatalogo.forEach(card => {
                const numProducto = card.getAttribute('data-num');
                const img = card.querySelector('.img-contenedor-dinamico img');
                if (img && img.src) {
                    imagenesCatalogo.push({ src: img.getAttribute('src'), num: numProducto });
                }
            });

            if (imagenesCatalogo.length === 0) return;

            // Mezcla aleatoria (Fisher-Yates)
            for (let i = imagenesCatalogo.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [imagenesCatalogo[i], imagenesCatalogo[j]] = [imagenesCatalogo[j], imagenesCatalogo[i]];
            }

            // Llena los slots del banner (limpiando primero)
            const slots = document.querySelectorAll('.banner-slot');
            slots.forEach((slot, index) => {
                slot.innerHTML = '';
                const item = imagenesCatalogo[index % imagenesCatalogo.length];
                const img = document.createElement('img');
                img.src = item.src;
                img.alt = 'Producto ' + item.num;

                const num = document.createElement('span');
                num.className = 'banner-num';
                num.textContent = '#' + item.num;

                slot.appendChild(img);
                slot.appendChild(num);
            });
        }
        document.addEventListener('catalogoCargado', _llenarBannerAleatorio);

        const sliderPrecio = document.getElementById('filtroPrecio');
        const txtPrecioMax = document.getElementById('txtPrecioMax');
        // tarjetas se obtiene dinámicamente para incluir las cargadas desde Google Sheets
        let formaActiva = 'todos';
        let eventoActivo = 'todos';
        let precioMaximoActivo = 500;

        function aplicarFiltros() {
            const tarjetas = document.querySelectorAll('.card-dinamica');
            tarjetas.forEach(tarjeta => {
                const fTarjeta = (tarjeta.getAttribute('data-forma') || '').trim().toLowerCase();
                const eTarjeta = (tarjeta.getAttribute('data-evento') || '').trim().toLowerCase();
                const pTarjeta = parseInt(tarjeta.getAttribute('data-precio')) || 0;

                const cumpleForma  = (formaActiva  === 'todos' || fTarjeta === formaActiva);
                const cumpleEvento = (eventoActivo === 'todos' || eTarjeta.split('|').map(function(e){ return e.trim(); }).includes(eventoActivo));
                const cumplePrecio = (pTarjeta <= precioMaximoActivo);

                tarjeta.classList.toggle('oculto', !(cumpleForma && cumpleEvento && cumplePrecio));
            });

            // Actualizar paginación tras filtrar
            if (typeof window.actualizarPaginacion === 'function') {
                window.actualizarPaginacion();
            }

            // Indicador visual: resaltar encabezados de filtros activos
            var _elFormas = document.querySelector('#filtro-formas');
            if (_elFormas && _elFormas.closest('.filtro-bloque')) {
                var _lbFormas = _elFormas.closest('.filtro-bloque').querySelector('label');
                if (_lbFormas) _lbFormas.style.color = formaActiva !== 'todos' ? '#8c7565' : '';
            }
            var _elEventos = document.querySelector('#filtro-eventos');
            if (_elEventos && _elEventos.closest('.filtro-bloque')) {
                var _lbEventos = _elEventos.closest('.filtro-bloque').querySelector('label');
                if (_lbEventos) _lbEventos.style.color = eventoActivo !== 'todos' ? '#4b6b94' : '';
            }
        }

        // Filtro de FORMA — selección exclusiva dentro del grupo
        document.querySelectorAll('#filtro-formas .btn-filtro').forEach(boton => {
            boton.addEventListener('click', () => {
                document.querySelectorAll('#filtro-formas .btn-filtro').forEach(b => b.classList.remove('activo'));
                boton.classList.add('activo');
                formaActiva = (boton.getAttribute('data-forma') || 'todos').trim().toLowerCase();
                aplicarFiltros();
            });
        });

        // Filtro de EVENTO — selección exclusiva dentro del grupo, independiente del de forma
        document.querySelectorAll('#filtro-eventos .btn-filtro').forEach(boton => {
            boton.addEventListener('click', () => {
                document.querySelectorAll('#filtro-eventos .btn-filtro').forEach(b => b.classList.remove('activo'));
                boton.classList.add('activo');
                eventoActivo = (boton.getAttribute('data-evento') || 'todos').trim().toLowerCase();
                aplicarFiltros();
            });
        });

        if (sliderPrecio) {
            sliderPrecio.addEventListener('input', (e) => {
                precioMaximoActivo = parseInt(e.target.value);
                if (txtPrecioMax) txtPrecioMax.textContent = `$${precioMaximoActivo} MXN`;
                aplicarFiltros();
            });
        }
    


    // ── Helper: convierte data-red-* (JSON array de URLs) a objetos para _videosRedes ──
    function _parsearRedsCard(card, attr, tipo) {
        var raw = card.getAttribute(attr) || '[]';
        var urls;
        try { urls = JSON.parse(raw); } catch(e) { urls = []; }
        return urls.map(function(url, i) {
            url = url.trim();
            if (!url) return null;
            if (tipo === 'youtube') {
                // Extraer ID de YouTube desde URL completa o ID directo
                var ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
                var ytId = ytMatch ? ytMatch[1] : url;
                return { tipo: 'youtube', id: ytId, titulo: 'Video ' + (i+1) };
            }
            return { tipo: tipo, url: url, titulo: tipo.charAt(0).toUpperCase()+tipo.slice(1)+' ' + (i+1) };
        }).filter(Boolean);
    }

    // ===== MODAL DE PRODUCTO (rediseñado) =====
    let galeriaImagenes = [];
    let galeriaVideoPrincipal = '';   // URL/embed del video principal del producto
    let galeriaIndice = 0;

    // ── Extrae el ID de video de un link de YouTube (embed, watch, youtu.be, shorts) ──
    function _extraerIdYoutube(url) {
        if (!url) return null;
        var m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
        return m ? m[1] : null;
    }

    // ── Pantalla: Ver Video del producto ──
    function abrirPantallaVideoProducto() {
        var id = _extraerIdYoutube(galeriaVideoPrincipal);
        if (!id) return;
        var contenedor = document.getElementById('videoProductoContenedor');
        if (contenedor) {
            contenedor.innerHTML = '<iframe src="https://www.youtube.com/embed/' + id + '?rel=0&autoplay=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
        }
        var p = document.getElementById('pantallaVideoProducto');
        if (!p) return;
        p.classList.add('activo');
        _bloquearScrollBody();
        history.pushState({ kukumitaModal: 'videoProducto' }, '');
    }

    function cerrarPantallaVideoProducto() {
        var p = document.getElementById('pantallaVideoProducto');
        if (p) p.classList.remove('activo');
        var contenedor = document.getElementById('videoProductoContenedor');
        if (contenedor) contenedor.innerHTML = ''; // detener reproducción
        _desbloquearScrollBody();
        if (history.state && history.state.kukumitaModal === 'videoProducto') {
            history.replaceState(null, '');
        }
    }
    window.abrirPantallaVideoProducto = abrirPantallaVideoProducto;
    window.cerrarPantallaVideoProducto = cerrarPantallaVideoProducto;

    window.addEventListener('popstate', function () {
        var p = document.getElementById('pantallaVideoProducto');
        if (p && p.classList.contains('activo')) cerrarPantallaVideoProducto();
    });

    function abrirModalProducto(card) {
        const nombre = card.getAttribute('data-nombre') || card.querySelector('h3')?.textContent || 'Producto';
        const descripcion = card.getAttribute('data-descripcion') || '';
        const alto = card.getAttribute('data-alto') || '';
        const ancho = card.getAttribute('data-ancho') || '';
        const existencia = parseInt(card.getAttribute('data-existencia') || '0') || 0;
        const imagenesJSON = card.getAttribute('data-imagenes');
        const _modoRevisar = _esRevisarPrecios(card);   // «Revisar precios»: no hay un precio único, hay una lista
        const _sinPrecio = _esSinPrecio(card);            // «Sin precio»: aún no se fija el precio
        const precioNum = (_modoRevisar || _sinPrecio) ? '' : (card.getAttribute('data-precio') || '');
        const precioBazar = (_modoRevisar || _sinPrecio) ? '' : (card.getAttribute('data-precio-bazar') || '');
        const precioOferta = (_modoRevisar || _sinPrecio) ? '' : (card.getAttribute('data-precio-oferta') || '');
        const ofertaActivaPrecio = card.getAttribute('data-oferta') === '1';
        const _filaRevisar = document.getElementById('mpRevisarPreciosFila');
        if (_filaRevisar) {
            _filaRevisar.style.display = _modoRevisar ? 'block' : 'none';
            const _btnRev = document.getElementById('mpBtnRevisarPrecios');
            if (_btnRev) _btnRev.onclick = () => { abrirListaPrecios(card); };
        }
        const _filaSin = document.getElementById('mpSinPrecioFila');
        if (_filaSin) {
            _filaSin.style.display = _sinPrecio ? 'block' : 'none';
            const _bWA = document.getElementById('mpBtnSinPrecioWA');
            if (_bWA) _bWA.onclick = () => { _consultarPrecioWA(nombre); };
            const _bFijar = document.getElementById('mpBtnFijarPrecio');
            if (_bFijar) _bFijar.onclick = () => { _accionSinPrecio(card); };
        }

        // ── Video principal del producto (se muestra vía botón "Ver Video", no en la galería) ──
        galeriaVideoPrincipal = (card.getAttribute('data-video') || '').trim();
        const btnVerVideo = document.getElementById('mpBtnVerVideo');
        if (btnVerVideo) {
            btnVerVideo.style.display = _extraerIdYoutube(galeriaVideoPrincipal) ? 'block' : 'none';
        }

        try {
            galeriaImagenes = imagenesJSON ? JSON.parse(imagenesJSON) : [];
        } catch(e) { galeriaImagenes = []; }

        if (galeriaImagenes.length === 0) {
            const imgPrincipal = card.querySelector('.img-contenedor-dinamico img');
            if (imgPrincipal) galeriaImagenes = [imgPrincipal.getAttribute('src')];
        }

        // ── Poblar _videosRedes desde los atributos de la card ──
        try { _videosRedes.youtube   = _parsearRedsCard(card, 'data-red-youtube',   'youtube');   } catch(e) {}
        try { _videosRedes.facebook  = _parsearRedsCard(card, 'data-red-facebook',  'facebook');  } catch(e) {}
        try { _videosRedes.instagram = _parsearRedsCard(card, 'data-red-instagram', 'instagram'); } catch(e) {}
        try { _videosRedes.tiktok    = _parsearRedsCard(card, 'data-red-tiktok',    'tiktok');    } catch(e) {}

        galeriaIndice = 0;
        document.getElementById('modalProdTitulo').textContent = nombre;

        // Fila de precios (Original izquierda / Bazar derecha, misma altura)
        const precioBadge     = document.getElementById('modalPrecioSuperior');
        const precioFila      = document.getElementById('mpPrecioOriginalFila');
        const bazarFila       = document.getElementById('mpPrecioBazarFila');
        const bazarValor      = document.getElementById('mpPrecioBazarValor');
        const filaCompleta    = document.getElementById('mpPrecioFilaCompleta');
        const ofertaValor     = document.getElementById('modalPrecioOferta');
        const originalX       = document.getElementById('mpPrecioOriginalX');

        if (precioNum) {
            precioBadge.textContent = '$' + precioNum + ' MXN';
            precioFila.style.display = 'block';
        } else {
            precioFila.style.display = 'none';
        }
        if (precioBazar) {
            bazarValor.textContent = '$' + precioBazar + ' MXN';
            bazarFila.style.display = 'block';
        } else {
            bazarFila.style.display = 'none';
        }
        // Segundo precio (oferta): solo se muestra si la oferta está activa
        // Y el producto tiene un precio de oferta guardado. En ese caso el
        // precio original queda marcado con una ✕ roja encima.
        const mostrarPrecioOferta = ofertaActivaPrecio && !!precioOferta;
        if (ofertaValor) {
            if (mostrarPrecioOferta) {
                ofertaValor.textContent = '$' + precioOferta + ' MXN';
                ofertaValor.style.display = 'block';
            } else {
                ofertaValor.style.display = 'none';
            }
        }
        if (originalX) originalX.style.display = mostrarPrecioOferta ? 'block' : 'none';
        // Mostrar/ocultar fila contenedora
        if (filaCompleta) filaCompleta.style.display = (precioNum || precioBazar) ? 'flex' : 'none';

        // Tags inline — etiquetas de evento (contraídas por defecto, se expanden al dar click en el texto)
        // La etiqueta PRINCIPAL se inyecta por inyectarEtiquetasModal()
        const tagsInline = document.getElementById('modalTagsInline');
        tagsInline.innerHTML = '';
        tagsInline.style.display = 'none';

        // Limpiar también zona etiqueta principal
        const zonaPrincipal = document.getElementById('mpEtiquetaPrincipalZona');
        if (zonaPrincipal) { zonaPrincipal.innerHTML = ''; zonaPrincipal.style.display = 'none'; }

        // — Etiquetas de Evento —
        const dataEvento = card.getAttribute('data-evento') || '';
        const eventoMap = {
            'bautizo': 'Bautizo', 'primera-comunion': 'Primera Comunión',
            'fin-novenario': 'Fin de Novenario', 'quince-anos': 'Quinceaños',
            'quinceanos': 'Quinceaños', 'quinceanera': 'Quinceañera',
            'boda': 'Boda', 'baby-shower': 'Baby Shower', 'babyshower': 'Baby Shower',
            'aniversario-luctuoso': 'Aniversario Luctuoso', 'aniversario': 'Aniversario',
            'confirmacion': 'Confirmación',
            'despedida-soltera': 'Despedida de Soltera', 'despedida': 'Despedida de Soltera',
            'graduacion': 'Graduación',
            'primera-comunion': 'Primera Comunión', 'comunion': 'Primera Comunión',
            'fin-novenario': 'Fin de Novenario', 'novenario': 'Fin de Novenario',
            'despedida-soltero': 'Despedida de Soltero',
            'compromiso': 'Compromiso', 'cumpleanos': 'Cumpleaños',
            'aniversario-bodas': 'Aniversario de Bodas',
            'revelacion-genero': 'Revelación de Género',
            'religioso': 'Religioso',
            'posada': 'Posada', 'navidad': 'Navidad', 'ano-nuevo': 'Año Nuevo',
            'dia-madres': 'Día de las Madres', 'dia-padre': 'Día del Padre',
            'san-valentin': 'Día de San Valentín', 'dia-nino': 'Día del Niño',
            'dia-muertos': 'Día de Muertos',
            'ordenacion-sacerdotal': 'Ordenación Sacerdotal',
            'jubilacion': 'Jubilación', 'apertura-negocio': 'Apertura de Negocio',
            'condolencias': 'Condolencias',
            'sin evento': '', 'sin-evento': ''
        };
        // Normalizar: quitar acentos y convertir a minúsculas para comparar
        function _normEvento(s) {
            return s.toLowerCase()
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .replace(/\s+/g, '-');
        }
        // Buscar en el mapa con y sin normalización
        function _lookupEvento(slug) {
            if (eventoMap[slug] !== undefined) return eventoMap[slug];
            var norm = _normEvento(slug);
            if (eventoMap[norm] !== undefined) return eventoMap[norm];
            // Si no está en el mapa, mostrarlo tal como viene (con mayúscula inicial)
            return slug.charAt(0).toUpperCase() + slug.slice(1);
        }
        const eventoSlots = dataEvento.split('|').filter(e => e && e !== 'sin' && e !== 'sin-evento');
        if (eventoSlots.length > 0) {
            const labelEv = document.createElement('div');
            labelEv.textContent = '🔽 Mostrar Filtros de Evento';
            labelEv.style.cssText = 'font-size: 10px; font-weight: 700; color: #4b6b94; text-transform: uppercase; letter-spacing: 0.5px; width: 100%; margin-bottom: 4px; cursor: pointer; user-select: none;';
            tagsInline.appendChild(labelEv);
            const rowEv = document.createElement('div');
            rowEv.style.cssText = 'display: none; flex-wrap: wrap; gap: 5px; width: 100%;';
            eventoSlots.forEach(slug => {
                const span = document.createElement('span');
                span.textContent = _lookupEvento(slug);
                span.style.cssText = 'background: #e3edf7; color: #4b6b94; font-size: 11px; padding: 3px 9px; border-radius: 12px; font-weight: 600;';
                rowEv.appendChild(span);
            });
            labelEv.onclick = () => {
                const expandido = rowEv.style.display !== 'none';
                rowEv.style.display = expandido ? 'none' : 'flex';
                labelEv.textContent = expandido ? '🔽 Mostrar Filtros de Evento' : '🔼 Ocultar Filtros de Evento';
            };
            tagsInline.appendChild(rowEv);
            tagsInline.style.display = 'block';
        }

        // — Stock / Existencia (badge junto al número de producto, reemplaza al viejo botón "Ver sub-etiquetas") —
        const stockBadge      = document.getElementById('mpStockBadge');
        const stockBadgeTexto = document.getElementById('mpStockBadgeTexto');
        if (stockBadge && stockBadgeTexto) {
            if (existencia > 0) {
                stockBadgeTexto.textContent = 'Quedan ' + existencia;
                stockBadge.style.display = 'inline-flex';
            } else {
                stockBadge.style.display = 'none';
            }
        }

        // Descripción
        const descTexto = document.getElementById('modalDescripcionTexto');
        const descZona  = document.getElementById('modalDescripcionZona');
        if (descripcion && descripcion !== 'Descripción del producto.') {
            descTexto.textContent = descripcion;
            descZona.style.display = '';
        } else {
            descZona.style.display = 'none';
        }

        // «Revisar precios»: imagen de los artículos de la lista, con botón «Siguiente», bajo la descripción (galeria-lista-precios.js)
        if (typeof window.mostrarGaleriaRevisarPrecios === 'function') window.mostrarGaleriaRevisarPrecios(card);

        // Alto y Ancho
        const dimZona   = document.getElementById('modalDimensionesZona');
        const altoZona  = document.getElementById('modalAltoZona');
        const altoTexto = document.getElementById('modalAltoTexto');
        const anchoZona = document.getElementById('modalAnchoZona');
        const anchoTexto= document.getElementById('modalAnchoTexto');
        if (alto || ancho) {
            if (alto) { altoTexto.textContent = alto; altoZona.style.display = 'block'; }
            else       { altoZona.style.display = 'none'; }
            if (ancho) { anchoTexto.textContent = ancho; anchoZona.style.display = 'block'; }
            else        { anchoZona.style.display = 'none'; }
            dimZona.style.display = 'block';
        } else {
            dimZona.style.display = 'none';
        }

        const aditivosScroll = document.getElementById('modalAditivosScroll');
        const aditivosZona   = document.getElementById('modalAditivosZona');
        aditivosScroll.innerHTML = '';

        let subImagenes = [];
        try { subImagenes = JSON.parse(card.getAttribute('data-sub-imagenes') || '[]'); } catch(e) {}

        function _normTexto(s) {
            return (s || '').trim().toLowerCase()
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .replace(/\s+/g, ' ');
        }

        if (subImagenes.length > 0) {
            const urlACard    = {};
            const nombreACard = {};
            document.querySelectorAll('.card-dinamica').forEach(function(c) {
                try {
                    const imgs = JSON.parse(c.getAttribute('data-imagenes') || '[]');
                    imgs.forEach(function(u) { if (u) urlACard[u.trim()] = c; });
                } catch(e) {}
                const n = _normTexto(c.getAttribute('data-nombre') || '');
                if (n) nombreACard[n] = c;
            });

            function buscarCardPorNombre(entrada) {
                const norm = _normTexto(entrada);
                // No buscar coincidencias parciales con cadenas muy cortas (evita falsos positivos con números)
                if (norm.length < 3) return null;
                if (nombreACard[norm]) return nombreACard[norm];
                const claves = Object.keys(nombreACard);
                for (let k = 0; k < claves.length; k++) {
                    if (claves[k].includes(norm) || norm.includes(claves[k])) {
                        return nombreACard[claves[k]];
                    }
                }
                return null;
            }

            function esURL(s) {
                return /^https?:\/\//i.test(s) || /^\//.test(s) || /\.(jpg|jpeg|png|gif|webp|svg)(\?.*)?$/i.test(s);
            }

            console.log('[Aditamentos] SubImagenes de "' + nombre + '":', subImagenes);

            subImagenes.forEach(function(entrada) {
                entrada = (entrada || '').trim();
                if (!entrada) return;

                // Descartar entradas que sean solo números (podrían ser datos de otra columna)
                if (/^\d+$/.test(entrada)) return;
                // Descartar entradas demasiado cortas que no sean URLs
                if (entrada.length < 3 && !/^https?:\/\//i.test(entrada)) return;

                let cardRelacionada = null;
                let srcImagen = '';

                if (esURL(entrada)) {
                    cardRelacionada = urlACard[entrada] || null;
                    srcImagen = entrada;
                } else {
                    cardRelacionada = buscarCardPorNombre(entrada);
                    if (cardRelacionada) {
                        try {
                            const imgs = JSON.parse(cardRelacionada.getAttribute('data-imagenes') || '[]');
                            srcImagen = imgs[0] || '';
                        } catch(e) {}
                    }
                }

                if (!srcImagen && !cardRelacionada) return;

                const nombreRel = cardRelacionada ? (cardRelacionada.getAttribute('data-nombre') || entrada) : entrada;
                const item = document.createElement('div');
                item.style.cssText = 'flex-shrink:0; display:flex; flex-direction:column; align-items:center; gap:6px;' +
                    (cardRelacionada ? ' cursor:pointer;' : '');

                const wrap = document.createElement('div');
                wrap.style.cssText = 'position:relative; width:90px; height:90px; border-radius:12px; overflow:hidden;' +
                    ' border:2px solid #e8ddd5; transition:border-color 0.2s, transform 0.18s, box-shadow 0.18s;' +
                    ' box-shadow:0 2px 8px rgba(0,0,0,0.07);';
                if (cardRelacionada) {
                    wrap.onmouseover = function() { this.style.borderColor='#c9a98a'; this.style.transform='translateY(-3px)'; this.style.boxShadow='0 6px 18px rgba(140,117,101,0.22)'; };
                    wrap.onmouseout  = function() { this.style.borderColor='#e8ddd5'; this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 8px rgba(0,0,0,0.07)'; };
                }

                if (srcImagen) {
                    const imgEl = document.createElement('img');
                    imgEl.src = srcImagen;
                    imgEl.alt = nombreRel;
                    imgEl.style.cssText = 'width:100%; height:100%; object-fit:cover; object-position:top; display:block;';
                    imgEl.onerror = function() {
                        wrap.innerHTML = '<div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f9f5f2;gap:4px;">' +
                            '<span style="font-size:22px;">🕯️</span>' +
                            '<span style="font-size:9px;color:#a89080;text-align:center;padding:0 6px;">' + nombreRel + '</span></div>';
                    };
                    wrap.appendChild(imgEl);
                } else {
                    wrap.innerHTML = '<div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f9f5f2;gap:4px;">' +
                        '<span style="font-size:22px;">🕯️</span>' +
                        '<span style="font-size:9px;color:#a89080;text-align:center;padding:0 6px;">' + nombreRel + '</span></div>';
                }

                if (cardRelacionada) {
                    const lupa = document.createElement('div');
                    lupa.style.cssText = 'position:absolute; bottom:4px; right:4px; width:20px; height:20px;' +
                        ' border-radius:50%; background:rgba(54,42,34,0.55); display:flex; align-items:center;' +
                        ' justify-content:center; font-size:10px; pointer-events:none;';
                    lupa.textContent = '🔍';
                    wrap.appendChild(lupa);
                }

                item.appendChild(wrap);

                const label = document.createElement('span');
                label.textContent = nombreRel;
                label.style.cssText = 'font-size:10px; font-weight:600; color:#8a7a70; text-align:center;' +
                    ' max-width:90px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;';
                item.appendChild(label);

                if (cardRelacionada) {
                    item.addEventListener('click', function() {
                        setTimeout(function() { abrirModalProducto(cardRelacionada); }, 60);
                    });
                }

                aditivosScroll.appendChild(item);
            });
            aditivosZona.style.display = aditivosScroll.children.length > 0 ? '' : 'none';
        } else {
            aditivosZona.style.display = 'none';
        }
        // Botón Favoritos modal
        const mpBtnFav = document.getElementById('mpBtnFavoritos');
        if (mpBtnFav) {
            const cardIdx = parseInt(card.getAttribute('data-idx'));
            mpBtnFav._cardIdx = cardIdx; // para que _syncTodo pueda actualizarlo
            const esFav = esFavorito(card);
            mpBtnFav.classList.toggle('guardado', esFav);
            mpBtnFav.textContent = esFav ? '❤️ En Favoritos' : '❤️ Favoritos';
            mpBtnFav.onclick = () => {
                toggleFavoritoCard(card);
                const ahora = esFavorito(card);
                mpBtnFav.classList.toggle('guardado', ahora);
                mpBtnFav.textContent = ahora ? '❤️ En Favoritos' : '❤️ Favoritos';
                mostrarToast(ahora ? '❤️ Añadido a favoritos' : '💔 Quitado de favoritos');
            };
        }

        // Botón Añadir al carrito modal — abre modal de cantidad
        const mpBtnCarrito = document.getElementById('mpBtnCarrito');
        if (mpBtnCarrito) {
            mpBtnCarrito.onclick = () => {
                if (_modoRevisar) { abrirListaPrecios(card); return; }
                abrirModalCantidad(card);
            };
        }

        // Botón WhatsApp
        document.getElementById('mpBtnWhatsapp').onclick = () => {
            const texto = encodeURIComponent('Hola, me interesa el producto: ' + nombre + (_sinPrecio ? '. Vi que su precio aún no está asignado en la página, ¿me puedes informar el precio real?' : (precioNum ? ' ($' + precioNum + ' MXN)' : '')));
            window.open('https://wa.me/' + CONFIG.WHATSAPP + '?text=' + texto, '_blank');
        };

        // Botón engranaje — editar producto (solo visible para administradores autorizados)
        const mpBtnConfig = document.getElementById('mpBtnConfigProducto');
        if (mpBtnConfig) {
            const _userModalCfg = (typeof auth !== 'undefined') ? auth.currentUser : null;
            const _esAdminModalCfg = (typeof _esAdminUI === 'function') ? _esAdminUI(_userModalCfg) : false;
            mpBtnConfig.style.display = _esAdminModalCfg ? 'flex' : 'none';
            mpBtnConfig.onclick = (e) => {
                e.stopPropagation();
                abrirEdicionProducto(card);
            };
        }

        // Botón 👁️ / 🚫 — ocultar o mostrar el texto sobre la imagen (junto al engranaje, solo administradores)
        window._mpCardActual = card;
        _refrescarBtnTextoModal();
        const mpBtnTexto = document.getElementById('mpBtnTextoProducto');
        if (mpBtnTexto) {
            mpBtnTexto.onclick = (e) => { e.stopPropagation(); _alternarTextoImagenCard(card); };
        }

        // Botón Compartir — actualiza OG y abre submenu
        document.getElementById('mpBtnCompartir').onclick = (e) => {
            e.stopPropagation();
            const url = window.location.href.split('?')[0] + '?producto=' + encodeURIComponent(nombre);
            // Actualizar meta OG con este producto antes de compartir
            if (typeof _actualizarMetaOG === 'function') {
                _actualizarMetaOG(nombre, descripcion, galeriaImagenes[0] || '', url);
            }
            abrirSubmenuCompartir(url, nombre);
        };

        renderizarGaleria();

        document.getElementById('modalProducto').classList.add('abierto');
        _bloquearScrollBody();
        _modalActivo = 'producto';
        setTimeout(() => {
            const caja = document.querySelector('.modal-producto-caja');
            if (caja) caja.scrollTop = 0;
        }, 30);

        // Redirigir scroll del mouse al interior del modal aunque el cursor esté en el overlay
        const _modalEl = document.getElementById('modalProducto');
        function _redirigirScrollModal(e) {
            const caja = _modalEl.querySelector('.modal-producto-caja');
            if (!caja) return;
            // Solo redirigir si el evento viene del overlay (no de dentro de la caja)
            if (!caja.contains(e.target)) {
                e.preventDefault();
                caja.scrollTop += e.deltaY;
            }
        }
        _modalEl._wheelHandler = _redirigirScrollModal;
        _modalEl.addEventListener('wheel', _redirigirScrollModal, { passive: false });

        if (history.state && history.state.modalAbierto) return;
        history.pushState({ modalAbierto: true, kukumitaModal: 'producto' }, '');

        // Inyectar etiquetas principales y de evento
        setTimeout(function() { inyectarEtiquetasModal(card); }, 0);
    }

    function cerrarModalProducto() {
        const modalEl = document.getElementById('modalProducto');
        modalEl.classList.remove('abierto');
        // Limpiar el handler de scroll redirigido
        if (modalEl._wheelHandler) {
            modalEl.removeEventListener('wheel', modalEl._wheelHandler);
            delete modalEl._wheelHandler;
        }
        _desbloquearScrollBody();
        _modalActivo = null;
        if (history.state && history.state.modalAbierto) {
            history.replaceState(null, '');
        }
        // Restaurar meta OG genéricos
        document.dispatchEvent(new CustomEvent('modalProductoCerrado'));
        // Resetear etiquetas de evento a estado colapsado para el próximo producto
        var tagsInline = document.getElementById('modalTagsInline');
        if (tagsInline) tagsInline.style.display = 'none';
    }

    function renderizarGaleria() {
        const track = document.getElementById('modalGaleriaTrack');
        const dotsContainer = document.getElementById('modalDots');
        track.innerHTML = '';
        dotsContainer.innerHTML = '';

        // Limpiar listener anterior
        track._scrollHandler && track.removeEventListener('scroll', track._scrollHandler);

        galeriaImagenes.forEach((src, i) => {
            const slide = document.createElement('div');
            slide.className = 'modal-galeria-slide';
            const img = document.createElement('img');
            img.src = src;
            img.alt = 'Imagen ' + (i + 1);
            // Clic en imagen abre zoom
            img.style.cursor = 'zoom-in';
            img.onclick = () => abrirZoomGaleria(i);
            slide.appendChild(img);
            track.appendChild(slide);

            const dot = document.createElement('div');
            dot.className = 'modal-dot' + (i === 0 ? ' activo' : '');
            dot.onclick = () => irASlide(i);
            dotsContainer.appendChild(dot);
        });

        dotsContainer.style.display = galeriaImagenes.length <= 1 ? 'none' : 'flex';
        const masImagenesTexto = document.getElementById('modalMasImagenesTexto');
        if (masImagenesTexto) masImagenesTexto.style.display = galeriaImagenes.length <= 1 ? 'none' : 'block';

        actualizarNavegacion();

        track._scrollHandler = () => {
            const nuevoIndice = Math.round(track.scrollLeft / track.offsetWidth);
            if (nuevoIndice !== galeriaIndice) {
                galeriaIndice = nuevoIndice;
                actualizarNavegacion();
            }
        };
        track.addEventListener('scroll', track._scrollHandler, { passive: true });
    }

    function irASlide(indice) {
        const track = document.getElementById('modalGaleriaTrack');
        galeriaIndice = Math.max(0, Math.min(indice, galeriaImagenes.length - 1));
        track.scrollTo({ left: galeriaIndice * track.offsetWidth, behavior: 'smooth' });
        actualizarNavegacion();
    }

    function moverGaleria(direccion) {
        irASlide(galeriaIndice + direccion);
    }

    function actualizarNavegacion() {
        const total = galeriaImagenes.length;
        document.getElementById('btnGalPrev').classList.toggle('oculto-nav', galeriaIndice === 0);
        document.getElementById('btnGalNext').classList.toggle('oculto-nav', galeriaIndice >= total - 1);
        document.getElementById('modalContador').textContent = total > 1 ? `${galeriaIndice + 1} / ${total}` : '';
        document.querySelectorAll('.modal-dot').forEach((dot, i) => {
            dot.classList.toggle('activo', i === galeriaIndice);
        });
    }

    // ── ZOOM LIGHTBOX ──────────────────────────────
    let zoomIndice = 0;

    function abrirZoomGaleria(indice) {
        zoomIndice = (indice !== undefined) ? indice : galeriaIndice;
        actualizarZoom();
        document.getElementById('zoomOverlay').classList.add('abierto');
        _bloquearScrollBody();
    }

    function cerrarZoomGaleria() {
        document.getElementById('zoomOverlay').classList.remove('abierto');
        _desbloquearScrollBody();
    }

    function zoomNavegar(dir) {
        zoomIndice = Math.max(0, Math.min(zoomIndice + dir, galeriaImagenes.length - 1));
        actualizarZoom();
    }

    function actualizarZoom() {
        const total = galeriaImagenes.length;
        const img = document.getElementById('zoomImg');
        img.style.opacity = '0.4';
        img.src = galeriaImagenes[zoomIndice] || '';
        img.onload = () => { img.style.opacity = '1'; };
        document.getElementById('zoomContador').textContent = total > 1 ? `${zoomIndice + 1} / ${total}` : '';
        document.getElementById('zoomPrev').classList.toggle('oculto-zoom', zoomIndice === 0);
        document.getElementById('zoomNext').classList.toggle('oculto-zoom', zoomIndice >= total - 1);
    }

    // Teclado para zoom
    document.addEventListener('keydown', function(e) {
        const overlay = document.getElementById('zoomOverlay');
        if (!overlay.classList.contains('abierto')) return;
        if (e.key === 'Escape') cerrarZoomGaleria();
        if (e.key === 'ArrowLeft') zoomNavegar(-1);
        if (e.key === 'ArrowRight') zoomNavegar(1);
    });

    // Cerrar al hacer clic en el fondo del modal de producto
    document.getElementById('modalProducto').addEventListener('click', function(e) {
        if (e.target === this) cerrarModalProducto();
    });

    // ===== PLACEHOLDER PARA IMÁGENES NO ENCONTRADAS =====
    function mostrarPlaceholder(img) {
        const nombre = img.alt || 'Imagen próximamente';
        const contenedor = img.parentElement;
        img.style.display = 'none';
        const ph = document.createElement('div');
        ph.style.cssText = 'width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f5f0eb;color:#8c7565;text-align:center;padding:12px;box-sizing:border-box;';
        ph.innerHTML = `
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#c9b8a8" stroke-width="1.5" style="margin-bottom:8px;">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <path d="m21 15-5-5L5 21"/>
            </svg>
            <span style="font-size:11px;font-weight:700;color:#8c7565;">Imagen próximamente</span>
            <span style="font-size:10px;color:#b09080;margin-top:3px;">${nombre}</span>
        `;
        contenedor.appendChild(ph);
    }

    // ===== POST-PROCESADO DE CARDS (se ejecuta cada vez que el catálogo se renderiza) =====
    function postProcesarCards() {
        // Activar click en imagen de cada card
        document.querySelectorAll('.card-dinamica').forEach(card => {
            const imgContenedor = card.querySelector('.img-contenedor-dinamico');
            if (imgContenedor) {
                imgContenedor.style.cursor = 'pointer';
                // Evitar duplicar listeners usando un flag
                if (!imgContenedor._clickBound) {
                    imgContenedor._clickBound = true;
                    imgContenedor.addEventListener('click', (e) => {
                        e.stopPropagation(); // evita que el clic también dispare el listener de la tarjeta y abra el modal 2 veces
                        abrirModalProducto(card._cardOriginal ? card._cardOriginal() : card);
                    });
                }
            }

            // Hint "Toca para ver detalles" (solo si no existe ya)
            if (!card.querySelector('.card-hint-tap')) {
                const hint = document.createElement('div');
                hint.className = 'card-hint-tap';
                hint.textContent = 'Toca para ver detalles';
                card.appendChild(hint);
            }
        });

        // Agregar título "Decoraciones y Aditamentos" y completar hasta 3 recuadros
        document.querySelectorAll('.card-dinamica').forEach(card => {
            const primerRecuadro = card.querySelector('.recuadro-item');
            if (primerRecuadro) {
                const contenedorFlex = primerRecuadro.parentElement;
                if (contenedorFlex && !contenedorFlex.previousElementSibling?.classList.contains('titulo-aditivos-card')) {
                    const titulo = document.createElement('div');
                    titulo.className = 'titulo-aditivos-card';
                    titulo.style.cssText = 'font-size: 9px; font-weight: bold; color: #8a7a70; text-transform: uppercase; margin-bottom: 4px; letter-spacing: 0.4px;';
                    titulo.textContent = 'Decoraciones y Aditamentos';
                    contenedorFlex.parentElement.insertBefore(titulo, contenedorFlex);
                }
                const contenedorFlex2 = primerRecuadro.parentElement;
                const recuadrosActuales = contenedorFlex2.querySelectorAll('.recuadro-item').length;
                for (let i = recuadrosActuales; i < 3; i++) {
                    const vacio = document.createElement('div');
                    vacio.className = 'recuadro-item recuadro-vacio';
                    vacio.title = 'Espacio disponible';
                    vacio.style.cssText = 'width: 32px; height: 32px; border: 1px dashed #d4c5b8; border-radius: 4px; overflow: hidden; background: #f9f5f2; display: flex; align-items: center; justify-content: center; cursor: default;';
                    vacio.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#c9b8a8" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
                    contenedorFlex2.appendChild(vacio);
                }
            }
        });

        // Aplicar onerror placeholder a imágenes de producto
        document.querySelectorAll('.img-contenedor-dinamico img').forEach(img => {
            img.onerror = function() { mostrarPlaceholder(this); };
        });
    }

    // Ejecutar post-procesado cuando el catálogo asíncrono cargue
    document.addEventListener('catalogoCargado', postProcesarCards);
    // También ejecutar ahora por si ya hay cards en el DOM
    postProcesarCards();

    // ===== FUNCIÓN PARA REDIRIGIR A PRODUCTO DESDE ZONA DE OFERTAS =====
    function irAProducto(numProducto) {
        const card = document.querySelector(`.card-dinamica[data-num="${numProducto}"]`);
        if (card) {
            card.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => abrirModalProducto(card), 400);
        }
    }

    // ===== INICIALIZAR SLOTS DE OFERTAS Y MÁS VENDIDOS =====
    document.querySelectorAll('.oferta-slot').forEach(slot => {
        const numProducto = slot.getAttribute('data-producto');
        const imagenCustom = slot.getAttribute('data-imagen');
        const placeholder = slot.querySelector('.oferta-placeholder');
        const imgWrap = slot.querySelector('.oferta-img-wrap');
        const infoNombre = slot.querySelector('.oferta-info-nombre');
        const infoPrecio = slot.querySelector('.oferta-info-precio');

        let imagenSrc = imagenCustom;
        let nombreProducto = '';
        let precioProducto = '';
        let cardRef = null;

        // Si hay número de producto, obtener datos del catálogo
        if (numProducto) {
            const card = document.querySelector(`.card-dinamica[data-num="${numProducto}"]`);
            if (card) {
                cardRef = card;
                nombreProducto = card.getAttribute('data-nombre') || '';
                precioProducto = card.getAttribute('data-precio') ? `$${card.getAttribute('data-precio')} MXN` : '';
                if (!imagenSrc) {
                    const imgPrincipal = card.querySelector('.img-contenedor-dinamico img');
                    if (imgPrincipal) imagenSrc = imgPrincipal.getAttribute('src');
                }
            }
        }

        // Mostrar imagen y datos si existe el producto
        if (imagenSrc && numProducto) {
            slot.classList.add('con-producto');
            if (placeholder) placeholder.style.display = 'none';
            if (imgWrap) {
                imgWrap.style.display = 'block';
                const img = document.createElement('img');
                img.src = imagenSrc;
                img.alt = nombreProducto || 'Producto';
                img.style.cssText = 'width:100%;height:100%;object-fit:cover;object-position:top;';
                img.onerror = function() { imgWrap.style.display = 'none'; if (placeholder) placeholder.style.display = 'flex'; };
                imgWrap.appendChild(img);
            }
            if (infoNombre) infoNombre.textContent = nombreProducto;
            if (infoPrecio) infoPrecio.textContent = precioProducto;

            // Abrir modal del producto al hacer clic
            slot.style.cursor = 'pointer';
            slot.addEventListener('click', () => {
                if (cardRef) {
                    cardRef.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    setTimeout(() => abrirModalProducto(cardRef), 300);
                }
            });
        }
    });





    // ===== MODO OSCURO =====
    function toggleModoOscuro() {
        document.body.classList.toggle('modo-oscuro');
        localStorage.setItem('velas-modo-oscuro', document.body.classList.contains('modo-oscuro') ? '1' : '0');
    }
    // Restaurar preferencia guardada
    if (localStorage.getItem('velas-modo-oscuro') === '1') {
        document.body.classList.add('modo-oscuro');
    }

    // ===== CAMBIO DE MODO: ARREGLOS / TODOS LOS PRODUCTOS =====
    function cambiarModoVelas(modo) {
        const btnArreglos       = document.getElementById('btnModoArreglos');
        const btnEtiquetas      = document.getElementById('btnModoEtiquetas');
        const btnDecoraciones   = document.getElementById('btnModoDecoraciones');
        const btnCentrosMesa    = document.getElementById('btnModoCentrosMesa');
        const btnTodos          = document.getElementById('btnModoTodos');
        const btnTodosProductos = document.getElementById('btnModoTodosProductos');
        const panelArr          = document.getElementById('panelArreglos');
        const panelEtiq         = document.getElementById('panelEtiquetas');
        const panelDeco         = document.getElementById('panelDecoraciones');
        const panelCentrosMesa  = document.getElementById('panelCentrosMesa');
        const panelTod          = document.getElementById('panelTodos');
        const bloqueArr         = document.getElementById('bloqueFiltroPrecioArreglos');
        const bloqueTod         = document.getElementById('bloqueFiltroPrecioTodos');

        // Desactivar todos los botones y paneles
        [btnArreglos, btnEtiquetas, btnDecoraciones, btnCentrosMesa, btnTodos, btnTodosProductos]
            .forEach(b => b && b.classList.remove('activo'));
        [panelArr, panelEtiq, panelDeco, panelCentrosMesa, panelTod]
            .forEach(p => p && p.classList.remove('visible'));
        // Ocultar ambos bloques de precio
        if (bloqueArr) bloqueArr.style.display = 'none';
        if (bloqueTod) bloqueTod.style.display = 'none';

        if (modo === 'arreglos') {
            if (btnArreglos) btnArreglos.classList.add('activo');
            if (bloqueArr) bloqueArr.style.display = 'block';
            if (panelArr) panelArr.classList.add('visible');
            aplicarFiltrosArreglos();
        } else if (modo === 'etiquetas') {
            if (btnEtiquetas) btnEtiquetas.classList.add('activo');
            if (panelEtiq) panelEtiq.classList.add('visible');
            aplicarFiltrosUnificados('etiquetas');
        } else if (modo === 'decoraciones') {
            if (btnDecoraciones) btnDecoraciones.classList.add('activo');
            if (panelDeco) panelDeco.classList.add('visible');
            aplicarFiltrosUnificados('decoraciones');
        } else if (modo === 'centros_mesa') {
            if (btnCentrosMesa) btnCentrosMesa.classList.add('activo');
            if (panelCentrosMesa) panelCentrosMesa.classList.add('visible');
            aplicarFiltrosUnificados('centros_mesa');
        } else if (modo === 'mostrar_todo') {
            // Mostrar Todo: activa sólo el botón superior y muestra absolutamente todo
            if (btnTodosProductos) btnTodosProductos.classList.add('activo');
            if (panelTod) panelTod.classList.add('visible');
            if (bloqueTod) bloqueTod.style.display = 'block';
            aplicarFiltrosUnificados('mostrar_todo');
        } else {
            // 'todos' = 🛍️ Productos (solo tipo producto)
            if (btnTodos) btnTodos.classList.add('activo');
            if (panelTod) panelTod.classList.add('visible');
            if (bloqueTod) bloqueTod.style.display = 'block';
            aplicarFiltrosUnificados('todos');
        }
    }

    // Exponer funciones al scope global para que el HTML pueda llamarlas
    window.cambiarModoVelas         = cambiarModoVelas;

    // ===== SISTEMA DE BÚSQUEDA UNIFICADA =====

    // Estado de filtros activos por panel
    const filtrosUnificados = {
        arreglos:     { forma: 'todos', evento: 'todos' },
        todos:        { forma: 'todos', evento: 'todos' },
        mostrar_todo: {},
        etiquetas:    { evento: 'todos' },
        decoraciones: {},
        centros_mesa: {}
    };

    // ── Utilidades de búsqueda inteligente ──────────────────────────────────
    // Quita acentos y pasa a minúsculas para comparar sin importar tildes ni mayúsculas
    function normalizarTexto(str) {
        return (str || '').toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
    }

    // Palabras pequeñas que no deben usarse como criterio de búsqueda
    var STOPWORDS = new Set([
        'de','del','la','las','el','los','un','una','unos','unas',
        'y','e','o','u','a','en','con','por','para','que','se',
        'es','son','su','sus','al','lo','le','les','no','si'
    ]);

    // Sinónimos y variantes ortográficas: cada grupo agrupa palabras equivalentes.
    // Si el query contiene cualquiera de ellas, se buscan TODAS en el texto.
    var SINONIMOS = [
        ['tazon','tason','tazones','tasones','bowl','tazón','tasón'],
        ['virgen','virjen','birgen','birjen','virgin'],
        ['elefante','elefantes'],
        ['arreglo','arreglos'],
        ['vela','velas'],
        ['figura','figuras'],
        ['flores','flor'],
        ['maceta','macetas'],
        ['base','bases'],
        ['porta-velas','portavelas','porta velas','portavela','porta vela','candelero','candeleros'],
        ['religioso','religiosa','religiosos','religiosas'],
        ['cirio','cirios'],
    ];

    // Dada una palabra normalizada, devuelve el grupo de variantes al que pertenece (o [la misma palabra])
    function expandirVariantes(palabra) {
        for (var i = 0; i < SINONIMOS.length; i++) {
            if (SINONIMOS[i].indexOf(palabra) !== -1) {
                return SINONIMOS[i];
            }
        }
        return [palabra];
    }

    // Divide el query en palabras significativas (sin stopwords, mínimo 2 chars)
    function palabrasBusqueda(query) {
        return normalizarTexto(query)
            .split(/\s+/)
            .filter(function(p) { return p.length >= 2 && !STOPWORDS.has(p); });
    }

    // Devuelve true si TODAS las palabras significativas del query aparecen
    // en alguna parte del texto (nombre + tipo del producto).
    // Tolerancia: acepta variantes ortográficas y sinónimos definidos en SINONIMOS.
    function coincideNombre(nombreCard, query, card) {
        if (!query || !query.trim()) return true;

        // Construir texto completo del producto para buscar
        var textoCompleto = normalizarTexto(nombreCard);
        if (card) {
            var tipos    = normalizarTexto(card.getAttribute('data-tipos')   || '');
            var tipo     = normalizarTexto(card.getAttribute('data-tipo')    || '');
            textoCompleto += ' ' + tipos + ' ' + tipo;
        }

        var palabras = palabrasBusqueda(query);
        if (palabras.length === 0) return true; // solo stopwords → mostrar todo

        return palabras.every(function(p) {
            var variantes = expandirVariantes(p);
            // Coincide si alguna variante aparece como substring en el texto completo
            return variantes.some(function(v) { return textoCompleto.includes(v); });
        });
    }
    // ────────────────────────────────────────────────────────────────────────

    // Temporizadores de debounce por panel
    var _busquedaTimers = {};

    // Llamada con debounce — para el evento oninput (espera 3 s sin escribir)
    function filtrarPorNombreUnificado(panel, valor) {
        if (_busquedaTimers[panel]) clearTimeout(_busquedaTimers[panel]);
        _busquedaTimers[panel] = setTimeout(function() {
            _busquedaTimers[panel] = null;
            aplicarFiltrosUnificados(panel);
        }, 3000);
    }

    // Llamada inmediata — para el botón de lupa
    function filtrarPorNombreUnificadoInmediato(panel) {
        if (_busquedaTimers[panel]) {
            clearTimeout(_busquedaTimers[panel]);
            _busquedaTimers[panel] = null;
        }
        aplicarFiltrosUnificados(panel);
    }

    function toggleDropdownFiltros(panel) {
        const dropdown = document.getElementById('dropdown' + capitalizar(panel));
        const btnFlecha = document.getElementById('btnFlecha' + capitalizar(panel));
        if (!dropdown) return;
        const abierto = dropdown.classList.toggle('abierto');
        if (btnFlecha) btnFlecha.classList.toggle('abierto', abierto);
        // Cerrar otros dropdowns
        ['arreglos','todos','etiquetas'].forEach(p => {
            if (p !== panel) {
                const dd = document.getElementById('dropdown' + capitalizar(p));
                const bf = document.getElementById('btnFlecha' + capitalizar(p));
                if (dd) dd.classList.remove('abierto');
                if (bf) bf.classList.remove('abierto');
            }
        });
    }

    function capitalizar(str) {
        const map = { arreglos: 'Arreglos', todos: 'Todos', etiquetas: 'Etiquetas', decoraciones: 'Decoraciones' };
        return map[str] || str.charAt(0).toUpperCase() + str.slice(1);
    }

    function toggleGrupoFiltro(grupoId) {
        const grupo = document.getElementById(grupoId);
        if (!grupo) return;
        const header = grupo.previousElementSibling;
        grupo.classList.toggle('abierto');
        if (header) header.classList.toggle('abierto');
    }

    function seleccionarTagFiltro(btn, panel, tipo, valor) {
        // Marcar activo dentro del grupo
        const grupoMap = {
            arreglos:  { forma: 'grupoFormaArreglos',   evento: 'grupoEventoArreglos' },
            todos:     { forma: 'grupoFormaTodos',       evento: 'grupoEventoTodos' },
            etiquetas: { evento: 'grupoEventoEtiquetas' }
        };
        const grupoId = grupoMap[panel]?.[tipo];
        if (grupoId) {
            document.querySelectorAll('#' + grupoId + ' .bbu-tag').forEach(b => b.classList.remove('activo'));
            btn.classList.add('activo');
        }
        // Guardar estado
        if (filtrosUnificados[panel]) filtrosUnificados[panel][tipo] = valor;
        aplicarFiltrosUnificados(panel);
    }

    // ── Helper: comprueba si una card tiene alguno de los tipos indicados ──
    function tieneTipo(card, ...buscar) {
        const rawTipos = (card.getAttribute('data-tipos') || card.getAttribute('data-tipo') || '');
        const tipos = rawTipos.toLowerCase().replace(/^"+|"+$/g, '').split(/[|,]/).map(s => s.trim().replace(/^"+|"+$/g, '')).filter(Boolean);
        const variantes = {
            'producto':      ['producto','productos'],
            'arreglo':       ['arreglo','arreglos'],
            'decoracion':    ['decoracion','decoraciones','aditamento','aditamentos'],
            'etiqueta':      ['etiqueta','etiquetas'],
            'centro_mesa':   ['centro_mesa','centros_mesa','centro de mesa','centros de mesa','centromesa','centrodemesa']
        };
        return buscar.some(function(b) {
            const lista = variantes[b] || [b];
            return tipos.some(function(t) { return lista.includes(t); });
        });
    }

    function aplicarFiltrosUnificados(panel) {
        const inputMap = {
            arreglos:     'inputBusquedaArreglos',
            todos:        'inputBusquedaTodos',
            etiquetas:    'inputBusquedaEtiquetas',
            decoraciones: 'inputBusquedaDecoraciones',
            centros_mesa: 'inputBusquedaCentrosMesa'
        };
        const inputEl = document.getElementById(inputMap[panel]);
        const textoBusq = (inputEl ? inputEl.value : '').trim().toLowerCase();
        const filtros = filtrosUnificados[panel] || {};
        const formaActiva  = filtros.forma  || 'todos';
        const eventoActivo = filtros.evento || 'todos';

        document.querySelectorAll('.card-dinamica').forEach(card => {
            const formaCard  = (card.dataset.forma  || '').toLowerCase();
            const eventoCard = (card.dataset.evento || '').toLowerCase();
            const nombreCard = (card.getAttribute('data-nombre') || '').toLowerCase();

            const okNombre = coincideNombre(nombreCard, textoBusq, card);
            const okForma  = formaActiva  === 'todos' || formaCard === formaActiva;
            const okEvento = eventoActivo === 'todos' || eventoCard.split('|').map(function(e){ return e.trim(); }).includes(eventoActivo);

            // Si hay texto de búsqueda activo, ignorar el filtro de tipo y buscar en TODOS los productos
            if (textoBusq) {
                card.classList.toggle('oculto', !okNombre);
            } else if (panel === 'decoraciones') {
                card.classList.toggle('oculto', !tieneTipo(card, 'decoracion'));
            } else if (panel === 'centros_mesa') {
                card.classList.toggle('oculto', !tieneTipo(card, 'centro_mesa'));
            } else if (panel === 'etiquetas') {
                card.classList.toggle('oculto', !(tieneTipo(card, 'etiqueta') && okEvento));
            } else if (panel === 'arreglos') {
                // Respetar también el filtro de precio activo en arreglos
                let okPrecio = true;
                if (precioArreglosActivo !== 'todos') {
                    const pAttr = tipoPrecioArreglos === 'bazar'
                        ? String(parseInt(card.getAttribute('data-precio-bazar') || '0', 10))
                        : String(parseInt(card.getAttribute('data-precio') || '0', 10));
                    okPrecio = pAttr === precioArreglosActivo;
                }
                card.classList.toggle('oculto', !(tieneTipo(card, 'arreglo') && okForma && okEvento && okPrecio));
            } else if (panel === 'mostrar_todo') {
                // Ocultar de "Mostrar Todo" los productos cuya EtiquetaPrincipal es "Etiqueta":
                // sólo deben verse al presionar el botón de Etiquetas.
                card.classList.toggle('oculto', tieneTipo(card, 'etiqueta'));
            } else {
                // panel === 'todos' (🛍️ Productos): muestra solo los que tienen tipo 'producto'
                card.classList.toggle('oculto', !(tieneTipo(card, 'producto') && okForma && okEvento));
            }
        });

        if (typeof window.actualizarPaginacion === 'function') window.actualizarPaginacion();
    }

    // Cerrar dropdowns al hacer click fuera
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.barra-busqueda-unificada-wrap')) {
            document.querySelectorAll('.bbu-dropdown.abierto').forEach(dd => dd.classList.remove('abierto'));
            document.querySelectorAll('.bbu-btn-flecha.abierto').forEach(bf => bf.classList.remove('abierto'));
        }
    });

    // ===== FILTROS DE ARREGLOS (estilo yesos: Forma / Tamaño / Precio) =====
    let modoFiltroArreglos = 'forma';   // 'forma' | 'tamano'
    let formaArreglosActiva = 'todos';
    let tamanoArreglosActivo = 'todos';
    let tipoPrecioArreglos = 'original'; // 'original' | 'bazar'

    function cambiarModoFiltroArreglos(modo) {
        modoFiltroArreglos = modo;
        document.getElementById('btn-arreglos-modo-forma').classList.toggle('activo', modo === 'forma');
        document.getElementById('btn-arreglos-modo-tamano').classList.toggle('activo', modo === 'tamano');
        document.getElementById('panel-arreglos-forma').style.display = modo === 'forma' ? '' : 'none';
        document.getElementById('panel-arreglos-tamano').style.display = modo === 'tamano' ? '' : 'none';

        if (modo === 'forma') {
            tamanoArreglosActivo = 'todos';
        } else {
            formaArreglosActiva = 'todos';
            document.querySelectorAll('#panel-arreglos-tamano .btn-filtro').forEach(b => b.classList.remove('activo'));
            document.getElementById('btn-arreglos-tam-todos').classList.add('activo');
        }
        aplicarFiltrosArreglos();
    }

    function filtrarFormaArreglos(btn, forma) {
        formaArreglosActiva = forma;
        document.querySelectorAll('#menu-formas-arreglos .btn-filtro').forEach(b => b.classList.remove('activo'));
        btn.classList.add('activo');
        aplicarFiltrosArreglos();
    }

    function filtrarTamanoArreglos(btn, tam) {
        tamanoArreglosActivo = tam;
        document.querySelectorAll('#panel-arreglos-tamano .btn-filtro').forEach(b => b.classList.remove('activo'));
        btn.classList.add('activo');
        aplicarFiltrosArreglos();
    }

    let precioArreglosActivo = 'todos'; // precio exacto seleccionado

    function cambiarTipoPrecioArreglos(tipo) {
        tipoPrecioArreglos = tipo;
        document.getElementById('btn-arreglos-precio-original').classList.toggle('activo', tipo === 'original');
        document.getElementById('btn-arreglos-precio-bazar').classList.toggle('activo', tipo === 'bazar');
        // Resetear selección de precio al cambiar tipo
        precioArreglosActivo = 'todos';
        document.querySelectorAll('#lista-precios-arreglos .btn-precio-velas').forEach(b => b.classList.remove('activo'));
        const btnTodos = document.querySelector('#lista-precios-arreglos .btn-precio-velas');
        if (btnTodos) btnTodos.classList.add('activo');
        aplicarFiltrosArreglos();
    }

    function filtrarPrecioArreglos(btn, precio) {
        precioArreglosActivo = precio;
        document.querySelectorAll('#lista-precios-arreglos .btn-precio-velas').forEach(b => b.classList.remove('activo'));
        btn.classList.add('activo');

        // Si el modo activo es "Mostrar Todo", filtrar por precio sobre TODOS los tipos
        var btnModoActivo = document.querySelector('.btn-modo-velas.activo');
        if (!btnModoActivo || btnModoActivo.id === 'btnModoTodosProductos') {
            aplicarFiltroPrecioSobreTodo(precio, tipoPrecioArreglos);
        } else {
            aplicarFiltrosArreglos();
        }
        if (typeof window.scrollToGrid === 'function') window.scrollToGrid();
    }

    // Filtra por precio exacto sobre TODOS los tipos sin restricción de categoría
    function aplicarFiltroPrecioSobreTodo(precio, tipoPrecio) {
        document.querySelectorAll('.card-dinamica').forEach(function(card) {
            if (tieneTipo(card, 'etiqueta')) {
                card.classList.add('oculto');
                return;
            }
            if (precio === 'todos') {
                card.classList.remove('oculto');
            } else {
                var precioNormal = String(parseInt(card.getAttribute('data-precio') || '0', 10));
                var precioBazar  = String(parseInt(card.getAttribute('data-precio-bazar') || '0', 10));
                var precioCard   = tipoPrecio === 'bazar'
                    ? (precioBazar !== '0' ? precioBazar : precioNormal)
                    : (precioNormal !== '0' ? precioNormal : precioBazar);
                card.classList.toggle('oculto', precioCard !== String(precio));
            }
        });
        if (typeof window.actualizarPaginacion === 'function') window.actualizarPaginacion();
    }

    function aplicarFiltrosArreglos() {
        document.querySelectorAll('.card-dinamica').forEach(card => {
            let visible = true;

            // Solo mostrar tarjetas que tengan tipo arreglo
            if (!tieneTipo(card, 'arreglo')) {
                card.classList.add('oculto');
                return;
            }

            // Filtro por forma (usa data-forma)
            if (modoFiltroArreglos === 'forma' && formaArreglosActiva !== 'todos') {
                const formaCard = (card.getAttribute('data-forma') || '').toLowerCase();
                visible = formaCard === formaArreglosActiva;
            }

            // Filtro por tamaño (usa data-tamano si existe, si no muestra todo)
            if (modoFiltroArreglos === 'tamano' && tamanoArreglosActivo !== 'todos') {
                const tamCard = (card.getAttribute('data-tamano') || '').toLowerCase();
                visible = tamCard === tamanoArreglosActivo;
            }

            // Filtro por precio exacto según tipo seleccionado — usa data-attributes directamente
            if (precioArreglosActivo !== 'todos') {
                const precioNormalCard = String(parseInt(card.getAttribute('data-precio') || '0', 10));
                const precioBazarCard  = String(parseInt(card.getAttribute('data-precio-bazar') || '0', 10));
                let precioCard;
                if (tipoPrecioArreglos === 'bazar') {
                    precioCard = precioBazarCard !== '0' ? precioBazarCard : precioNormalCard;
                } else {
                    precioCard = precioNormalCard !== '0' ? precioNormalCard : precioBazarCard;
                }
                if (precioCard !== precioArreglosActivo) visible = false;
            }

            card.classList.toggle('oculto', !visible);
        });
        if (typeof window.actualizarPaginacion === 'function') window.actualizarPaginacion();
    }

    // Exponer funciones de filtros al scope global
    window.filtrarPrecioArreglos        = filtrarPrecioArreglos;
    window.aplicarFiltrosArreglos       = aplicarFiltrosArreglos;
    window.cambiarTipoPrecioArreglos    = cambiarTipoPrecioArreglos;
    window.cambiarModoFiltroArreglos    = cambiarModoFiltroArreglos;
    window.filtrarFormaArreglos         = filtrarFormaArreglos;
    window.filtrarTamanoArreglos        = filtrarTamanoArreglos;
    window.aplicarFiltrosUnificados     = aplicarFiltrosUnificados;
    window.filtrarPorNombreUnificado    = filtrarPorNombreUnificado;
    window.filtrarPorNombreUnificadoInmediato = filtrarPorNombreUnificadoInmediato;
    window.toggleDropdownFiltros        = toggleDropdownFiltros;
    window.toggleGrupoFiltro            = toggleGrupoFiltro;
    window.seleccionarTagFiltro         = seleccionarTagFiltro;
    function actualizarPrecio(val) {
        document.getElementById('txtPrecioMax').textContent = '$' + val + ' MXN';
        aplicarFiltrosTodos();
    }

    function filtrarPorNombreTodos(valor) {
        const btn = document.getElementById('btnLimpiarTodos');
        btn.classList.toggle('visible', valor.trim().length > 0);
        aplicarFiltrosTodos();
    }

    function limpiarBusquedaTodos() {
        document.getElementById('inputBusquedaTodos').value = '';
        document.getElementById('btnLimpiarTodos').classList.remove('visible');
        aplicarFiltrosTodos();
    }

    let tipoPrecioActual = 'original'; // 'original' | 'bazar'

    let precioExactoTodosActivo = 'todos'; // precio exacto seleccionado en panel "todos"

    function filtrarPrecioTodos(btn, precio) {
        precioExactoTodosActivo = precio;
        document.querySelectorAll('#lista-precios-todos .btn-precio-velas').forEach(b => b.classList.remove('activo'));
        btn.classList.add('activo');
        aplicarFiltrosPrecioExactoTodos();
        if (typeof window.scrollToGrid === 'function') window.scrollToGrid();
    }

    function aplicarFiltrosPrecioExactoTodos() {
        // Delegar siempre a aplicarFiltrosTodos para que se respeten TODOS los filtros activos
        // (forma, evento, nombre, slider) ademas del precio exacto
        aplicarFiltrosTodos();
    }

    function cambiarTipoPrecio(tipo) {
        tipoPrecioActual = tipo;
        document.getElementById('btn-precio-original').classList.toggle('activo', tipo === 'original');
        document.getElementById('btn-precio-bazar').classList.toggle('activo', tipo === 'bazar');
        // Actualizar etiqueta del slider según tipo
        const label = document.getElementById('labelTipoPrecio');
        if (label) label.textContent = tipo === 'bazar' ? 'Precio Mayoreo Máximo:' : 'Precio Máximo:';
        // Resetear selección de precio exacto al cambiar tipo
        precioExactoTodosActivo = 'todos';
        const btnTd = document.querySelector('#lista-precios-todos .btn-precio-velas');
        document.querySelectorAll('#lista-precios-todos .btn-precio-velas').forEach(b => b.classList.remove('activo'));
        if (btnTd) btnTd.classList.add('activo');
        aplicarFiltrosPrecioExactoTodos();
    }

    function aplicarFiltrosTodos() {
        const formaActiva  = document.querySelector('#filtro-formas .btn-filtro.activo')?.dataset.forma || 'todos';
        const eventoActivo = document.querySelector('#filtro-eventos .btn-filtro.activo')?.dataset.evento || 'todos';
        const _sliderEl = document.getElementById('filtroPrecio');
        const precioMax    = _sliderEl ? parseInt(_sliderEl.value) : 99999;
        const textoBusq    = (document.getElementById('inputBusquedaTodos').value || '').trim().toLowerCase();

        document.querySelectorAll('.card-dinamica').forEach(card => {
            const formaCard  = card.dataset.forma || '';
            const eventoCard = card.dataset.evento || '';
            const nombreCard = (card.getAttribute('data-nombre') || '').toLowerCase();

            // Seleccionar precio segun tipo activo
            let precioCard;
            if (tipoPrecioActual === 'bazar') {
                precioCard = parseInt(card.getAttribute('data-precio-bazar') || card.getAttribute('data-precio') || '0');
            } else {
                precioCard = parseInt(card.getAttribute('data-precio') || '0');
            }

            const okForma   = formaActiva  === 'todos' || formaCard  === formaActiva;
            const okEvento  = eventoActivo === 'todos' || eventoCard.split('|').map(function(e){ return e.trim(); }).includes(eventoActivo);
            const okNombre  = coincideNombre(nombreCard, textoBusq, card);

            // Si hay precio exacto activo (boton $15/$20/etc), tiene prioridad sobre el slider
            let okPrecio;
            if (precioExactoTodosActivo !== 'todos') {
                const precioNormalCard = String(parseInt(card.getAttribute('data-precio') || '0'));
                const precioBazarCard  = String(parseInt(card.getAttribute('data-precio-bazar') || '0'));
                if (tipoPrecioActual === 'bazar') {
                    // En modo mayoreo: primero bazar, si es 0 caer a precio normal
                    okPrecio = precioBazarCard !== '0'
                        ? precioBazarCard === String(precioExactoTodosActivo)
                        : precioNormalCard === String(precioExactoTodosActivo);
                } else {
                    // En modo original: primero precio normal, si es 0 caer a precio bazar
                    okPrecio = precioNormalCard !== '0'
                        ? precioNormalCard === String(precioExactoTodosActivo)
                        : precioBazarCard === String(precioExactoTodosActivo);
                }
            } else {
                okPrecio = precioCard <= precioMax;
            }

            card.classList.toggle('oculto', !(okForma && okEvento && okPrecio && okNombre));
        });
        if (typeof window.actualizarPaginacion === 'function') window.actualizarPaginacion();
    }

    // ===== SCROLL DE BARRA DE PRECIOS =====
    function scrollPrecios(id, px) {
        const el = document.getElementById(id);
        if (el) el.scrollBy({ left: px, behavior: 'smooth' });
    }

    // Exponer al scope global
    window.filtrarPrecioTodos  = filtrarPrecioTodos;
    window.cambiarTipoPrecio   = cambiarTipoPrecio;
    window.scrollPrecios       = scrollPrecios;

    // Inicializar listeners de filtros de botones (forma / evento)
    _ready(function() {
        document.querySelectorAll('#filtro-formas .btn-filtro').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('#filtro-formas .btn-filtro').forEach(b => b.classList.remove('activo'));
                btn.classList.add('activo');
                aplicarFiltrosTodos();
            });
        });
        document.querySelectorAll('#filtro-eventos .btn-filtro').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('#filtro-eventos .btn-filtro').forEach(b => b.classList.remove('activo'));
                btn.classList.add('activo');
                aplicarFiltrosTodos();
            });
        });
    });



// ═══ DRAWER ═══
function abrirDrawer() {
    document.getElementById('drawer').classList.add('activo');
    document.getElementById('drawerOverlay').classList.add('activo');
    actualizarEstadoSesionDrawer();
    if (!document.getElementById('drawerResultados').classList.contains('visible')) {
        mostrarSugerenciasDrawer();
    }
    // Empujar entrada al historial para que el botón "atrás" lo cierre
    history.pushState({ kukumitaModal: 'drawer' }, '');
}
function cerrarDrawer() {
    var drawer = document.getElementById('drawer');
    if (!drawer || !drawer.classList.contains('activo')) return;
    drawer.classList.remove('activo');
    document.getElementById('drawerOverlay').classList.remove('activo');
    // Si el estado actual es el del drawer, regresamos en el historial
    if (history.state && history.state.kukumitaModal === 'drawer') {
        history.replaceState(null, '');
    }
}
function toggleSubpanelDrawer(id) {
    document.getElementById(id).classList.toggle('visible');
    const tog = document.getElementById('toggleOscuroDrawer');
    if (tog) tog.classList.toggle('activo', document.body.classList.contains('modo-oscuro'));
}

// ═══ SESIÓN SIMULADA (conectar con Firebase cuando esté listo) ═══
function estaEnSesion() {
    return localStorage.getItem('velas-sesion-activa') === '1';
}

function actualizarEstadoSesionDrawer() {
    const conSesion = estaEnSesion();
    document.getElementById('drawerZonaSesion').classList.toggle('visible', !conSesion);
    document.getElementById('drawerPerfilBloque').style.display = conSesion ? 'flex' : 'none';
    if (conSesion) {
        const foto = localStorage.getItem('velas-foto-perfil');
        if (foto) document.getElementById('drawerAvatar').src = foto;
        const nombre = localStorage.getItem('velas-nombre-usuario') || 'Mi cuenta';
        document.getElementById('drawerNombreUsuario').textContent = nombre;
    }
}

function cerrarSesion() {
    localStorage.removeItem('velas-sesion-activa');
    localStorage.removeItem('velas-foto-perfil');
    localStorage.removeItem('velas-nombre-usuario');
    cerrarPantallaPerfil();
    actualizarEstadoSesionDrawer();
}

// ═══ PANTALLA PERFIL COMPLETA ═══
function abrirPantallaPerfil() {
    const foto = localStorage.getItem('velas-foto-perfil');
    if (foto) document.getElementById('pantallaAvatar').src = foto;
    document.getElementById('pantallaUsuarioNombre').textContent =
        localStorage.getItem('velas-nombre-usuario') || 'Mi cuenta';
    document.getElementById('pantallaPerfil').classList.add('activo');
    _bloquearScrollBody();
    _modalActivo = 'perfil';
    history.pushState({ kukumitaModal: 'perfil' }, '');
}

// ─── SISTEMA CENTRALIZADO DE MODALES CON HISTORIAL ───
// Registra qué modal está abierto para que el botón "atrás" lo cierre
var _modalActivo = null; // nombre del modal activo

function _abrirModalConHistorial(nombre, abrirFn) {
    // Si ya hay un modal abierto, no apilamos otro pushState
    if (!_modalActivo) {
        history.pushState({ kukumitaModal: nombre }, '');
    }
    _modalActivo = nombre;
    _bloquearScrollBody();
    abrirFn();
}

function _cerrarModalConHistorial(cerrarFn) {
    _modalActivo = null;
    _desbloquearScrollBody();
    cerrarFn();
    // Si el estado del historial fue empujado por este modal, retrocedemos
    if (history.state && history.state.kukumitaModal) {
        history.replaceState(null, '');
    }
}

// Escucha el botón "atrás" del dispositivo
window.addEventListener('popstate', function(e) {
    // Modal de recorte de imagen — se abre encima de todo lo demás (admin,
    // editar producto, etc.), así que debe revisarse antes que cualquier otro.
    var overlayRecorte = document.getElementById('overlayRecorteImagen');
    if (overlayRecorte && overlayRecorte.style.display && overlayRecorte.style.display !== 'none') {
        overlayRecorte.style.display = 'none';
        _desbloquearScrollBody();
        _recorteModalOnGuardar = null;
        return;
    }
    // Modal de cantidad — debe revisarse primero
    var modalCantidad = document.getElementById('modalCantidad');
    if (modalCantidad && modalCantidad.classList.contains('abierto')) {
        modalCantidad.classList.remove('abierto');
        _desbloquearScrollBody();
        _modalActivo = null;
        _mcCardActual = null;
        return;
    }
    // Pantalla Editar Producto (se abre encima de Admin Productos: debe revisarse antes)
    var pantallaEditarProd = document.getElementById('pantallaEditarProducto');
    if (pantallaEditarProd && pantallaEditarProd.classList.contains('activo')) {
        pantallaEditarProd.classList.remove('activo');
        _desbloquearScrollBody();
        var pAdminDebajoEditar = document.getElementById('pantallaAdminProductos');
        _modalActivo = (pAdminDebajoEditar && pAdminDebajoEditar.classList.contains('activo')) ? 'adminProductos' : null;
        return;
    }
    // Pantalla Admin Productos / Agregar producto (se abre encima de Mi Perfil: debe revisarse antes)
    var pantallaAdminProd = document.getElementById('pantallaAdminProductos');
    if (pantallaAdminProd && pantallaAdminProd.classList.contains('activo')) {
        pantallaAdminProd.classList.remove('activo');
        _desbloquearScrollBody();
        var pPerfilDebajoAdmin = document.getElementById('pantallaPerfil');
        _modalActivo = (pPerfilDebajoAdmin && pPerfilDebajoAdmin.classList.contains('activo')) ? 'perfil' : null;
        return;
    }
    // Drawer lateral
    var drawer = document.getElementById('drawer');
    if (drawer && drawer.classList.contains('activo')) {
        drawer.classList.remove('activo');
        document.getElementById('drawerOverlay').classList.remove('activo');
        return;
    }
    // Pantalla Perfil
    var pantallaPerfil = document.getElementById('pantallaPerfil');
    if (pantallaPerfil && pantallaPerfil.classList.contains('activo')) {
        pantallaPerfil.classList.remove('activo');
        _desbloquearScrollBody();
        _modalActivo = null;
        return;
    }
    // Pantalla Carrito
    var pantallaCarrito = document.getElementById('pantallaCarrito');
    if (pantallaCarrito && pantallaCarrito.classList.contains('activa')) {
        pantallaCarrito.classList.remove('activa');
        _desbloquearScrollBody();
        _modalActivo = null;
        // Restaurar burbuja al cerrar con botón atrás
        var burbujaBack = document.getElementById('burbujaCarrito');
        if (burbujaBack) { burbujaBack.style.removeProperty('display'); }
        actualizarBurbuja();
        return;
    }
    // Pantalla Favoritos
    var pantallaFavoritos = document.getElementById('pantallaFavoritos');
    if (pantallaFavoritos && pantallaFavoritos.classList.contains('activa')) {
        pantallaFavoritos.classList.remove('activa');
        _desbloquearScrollBody();
        _modalActivo = null;
        return;
    }
    // Modal de producto (ya tenía su propio manejo, lo respetamos)
    var modalProd = document.getElementById('modalProducto');
    if (modalProd && modalProd.classList.contains('abierto')) {
        modalProd.classList.remove('abierto');
        _desbloquearScrollBody();
        _modalActivo = null;
        return;
    }
    // Modal Tienda
    var modalTienda = document.getElementById('modalTienda');
    if (modalTienda && modalTienda.classList.contains('abierto')) {
        modalTienda.classList.remove('abierto');
        _desbloquearScrollBody();
        _modalActivo = null;
        return;
    }
    // Modal Uber
    var modalUber = document.getElementById('modalUber');
    if (modalUber && modalUber.classList.contains('abierto')) {
        modalUber.classList.remove('abierto');
        _desbloquearScrollBody();
        _modalActivo = null;
        return;
    }
    // Modal Bazar
    var modalBazar = document.getElementById('modalBazar');
    if (modalBazar && (modalBazar.style.display === 'flex' || modalBazar.classList.contains('abierto'))) {
        if (typeof cerrarModalBazar === 'function') cerrarModalBazar();
        _modalActivo = null;
        return;
    }
    // Modal QR
    var modalQR = document.getElementById('modalQR');
    if (modalQR && modalQR.classList.contains('abierto')) {
        modalQR.classList.remove('abierto');
        _modalActivo = null;
        return;
    }
    // Modal Info Etiqueta
    var modalEtiq = document.getElementById('modalInfoEtiqueta');
    if (modalEtiq && modalEtiq.classList.contains('abierto')) {
        modalEtiq.classList.remove('abierto');
        _desbloquearScrollBody();
        _modalActivo = null;
        return;
    }
});

// ─── MODAL UBER ENVÍOS ───
function abrirModalUber() {
    history.pushState({ kukumitaModal: 'uber' }, '');
    _modalActivo = 'uber';
    document.getElementById('modalUber').classList.add('abierto');
    _bloquearScrollBody();
}
function cerrarModalUber() {
    document.getElementById('modalUber').classList.remove('abierto');
    _desbloquearScrollBody();
    _modalActivo = null;
    if (history.state && history.state.kukumitaModal === 'uber') {
        history.replaceState(null, '');
    }
}

// ─── MODAL BÚSCANOS EN TIENDA ───
function abrirModalTienda() {
    history.pushState({ kukumitaModal: 'tienda' }, '');
    _modalActivo = 'tienda';
    document.getElementById('modalTienda').classList.add('abierto');
    _bloquearScrollBody();
}
function cerrarModalTienda() {
    document.getElementById('modalTienda').classList.remove('abierto');
    _desbloquearScrollBody();
    _modalActivo = null;
    if (history.state && history.state.kukumitaModal === 'tienda') {
        history.replaceState(null, '');
    }
}

// ─── COMPARTIR PÁGINA (QR + copiar link) ───
var URL_PAGINA_COMPARTIR = CONFIG.URL_SITIO;
// El código QR lleva «?origen=qr»: así la página sabe que la persona llegó escaneándolo y le abre primero «Compartir página».
// (El botón «Copiar link» sigue copiando el link normal, sin el parámetro.)
var URL_QR_PAGINA = URL_PAGINA_COMPARTIR + '/?origen=qr';
function abrirModalQR() {
    document.getElementById('modalQR').classList.add('abierto');
    generarQR(URL_QR_PAGINA);
}
function cerrarModalQR() {
    document.getElementById('modalQR').classList.remove('abierto');
}
_ready(function() {
    document.getElementById('modalQR').addEventListener('click', function(e) {
        if (e.target === this) cerrarModalQR();
    });
});

// Llegó escaneando el QR (?origen=qr): lo primero que se abre es «Compartir página».
_ready(function() {
    var q = new URLSearchParams(window.location.search);
    if (q.get('origen') !== 'qr') return;
    // Se quita el parámetro de la barra de direcciones: si recarga o comparte ese link, ya no se vuelve a abrir solo
    try {
        q.delete('origen');
        var resto = q.toString();
        history.replaceState(history.state, '', window.location.pathname + (resto ? '?' + resto : '') + window.location.hash);
    } catch (e) { }
    setTimeout(abrirModalQR, 500);
});

function generarQR(texto) {
    const canvas = document.getElementById('qrCanvas');
    const ctx = canvas.getContext('2d');
    const size = 220;
    canvas.width = size;
    canvas.height = size;

    if (window.QRious) {
        new QRious({ element: canvas, value: texto, size: size, backgroundAlpha: 1, foreground: '#362a22', background: '#fff', level: 'H' });
        return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrious/4.0.2/qrious.min.js';
    script.onload = () => {
        new QRious({ element: canvas, value: texto, size: size, backgroundAlpha: 1, foreground: '#362a22', background: '#fff', level: 'H' });
    };
    script.onerror = () => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(texto);
        img.onload = () => { ctx.fillStyle = '#fff'; ctx.fillRect(0,0,size,size); ctx.drawImage(img, 0, 0, size, size); };
    };
    document.head.appendChild(script);
}

// ─── COPIAR URL ───
async function copiarURL() {
    const url = URL_PAGINA_COMPARTIR;
    const etiqueta = document.getElementById('btnCopiarTexto');
    try {
        await navigator.clipboard.writeText(url);
    } catch (e) {
        const temp = document.createElement('textarea');
        temp.value = url;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
    }
    if (etiqueta) {
        etiqueta.textContent = '\u00a1Link copiado!';
        setTimeout(function() { etiqueta.textContent = 'Copiar link de la p\u00e1gina'; }, 2000);
    }
    mostrarToast('\ud83d\udd17 Link copiado al portapapeles');
}
function cerrarPantallaPerfil() {
    document.getElementById('pantallaPerfil').classList.remove('activo');
    _desbloquearScrollBody();
    if (history.state && history.state.kukumitaModal === 'perfil') {
        history.replaceState(null, '');
    }
}

// ═══ FOTO DE PERFIL ═══
function elegirFotoGaleria() {
    document.getElementById('inputFotoPerfil').click();
}
function aplicarFotoPerfil(event) {
    const archivo = event.target.files[0];
    if (!archivo) return;
    const user = (typeof auth !== 'undefined') ? auth.currentUser : null;

    // Vista previa inmediata mientras sube
    const reader = new FileReader();
    reader.onload = e => {
        const src = e.target.result;
        const avatarDrawer = document.getElementById('drawerAvatar');
        const avatarPantalla = document.getElementById('pantallaAvatar');
        if (avatarDrawer) avatarDrawer.src = src;
        if (avatarPantalla) avatarPantalla.src = src;
        localStorage.setItem('velas-foto-perfil', src); // fallback local
    };
    reader.readAsDataURL(archivo);

    // Subir a Firebase Storage si hay sesión
    if (user && typeof firebase !== 'undefined' && firebase.storage) {
        mostrarToast('⏳ Subiendo foto…');
        const storage = firebase.storage();
        const ref = storage.ref('fotos-perfil/' + user.uid + '/avatar.jpg');
        ref.put(archivo).then(function() {
            return ref.getDownloadURL();
        }).then(function(url) {
            return user.updateProfile({ photoURL: url }).then(function() {
                localStorage.setItem('velas-foto-perfil', url);
                const avatarDrawer = document.getElementById('drawerAvatar');
                const avatarPantalla = document.getElementById('pantallaAvatar');
                if (avatarDrawer) avatarDrawer.src = url;
                if (avatarPantalla) avatarPantalla.src = url;
                mostrarToast('✅ Foto de perfil actualizada');
            });
        }).catch(function(err) {
            console.error('Error subiendo foto:', err);
            mostrarToast('⚠️ Foto guardada solo en este dispositivo');
        });
    } else {
        mostrarToast('✅ Foto actualizada en este dispositivo');
    }
}

_ready(function() {
    actualizarEstadoSesionDrawer();
});

// Swipe desde borde izquierdo para abrir
(function() {
    var startX = 0, startY = 0, tocandoBorde = false;
    document.addEventListener('touchstart', function(e) {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        tocandoBorde = startX < 24;
    }, { passive: true });
    document.addEventListener('touchend', function(e) {
        if (!tocandoBorde) return;
        var dx = e.changedTouches[0].clientX - startX;
        var dy = Math.abs(e.changedTouches[0].clientY - startY);
        if (dx > 50 && dy < 60) abrirDrawer();
    }, { passive: true });
})();

// ═══ BÚSQUEDA EN DRAWER ═══
function obtenerProductosDrawer() {
    return Array.from(document.querySelectorAll('#gridProductos .card-dinamica')).map(function(card) {
        return {
            nombre: card.getAttribute('data-nombre') || '',
            precio: card.getAttribute('data-precio') || '',
            desde: card.getAttribute('data-modo-precio') === 'revisar',
            img: (card.querySelector('.img-contenedor-dinamico img') || {}).src || '',
            card: card
        };
    });
}
function mostrarSugerenciasDrawer() {
    var prods = obtenerProductosDrawer().slice(0, 3);
    renderizarResultadosDrawer(prods, 'Productos destacados');
}
function _normDrawer(str) {
    return (str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// Sinónimos para la búsqueda del drawer (misma tabla que coincideNombre)
var _SINONIMOS_DRAWER = [
    ['tazon','tason','tazones','tasones','bowl','tazón','tasón'],
    ['virgen','virjen','birgen','birjen','virgin'],
    ['elefante','elefantes'],
    ['arreglo','arreglos'],
    ['vela','velas'],
    ['figura','figuras'],
    ['flores','flor'],
    ['maceta','macetas'],
    ['base','bases'],
    ['porta-velas','portavelas','porta velas','portavela','porta vela','candelero','candeleros'],
    ['religioso','religiosa','religiosos','religiosas'],
    ['cirio','cirios'],
];
function _expandirDrawer(palabra) {
    for (var i = 0; i < _SINONIMOS_DRAWER.length; i++) {
        if (_SINONIMOS_DRAWER[i].indexOf(palabra) !== -1) return _SINONIMOS_DRAWER[i];
    }
    return [palabra];
}
function _coincideDrawer(nombre, query, card) {
    var texto = _normDrawer(nombre);
    if (card) {
        texto += ' ' + _normDrawer(card.getAttribute('data-tipos') || '');
    }
    var palabras = _normDrawer(query).split(/\s+/).filter(function(p){ return p.length >= 2; });
    if (!palabras.length) return true;
    return palabras.every(function(p) {
        return _expandirDrawer(p).some(function(v){ return texto.includes(v); });
    });
}

function ejecutarBusquedaDrawer() {
    var rawQuery = document.getElementById('drawerInputBusqueda').value.trim();
    var query    = rawQuery.toLowerCase();
    if (!query) { mostrarSugerenciasDrawer(); return; }

    // Mostrar TODOS los resultados en el catálogo principal:
    // 1. Cerrar drawer
    cerrarDrawer();
    // 2. Cambiar a modo "mostrar todo" para que no haya filtro de tipo
    if (typeof window.cambiarModoVelas === 'function') window.cambiarModoVelas('mostrar_todo');
    // 3. Filtrar todas las cards por query (con acento y sinónimos)
    var cards = document.querySelectorAll('#gridProductos .card-dinamica');
    var total = 0;
    cards.forEach(function(card) {
        var nombre = card.getAttribute('data-nombre') || '';
        var match  = _coincideDrawer(nombre, query, card);
        card.classList.toggle('oculto', !match);
        card.classList.remove('paginacion-oculto');
        if (match) total++;
    });
    // 4. Repaginar
    if (typeof window.actualizarPaginacion === 'function') window.actualizarPaginacion();
    // 5. Scroll al catálogo (solo si fue acción del usuario, no carga inicial)
    if (window._cargaInicialCompletada) {
        var grid = document.getElementById('gridProductos');
        if (grid) setTimeout(function(){ grid.scrollIntoView({ behavior:'smooth', block:'start' }); }, 100);
    }
    // 6. Toast informativo
    if (typeof mostrarToast === 'function') {
        mostrarToast(total > 0
            ? '🔍 ' + total + ' resultado' + (total !== 1 ? 's' : '') + ' para "' + rawQuery + '"'
            : '😕 Sin resultados para "' + rawQuery + '"');
    }
}
function renderizarResultadosDrawer(lista, titulo) {
    var cont = document.getElementById('drawerResultados');
    var listaEl = document.getElementById('drawerListaResultados');
    var sinRes = document.getElementById('drawerSinResultados');
    var tituloEl = document.getElementById('drawerRecTitulo');
    cont.classList.add('visible');
    tituloEl.textContent = titulo;
    listaEl.innerHTML = '';
    sinRes.style.display = 'none';
    if (lista.length === 0) { sinRes.style.display = 'block'; return; }
    lista.slice(0, 4).forEach(function(p) {
        var item = document.createElement('div');
        item.className = 'drawer-rec-item';
        item.innerHTML = '<img class="drawer-rec-img" src="' + p.img + '" alt="' + p.nombre + '" onerror="this.style.background=\'#eee\'">'
            + '<div class="drawer-rec-info"><p class="drawer-rec-nombre">' + p.nombre + '</p>'
            + '<p class="drawer-rec-precio">' + (p.desde ? 'Desde ' : '') + '$' + p.precio + ' MXN</p></div>'
            + '<span style="color:#bbb;">›</span>';
        item.onclick = function() {
            cerrarDrawer();
            p.card.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(function() {
                var btn = p.card.querySelector('button');
                if (btn) btn.click();
            }, 400);
        };
        listaEl.appendChild(item);
    });
}





// ═══════════════════════════════════════════
//  FIREBASE CONFIGURACIÓN
// ═══════════════════════════════════════════
// Los datos del proyecto Firebase están en config.js (CONFIG.FIREBASE)
const firebaseConfig = CONFIG.FIREBASE;

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const providerGoogle = new firebase.auth.GoogleAuthProvider();

// ─── TOAST ───
function mostrarToast(msg) {
    const t = document.getElementById('toastNotif');
    t.textContent = msg;
    t.classList.add('visible');
    setTimeout(() => t.classList.remove('visible'), 2800);
}

// ─── MODAL GOOGLE ───
function abrirModalGoogle() {
    document.getElementById('modalGoogleAuth').classList.add('abierto');
}
function cerrarModalGoogle() {
    document.getElementById('modalGoogleAuth').classList.remove('abierto');
}

// ─── INICIAR SESIÓN CON GOOGLE ───
async function iniciarSesionGoogle() {
    try {
        const result = await auth.signInWithPopup(providerGoogle);
        cerrarModalGoogle();
        cerrarDrawer();
    } catch (e) {
        console.error('[Auth Error]', e.code, e.message);

        // Popup bloqueado o cerrado por el usuario → intentar con redirect
        if (
            e.code === 'auth/popup-blocked' ||
            e.code === 'auth/popup-closed-by-user' ||
            e.code === 'auth/cancelled-popup-request'
        ) {
            try {
                mostrarToast('⏳ Redirigiendo para iniciar sesión…');
                await auth.signInWithRedirect(providerGoogle);
                // La página se recargará; el resultado se maneja en getRedirectResult abajo
            } catch (e2) {
                console.error('[Redirect fallback error]', e2.code, e2.message);
                mostrarToast('No se pudo iniciar sesión. Intenta de nuevo.');
            }
            return;
        }

        // Dominio no autorizado en Firebase Console
        if (e.code === 'auth/unauthorized-domain') {
            mostrarToast('❌ Dominio no autorizado. Avisa al administrador.');
            console.warn('Agrega este dominio en Firebase Console → Authentication → Settings → Authorized domains:', window.location.hostname);
            return;
        }

        // Proveedor Google no habilitado
        if (e.code === 'auth/operation-not-allowed') {
            mostrarToast('❌ Inicio con Google no habilitado. Avisa al administrador.');
            console.warn('Habilita el proveedor Google en Firebase Console → Authentication → Sign-in method.');
            return;
        }

        // Red o configuración de Firebase incorrecta
        if (e.code === 'auth/network-request-failed') {
            mostrarToast('Sin conexión. Revisa tu internet e intenta de nuevo.');
            return;
        }

        // Cualquier otro error: mostrar código para facilitar el diagnóstico
        mostrarToast('Error al iniciar sesión (' + (e.code || 'desconocido') + ')');
    }
}

// ─── MANEJAR RESULTADO DE REDIRECT (para móvil / Safari) ───
auth.getRedirectResult().then(result => {
    if (result && result.user) {
        cerrarModalGoogle();
        if (typeof cerrarDrawer === 'function') cerrarDrawer();
    }
}).catch(e => {
    if (e.code && e.code !== 'auth/no-auth-event') {
        console.error('[Redirect result error]', e.code, e.message);
        mostrarToast('Error al completar el inicio de sesión (' + e.code + ')');
    }
});

// ─── CERRAR SESIÓN (override del anterior) ───
function cerrarSesion() {
    auth.signOut().then(() => {
        cerrarPantallaPerfil();
        mostrarToast('Sesión cerrada');
    });
}

// ─── ESCUCHAR CAMBIOS DE SESIÓN ───
auth.onAuthStateChanged(user => {
    if (user) {
        // Guardar datos en localStorage como cache visual
        localStorage.setItem('velas-sesion-activa', '1');
        if (user.photoURL) localStorage.setItem('velas-foto-perfil', user.photoURL);
        localStorage.setItem('velas-nombre-usuario', user.displayName || 'Mi cuenta');
        localStorage.setItem('velas-email-usuario', user.email || '');
        localStorage.setItem('velas-proveedor', user.providerData[0]?.providerId || '');
    } else {
        localStorage.removeItem('velas-sesion-activa');
        localStorage.removeItem('velas-foto-perfil');
        localStorage.removeItem('velas-nombre-usuario');
        localStorage.removeItem('velas-email-usuario');
        localStorage.removeItem('velas-proveedor');
        var btnAdminSalir = document.getElementById('btnAdminProductos');
        if (btnAdminSalir) btnAdminSalir.style.display = 'none';
    }
    actualizarEstadoSesionDrawer();
    actualizarPantallaPerfil();
});

// ─── ACTUALIZAR PANTALLA PERFIL CON DATOS REALES ───
function actualizarPantallaPerfil() {
    const user = auth.currentUser;
    if (!user) return;

    const foto = user.photoURL || '';
    const nombre = user.displayName || 'Mi cuenta';
    const email = user.email || '';
    const esGoogle = user.providerData.some(p => p.providerId === 'google.com');

    const avatarEl = document.getElementById('pantallaAvatar');
    const nombreEl = document.getElementById('pantallaUsuarioNombre');
    const subNombre = document.getElementById('subNombreActual');
    const subContrasena = document.getElementById('subContrasenaInfo');
    const btnContrasena = document.getElementById('btnContrasena');

    if (avatarEl && foto) avatarEl.src = foto;
    if (nombreEl) nombreEl.textContent = nombre;
    if (subNombre) subNombre.textContent = nombre + (email ? '  ·  ' + email : '');

    if (esGoogle) {
        if (subContrasena) subContrasena.textContent = 'Cuenta Google — sin contraseña local';
        if (btnContrasena) {
            btnContrasena.querySelector('div').innerHTML =
                'Contraseña <span class="op-sub">Cuenta Google — sin contraseña local</span>';
            btnContrasena.style.opacity = '0.5';
            btnContrasena.style.cursor = 'default';
            btnContrasena.onclick = () => mostrarToast('Tu cuenta usa Google. No necesitas contraseña.');
        }
    } else {
        if (btnContrasena) btnContrasena.onclick = gestionarContrasena;
    }
}

// ─── CAMBIAR NOMBRE DE USUARIO ───
function cambiarNombreUsuario() {
    var panel = document.getElementById('panelEditarNombre');
    if (!panel) return;
    var abierto = panel.classList.toggle('abierto');
    if (abierto) {
        var user = auth.currentUser;
        var input = document.getElementById('inputNuevoNombre');
        if (input && user) input.value = user.displayName || '';
        if (input) setTimeout(function(){ input.focus(); input.select(); }, 50);
    }
}

async function guardarNuevoNombre() {
    const user = auth.currentUser;
    if (!user) return;
    const input = document.getElementById('inputNuevoNombre');
    const nuevoNombre = input ? input.value.trim() : '';
    if (!nuevoNombre) { mostrarToast('Escribe un nombre válido'); return; }
    try {
        await user.updateProfile({ displayName: nuevoNombre });
        localStorage.setItem('velas-nombre-usuario', nuevoNombre);
        document.getElementById('pantallaUsuarioNombre').textContent = nuevoNombre;
        document.getElementById('drawerNombreUsuario').textContent = nuevoNombre;
        const subNombre = document.getElementById('subNombreActual');
        if (subNombre) subNombre.textContent = nuevoNombre + '  ·  ' + (user.email || '');
        document.getElementById('panelEditarNombre').classList.remove('abierto');
        mostrarToast('✅ Nombre actualizado');
    } catch (e) {
        mostrarToast('Error al actualizar el nombre');
    }
}

// ─── GESTIONAR CONTRASEÑA ───
async function gestionarContrasena() {
    const user = auth.currentUser;
    if (!user) return;
    const esGoogle = user.providerData.some(p => p.providerId === 'google.com');
    if (esGoogle) {
        mostrarToast('Tu cuenta usa Google. No necesitas contraseña.');
        return;
    }
    // Enviar email de restablecimiento
    const confirmado = confirm('¿Enviar un correo para restablecer tu contraseña a ' + user.email + '?');
    if (!confirmado) return;
    try {
        await auth.sendPasswordResetEmail(user.email);
        mostrarToast('📧 Correo enviado a ' + user.email);
    } catch (e) {
        mostrarToast('Error al enviar el correo');
    }
}

// ─── FOTO DE PERFIL (override con Firebase Storage si se desea) ───
function aplicarFotoPerfil(event) {
    const archivo = event.target.files[0];
    if (!archivo) return;
    const user = (typeof auth !== 'undefined') ? auth.currentUser : null;

    // Vista previa inmediata
    const reader = new FileReader();
    reader.onload = e => {
        const src = e.target.result;
        const avatarDrawer = document.getElementById('drawerAvatar');
        const avatarPantalla = document.getElementById('pantallaAvatar');
        if (avatarDrawer) avatarDrawer.src = src;
        if (avatarPantalla) avatarPantalla.src = src;
        localStorage.setItem('velas-foto-perfil', src);
    };
    reader.readAsDataURL(archivo);

    // Subir a Firebase Storage si hay sesión
    if (user && typeof firebase !== 'undefined' && firebase.storage) {
        mostrarToast('⏳ Subiendo foto…');
        const storage = firebase.storage();
        const ref = storage.ref('fotos-perfil/' + user.uid + '/avatar.jpg');
        ref.put(archivo).then(function() {
            return ref.getDownloadURL();
        }).then(function(url) {
            return user.updateProfile({ photoURL: url }).then(function() {
                localStorage.setItem('velas-foto-perfil', url);
                const avatarDrawer = document.getElementById('drawerAvatar');
                const avatarPantalla = document.getElementById('pantallaAvatar');
                if (avatarDrawer) avatarDrawer.src = url;
                if (avatarPantalla) avatarPantalla.src = url;
                mostrarToast('✅ Foto de perfil actualizada');
            });
        }).catch(function(err) {
            console.error('Error subiendo foto:', err);
            mostrarToast('⚠️ Foto guardada solo en este dispositivo');
        });
    } else {
        mostrarToast('✅ Foto actualizada en este dispositivo');
    }
}

// ─── BLOQUEO ROBUSTO DE SCROLL DE FONDO (iOS Safari necesita más que overflow:hidden) ───
// En iOS, "overflow:hidden" en el body no siempre evita que el gesto de
// arrastrar en un panel fixed "se filtre" y mueva la página de fondo
// (invisible detrás del panel). La técnica que sí funciona en todos los
// navegadores es fijar el body en su posición con position:fixed.
var _scrollYGuardado = 0;
var _bloqueosScrollActivos = 0; // contador: soporta paneles anidados (perfil + admin productos)

function _bloquearScrollBody() {
    if (_bloqueosScrollActivos === 0) {
        _scrollYGuardado = window.scrollY || document.documentElement.scrollTop || 0;
        document.body.style.top = '-' + _scrollYGuardado + 'px';
        document.body.classList.add('scroll-bloqueado');
        document.documentElement.classList.add('scroll-bloqueado');
    }
    _bloqueosScrollActivos++;
}

function _desbloquearScrollBody() {
    _bloqueosScrollActivos = Math.max(0, _bloqueosScrollActivos - 1);
    // Red de seguridad: además de fiarnos del contador, comprobamos en el DOM
    // si realmente sigue habiendo alguna pantalla o modal abierto. Si el
    // contador quedara desincronizado (por ejemplo, por un cierre que no pasó
    // por _desbloquearScrollBody el número correcto de veces), esto evita que
    // el scroll quede bloqueado "fantasma" hasta recargar la página.
    if (_bloqueosScrollActivos === 0 || !_hayPantallaOModalAbierto()) {
        _bloqueosScrollActivos = 0;
        document.body.classList.remove('scroll-bloqueado');
        document.documentElement.classList.remove('scroll-bloqueado');
        document.body.style.top = '';
        window.scrollTo(0, _scrollYGuardado);
    }
}

// Comprueba en el DOM (no en contadores) si alguna pantalla completa o modal
// sigue realmente abierto. Se usa como red de seguridad para nunca dejar el
// scroll bloqueado quando ya no hay nada abierto que lo justifique.
function _hayPantallaOModalAbierto() {
    var pantallasConClaseActivo = ['pantallaPerfil', 'pantallaAdminProductos', 'pantallaEditarProducto', 'pantallaVideoProducto'];
    for (var i = 0; i < pantallasConClaseActivo.length; i++) {
        var el = document.getElementById(pantallasConClaseActivo[i]);
        if (el && el.classList.contains('activo')) return true;
    }
    var pantallasConClaseActiva = ['pantallaCarrito', 'pantallaFavoritos'];
    for (var j = 0; j < pantallasConClaseActiva.length; j++) {
        var el2 = document.getElementById(pantallasConClaseActiva[j]);
        if (el2 && el2.classList.contains('activa')) return true;
    }
    var modalesConClaseAbierto = ['modalCantidad', 'modalProducto', 'modalTienda', 'modalUber', 'modalQR', 'modalInfoEtiqueta'];
    for (var k = 0; k < modalesConClaseAbierto.length; k++) {
        var el3 = document.getElementById(modalesConClaseAbierto[k]);
        if (el3 && el3.classList.contains('abierto')) return true;
    }
    var drawerEl = document.getElementById('drawer');
    if (drawerEl && drawerEl.classList.contains('activo')) return true;
    var overlayRecorte = document.getElementById('overlayRecorteImagen');
    if (overlayRecorte && overlayRecorte.style.display && overlayRecorte.style.display !== 'none') return true;
    var modalBazarEl = document.getElementById('modalBazar');
    if (modalBazarEl && (modalBazarEl.style.display === 'flex' || modalBazarEl.classList.contains('abierto'))) return true;
    var modalAdminBazarEl = document.getElementById('modalAdminBazar');
    if (modalAdminBazarEl && modalAdminBazarEl.style.display === 'flex') return true;
    var lightboxEl = document.getElementById('lightboxFB');
    if (lightboxEl && lightboxEl.style.display && lightboxEl.style.display !== 'none') return true;
    return false;
}

// ─── SCROLL INDEPENDIENTE PARA CADA PANTALLA COMPLETA ───
// Detecta cuál pantalla está abierta ahora mismo y devuelve el elemento
// que debe recibir el scroll (su "zona" real), no la página de fondo.
function _contenedorScrollActivo() {
    var el;
    el = document.getElementById('pantallaAdminProductos');
    if (el && el.classList.contains('activo')) return el.querySelector('.pantalla-perfil-body') || el;

    el = document.getElementById('pantallaPerfil');
    if (el && el.classList.contains('activo')) return el.querySelector('.pantalla-perfil-body') || el;

    el = document.getElementById('pantallaFavoritos');
    if (el && el.classList.contains('activa')) return el;

    el = document.getElementById('pantallaCarrito');
    if (el && el.classList.contains('activa')) return el;

    return null;
}

// Igual que el redirector que ya existía para el modal de producto (_redirigirScrollModal),
// pero global: cuando hay una pantalla completa abierta, cualquier rueda del mouse o
// gesto táctil que no ocurra dentro de su zona scrollable real se redirige ahí,
// en vez de dejar que se filtre y mueva la página del catálogo de fondo.
function _redirigirScrollGlobal(e) {
    var cont = _contenedorScrollActivo();
    if (!cont) {
        // Red de seguridad: si ninguna pantalla/modal está realmente abierta
        // pero el body quedó marcado como "scroll-bloqueado" (contador
        // desincronizado), lo liberamos aquí mismo, en el primer intento de
        // scroll, en vez de obligar a recargar la página.
        if (document.body.classList.contains('scroll-bloqueado') && !_hayPantallaOModalAbierto()) {
            _bloqueosScrollActivos = 0;
            document.body.classList.remove('scroll-bloqueado');
            document.documentElement.classList.remove('scroll-bloqueado');
            document.body.style.top = '';
        }
        return;
    }
    if (cont.contains(e.target)) return; // el evento ya va a la zona correcta
    if (e.target && e.target.closest && e.target.closest('.slp-overlay')) return;   // submenú «Agregar a la lista» (Revisar precios): tiene su propio scroll
    e.preventDefault();
    cont.scrollTop += e.deltaY;
}
document.addEventListener('wheel', _redirigirScrollGlobal, { passive: false });

var _ultimoTouchYGlobal = 0;
document.addEventListener('touchstart', function (e) {
    if (e.touches && e.touches.length) _ultimoTouchYGlobal = e.touches[0].clientY;
}, { passive: true });
document.addEventListener('touchmove', function (e) {
    var cont = _contenedorScrollActivo();
    if (!cont || cont.contains(e.target)) return;
    if (e.target && e.target.closest && e.target.closest('.slp-overlay')) return;   // submenú «Agregar a la lista»: tiene su propio scroll
    e.preventDefault();
    if (e.touches && e.touches.length) {
        var actual = e.touches[0].clientY;
        cont.scrollTop += (_ultimoTouchYGlobal - actual);
        _ultimoTouchYGlobal = actual;
    }
}, { passive: false });

// ─── ABRIR PANTALLA PERFIL (override con datos reales) ───
function abrirPantallaPerfil() {
    actualizarPantallaPerfil();
    // Fallback si Firebase aún no tiene usuario pero hay sesión guardada
    const foto = (auth.currentUser?.photoURL) || localStorage.getItem('velas-foto-perfil');
    const nombre = (auth.currentUser?.displayName) || localStorage.getItem('velas-nombre-usuario') || 'Mi cuenta';
    const avatarEl = document.getElementById('pantallaAvatar');
    const nombreEl = document.getElementById('pantallaUsuarioNombre');
    if (avatarEl && foto) avatarEl.src = foto;
    if (nombreEl) nombreEl.textContent = nombre;
    document.getElementById('pantallaPerfil').classList.add('activo');
    _bloquearScrollBody();
    _modalActivo = 'perfil';
    history.pushState({ kukumitaModal: 'perfil' }, '');
}




// ═══ ETIQUETA "VELA" EN TODAS LAS CARDS ═══
document.querySelectorAll('.card-dinamica').forEach(function(card) {
    card.setAttribute('data-tags', 'vela');
    const tagDivs = Array.from(card.querySelectorAll('div[style*="display: flex"][style*="gap: 5px"]')).filter(function(div) {
        return div.querySelectorAll('span[style*="background"]').length > 0 
            && div.querySelectorAll('.recuadro-item').length === 0;
    });
    tagDivs.forEach(function(div) { div.style.display = 'none'; });
});

// ═══ BÚSQUEDA EN DRAWER: wrapper legacy (ya no necesita caso especial, todo va al catálogo) ═══
// Se conserva por compatibilidad pero la función ejecutarBusquedaDrawer ya maneja todo.



// ===== PÍLDORAS (BIOGRAFÍA / OFERTAS / MÁS VENDIDOS) =====
var _pillBtns   = { biografia:'pillBiografia', productos:'pillProductos', ofertas:'pillProductos', masvendidos:'pillProductos' };
var _pillPanels = { biografia:'panelPillBiografia', productos:null, ofertas:'panelPillOfertas', masvendidos:'panelPillMasVendidos' };

function activarPill(cual) {
    // «Biografía» ya no existe como pestaña (se quitó la barra Biografía/Catálogo): cualquier valor guardado antes se trata como el catálogo
    if (cual === 'biografia') cual = 'productos';
    // Desactivar todos
    Object.values(_pillBtns).forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.classList.remove('activo');
    });
    // FIX: filtrar nulls para evitar getElementById(null) que rompe el script
    Object.values(_pillPanels).filter(Boolean).forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.classList.remove('activo');
    });

    // Activar el seleccionado
    var btnEl = document.getElementById(_pillBtns[cual]);
    if (btnEl) btnEl.classList.add('activo');
    var panelId = _pillPanels[cual];
    var panelEl = panelId ? document.getElementById(panelId) : null;
    if (panelEl) panelEl.classList.add('activo');

    // El catálogo SIEMPRE se ve. Ofertas y Más Vendidos abren su carrusel arriba del catálogo (no lo reemplazan).
    var catalogo = document.getElementById('zona-catalogo');
    if (catalogo) catalogo.style.display = 'block';

    if (cual === 'productos') {
        // Sin scroll automático al mostrar el panel de productos
    }
}

// Botones «Ofertas» y «Más Vendidos»: abren su carrusel arriba del catálogo y se desplaza hasta él; tocar el mismo botón otra vez lo cierra.
function togglePanelPill(cual) {
    var panel = document.getElementById(_pillPanels[cual]);
    var abierto = !!(panel && panel.classList.contains('activo'));
    activarPill(abierto ? 'productos' : cual);
    if (!abierto && panel) setTimeout(function() { panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
}

// ===== PREFERENCIA DE PÁGINA DE INICIO =====
function setPaginaInicio(cual) {
    localStorage.setItem('kukumita-inicio', cual);
    _actualizarBotonesInicio(cual);
    activarPill(cual);
}

function _actualizarBotonesInicio(cual) {
    var btnProd = document.getElementById('btnInicioProductos');
    var btnBio  = document.getElementById('btnInicioBiografia');
    if (!btnProd || !btnBio) return;
    if (cual === 'productos') {
        btnProd.style.background = '#8c7565';
        btnProd.style.color      = 'white';
        btnProd.style.borderColor= '#8c7565';
        btnBio.style.background  = '';
        btnBio.style.color       = '';
        btnBio.style.borderColor = '';
    } else {
        btnBio.style.background  = '#8c7565';
        btnBio.style.color       = 'white';
        btnBio.style.borderColor = '#8c7565';
        btnProd.style.background = '';
        btnProd.style.color      = '';
        btnProd.style.borderColor= '';
    }
}

// Aplicar preferencia guardada (o productos por defecto)
(function() {
    var pref = localStorage.getItem('kukumita-inicio') || 'productos';
    _ready(function() {
        activarPill(pref);
        _actualizarBotonesInicio(pref);
    });
})();

// ===== FAVORITOS =====
// Los IDs se guardan como enteros. listaProductos es la fuente de verdad.
var favoritos = (JSON.parse(localStorage.getItem('kukumita-favoritos') || '[]')).map(Number);

function _guardarFavoritos() {
    localStorage.setItem('kukumita-favoritos', JSON.stringify(favoritos));
}

function esFavorito(card) {
    if (!card) return false;
    var idx = parseInt(card.getAttribute('data-idx'));
    return !isNaN(idx) && favoritos.indexOf(idx) !== -1;
}

function _syncTodo(idx, esFav) {
    // 1. Botón exterior en la tarjeta del catálogo
    var card = document.querySelector('[data-idx="' + idx + '"]');
    if (card) {
        var like = card.querySelector('.btn-like');
        if (like) { like.textContent = esFav ? '❤️' : '🤍'; like.classList.toggle('liked', esFav); }
    }
    // 2. Botón dentro del modal si el modal está mostrando este producto
    var mpBtnFav = document.getElementById('mpBtnFavoritos');
    if (mpBtnFav && mpBtnFav._cardIdx === idx) {
        mpBtnFav.classList.toggle('guardado', esFav);
        mpBtnFav.textContent = esFav ? '❤️ En Favoritos' : '❤️ Favoritos';
    }
    // 3. Panel de favoritos si está abierto
    var panel = document.getElementById('pantallaFavoritos');
    if (panel && panel.classList.contains('activa')) renderizarFavoritos();
}

// ── Modal de login requerido para favoritos ──
function _mostrarModalLoginFavoritos() {
    // Si ya existe el modal, solo mostrarlo
    var m = document.getElementById('modalLoginFavoritos');
    if (!m) {
        m = document.createElement('div');
        m.id = 'modalLoginFavoritos';
        m.style.cssText = 'position:fixed;inset:0;z-index:9800;background:rgba(0,0,0,0.6);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;';
        m.innerHTML = [
            '<div style="background:#fff;border-radius:20px;max-width:340px;width:100%;padding:32px 24px 24px;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,0.25);position:relative;">',
            '<div style="font-size:2.8rem;margin-bottom:10px;">❤️</div>',
            '<h3 style="margin:0 0 8px;font-size:1.15rem;font-weight:800;color:#362a22;">Inicia sesión para guardar favoritos</h3>',
            '<p style="font-size:0.88rem;color:#8c7565;margin:0 0 22px;line-height:1.6;">Para guardar productos en tu lista de favoritos necesitas tener una cuenta.</p>',
            '<button onclick="cerrarDrawer();document.getElementById(\'modalLoginFavoritos\').remove();iniciarSesionGoogle();" ',
            'style="width:100%;background:linear-gradient(135deg,#f5a623,#e8921a);color:#fff;border:none;border-radius:999px;padding:13px 20px;font-size:0.95rem;font-weight:800;cursor:pointer;font-family:inherit;margin-bottom:10px;transition:opacity .2s;" ',
            'onmouseover="this.style.opacity=\'0.88\'" onmouseout="this.style.opacity=\'1\'">',
            '🔑 Iniciar sesión / Registrarse</button>',
            '<button onclick="document.getElementById(\'modalLoginFavoritos\').remove()" ',
            'style="width:100%;background:transparent;color:#8c7565;border:2px solid #e8ddd5;border-radius:999px;padding:11px 20px;font-size:0.88rem;font-weight:700;cursor:pointer;font-family:inherit;transition:border-color .2s;" ',
            'onmouseover="this.style.borderColor=\'#8c7565\'" onmouseout="this.style.borderColor=\'#e8ddd5\'">',
            'Continuar sin cuenta</button>',
            '</div>'
        ].join('');
        // Cerrar al hacer clic en el fondo
        m.addEventListener('click', function(e){ if(e.target===m) m.remove(); });
        document.body.appendChild(m);
    } else {
        m.style.display = 'flex';
    }
}

function toggleFavoritoCard(card) {
    if (!estaEnSesion()) { _mostrarModalLoginFavoritos(); return; }
    var idx = card ? parseInt(card.getAttribute('data-idx')) : NaN;
    if (isNaN(idx)) return;
    var pos = favoritos.indexOf(idx);
    var esFav;
    if (pos === -1) { favoritos.push(idx); esFav = true; }
    else { favoritos.splice(pos, 1); esFav = false; }
    _guardarFavoritos();
    _syncTodo(idx, esFav);
}

function toggleLike(productoIdx, btn) {
    if (!estaEnSesion()) { _mostrarModalLoginFavoritos(); return; }
    var idx = parseInt(productoIdx);
    if (isNaN(idx)) return;
    var pos = favoritos.indexOf(idx);
    var esFav;
    if (pos === -1) { favoritos.push(idx); esFav = true; }
    else { favoritos.splice(pos, 1); esFav = false; }
    _guardarFavoritos();
    _syncTodo(idx, esFav);
}

function abrirPantallaFavoritos() {
    var overlay = document.getElementById('drawerOverlay');
    var drawer = document.getElementById('drawer') || document.getElementById('drawerLateral');
    if (overlay) overlay.style.display = 'none';
    if (drawer) drawer.classList.remove('abierto');
    renderizarFavoritos();
    document.getElementById('pantallaFavoritos').classList.add('activa');
    _bloquearScrollBody();
    _modalActivo = 'favoritos';
    // Siempre empujar una entrada propia al historial
    history.pushState({ kukumitaModal: 'favoritos' }, '');
}

function cerrarFavoritos() {
    var pantalla = document.getElementById('pantallaFavoritos');
    if (!pantalla || !pantalla.classList.contains('activa')) return;
    pantalla.classList.remove('activa');
    _desbloquearScrollBody();
    _modalActivo = null;
    if (history.state && history.state.kukumitaModal === 'favoritos') {
        history.replaceState(null, '');
    }
}

function renderizarFavoritos() {
    var grid = document.getElementById('favGrid');
    var vacio = document.getElementById('favVacio');
    if (!grid) return;
    grid.innerHTML = '';
    if (favoritos.length === 0) {
        vacio.style.display = 'block';
        grid.style.display = 'none';
        return;
    }
    vacio.style.display = 'none';
    grid.style.display = 'grid';
    favoritos.forEach(function(idxProd) {
        // Buscar en listaProductos primero (fuente de verdad, siempre disponible)
        var prod = (typeof listaProductos !== 'undefined')
            ? listaProductos.find(function(p) { return p.id === idxProd; })
            : null;
        // Si no está en lista, intenta desde el DOM como fallback
        var card = document.querySelector('[data-idx="' + idxProd + '"]');

        var nombre = prod ? prod.nombre : (card ? (card.querySelector('h3') || {}).textContent : 'Producto');
        var precio = prod ? (prod.modoPrecio === 'sinprecio' ? 'Precio por consultar' : ((prod.modoPrecio === 'revisar' ? 'Desde ' : '') + '$' + (prod.precioBazar || prod.precioNormal || '') + ' MXN')) : '';
        var imgSrc = prod ? (prod.imagen || (prod.imagenes && prod.imagenes[0]) || '') :
                    (card ? ((card.querySelector('img') || {}).src || '') : '');
        var _enfoqueFav = _objectPositionDesdeEnfoque(prod ? prod.enfoqueImagen :
                    (card ? card.getAttribute('data-enfoque-imagen') : ''));
        var _estiloFav = _enfoqueFav ? ' style="object-position:' + _enfoqueFav + ';"' : '';

        var div = document.createElement('div');
        div.className = 'fav-card';
        div.innerHTML =
            '<button class="btn-quitar-fav" onclick="quitarFavorito(' + idxProd + ')">✕</button>' +
            (imgSrc ? '<img class="fav-card-img" src="' + imgSrc + '" alt="' + (nombre||'') + '"' + _estiloFav + '>' :
                      '<div class="fav-card-img" style="background:#f0eae4;display:flex;align-items:center;justify-content:center;font-size:2rem;">🕯️</div>') +
            '<div class="fav-card-info">' +
            '<div class="fav-card-nombre">' + (nombre || 'Producto') + '</div>' +
            '<div class="fav-card-precio">' + precio + '</div>' +
            '</div>';
        div.onclick = function(e) {
            if (e.target.classList.contains('btn-quitar-fav')) return;
            cerrarFavoritos();
            setTimeout(function() {
                var c = document.querySelector('[data-idx="' + idxProd + '"]');
                if (c) c.scrollIntoView({ behavior:'smooth', block:'center' });
            }, 200);
        };
        grid.appendChild(div);
    });
}

function quitarFavorito(idxProd) {
    var idx = parseInt(idxProd);
    var pos = favoritos.indexOf(idx);
    if (pos !== -1) favoritos.splice(pos, 1);
    _guardarFavoritos();
    _syncTodo(idx, false);
    renderizarFavoritos();
}

// Sincronizar botones like al terminar de renderizar el catálogo
function syncBotonesLike() {
    var tarjetas = document.querySelectorAll('[data-idx]');
    tarjetas.forEach(function(card) {
        var idx = parseInt(card.getAttribute('data-idx'));
        if (isNaN(idx)) return;
        var esFav = favoritos.indexOf(idx) !== -1;
        var like = card.querySelector('.btn-like');
        if (like) { like.textContent = esFav ? '❤️' : '🤍'; like.classList.toggle('liked', esFav); }
    });
}
_ready(syncBotonesLike);



function abrirModalBazar() {
    var modal = document.getElementById('modalBazar');
    modal.style.display = 'flex';
    _bloquearScrollBody();
    if (typeof window._actualizarContadorBazar === 'function') window._actualizarContadorBazar();
}
function cerrarModalBazar() {
    var modal = document.getElementById('modalBazar');
    modal.style.display = 'none';
    _desbloquearScrollBody();
}
// Cierra al hacer clic en el fondo oscuro
document.getElementById('modalBazar').addEventListener('click', function(e) {
    if (e.target === this) cerrarModalBazar();
});
// Responsive: centrado en escritorio
(function() {
    var style = document.createElement('style');
    style.textContent = '@media (min-width:600px) { #modalBazar { align-items:center !important; padding:16px !important; } #modalBazar > div { border-radius:16px !important; height:auto !important; max-height:92vh !important; } }';
    document.head.appendChild(style);
})();


// ─────────────────────────────────────────────────────────────
//  PANEL ADMIN: EDITAR INFORMACIÓN DEL BAZAR (columna O, filas 2-10)
//  Solo se dibuja/abre para los correos en ADMIN_EMAILS — la seguridad real
//  está en el Apps Script, igual que en el resto del panel admin (ver el
//  aviso grande al inicio del "MÓDULO ADMIN — AGREGAR PRODUCTO").
// ─────────────────────────────────────────────────────────────
var _adminBazarGuardando = false;

function abrirPantallaAdminBazar() {
    var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
    if (!_esAdminUI(user)) {
        mostrarToast('No tienes permiso para acceder a esta sección');
        return;
    }
    var modal = document.getElementById('modalAdminBazar');
    if (!modal) return;

    // Pre-llenar el formulario con la última configuración leída de la hoja
    var cfg = _configBazarActual;
    var elDia    = document.getElementById('inputBazarDia');
    var elMes    = document.getElementById('inputBazarMes');
    var elAnio   = document.getElementById('inputBazarAnio');
    var elLugar  = document.getElementById('inputBazarLugar');
    var elHIni   = document.getElementById('inputBazarHoraInicio');
    var elHFin   = document.getElementById('inputBazarHoraFinal');
    var elImagen = document.getElementById('inputBazarImagen');
    var elAviso  = document.getElementById('inputBazarAviso');
    var elDescB  = document.getElementById('inputBazarDescBaja');

    if (cfg) {
        if (elDia)    elDia.value    = cfg.dia || '';
        if (elMes)    elMes.value    = cfg.mesNombre || 'enero';
        if (elAnio)   elAnio.value   = cfg.anio || '';
        if (elLugar)  elLugar.value  = cfg.lugar || '';
        if (elHIni)   elHIni.value   = cfg.horaInicio || '';
        if (elHFin)   elHFin.value   = cfg.horaFinal || '';
        if (elImagen) elImagen.value = cfg.imagen || '';
        if (elAviso)  elAviso.value  = cfg.avisoTexto || '';
        if (elDescB)  elDescB.value  = cfg.descripcionBaja || '';
    }

    modal.style.display = 'flex';
    _bloquearScrollBody();
    _statusAdminBazar('', false);
}

function cerrarPantallaAdminBazar() {
    var modal = document.getElementById('modalAdminBazar');
    if (modal) modal.style.display = 'none';
    _desbloquearScrollBody();
}

function _statusAdminBazar(msg, esError) {
    var el = document.getElementById('statusAdminBazar');
    if (!el) return;
    el.textContent = msg || '';
    el.style.color = esError ? '#c0392b' : '#4a7c4a';
}

async function guardarConfigBazarAdmin() {
    if (_adminBazarGuardando) return;

    var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
    if (!_esAdminUI(user)) {
        _statusAdminBazar('Tu sesión no está autorizada.', true);
        return;
    }

    var dia    = ((document.getElementById('inputBazarDia')         || {}).value || '').trim();
    var mes    = ((document.getElementById('inputBazarMes')         || {}).value || '').trim();
    var anio   = ((document.getElementById('inputBazarAnio')        || {}).value || '').trim();
    var lugar  = ((document.getElementById('inputBazarLugar')       || {}).value || '').trim();
    var hIni   = ((document.getElementById('inputBazarHoraInicio')  || {}).value || '').trim();
    var hFin   = ((document.getElementById('inputBazarHoraFinal')   || {}).value || '').trim();
    var imagen = ((document.getElementById('inputBazarImagen')      || {}).value || '').trim();
    var aviso  = ((document.getElementById('inputBazarAviso')       || {}).value || '').trim();
    var descB  = ((document.getElementById('inputBazarDescBaja')    || {}).value || '').trim();

    if (dia === '' || isNaN(Number(dia)) || Number(dia) < 1 || Number(dia) > 31) {
        _statusAdminBazar('Escribe un día válido (1 a 31).', true); return;
    }
    if (anio === '' || isNaN(Number(anio)) || Number(anio) < 2024) {
        _statusAdminBazar('Escribe un año válido.', true); return;
    }
    if (!mes) {
        _statusAdminBazar('Elige el mes.', true); return;
    }
    if (!aviso) {
        _statusAdminBazar('Escribe la descripción del aviso.', true); return;
    }

    var btn = document.getElementById('btnGuardarConfigBazar');
    _adminBazarGuardando = true;
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Guardando…'; }
    _statusAdminBazar('Guardando en la hoja…', false);

    try {
        var idToken = await user.getIdToken(true);

        var cuerpo = {
            idToken:         idToken,
            accion:          'bazar',
            dia:             dia,
            mes:             mes,
            anio:            anio,
            horaInicio:      hIni,
            horaFinal:       hFin,
            lugar:           lugar,
            imagen:          imagen,
            avisoTexto:      aviso,
            descripcionBaja: descB
        };

        var resp = await fetch(ADMIN_ENDPOINT, {
            method:  'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body:    JSON.stringify(cuerpo)
        });

        var data = await resp.json();
        if (!data.ok) throw new Error(data.error || 'Error del servidor');

        mostrarToast('✅ Información del bazar actualizada');
        _statusAdminBazar('✅ Guardado correctamente.', false);

        // Actualización optimista inmediata (sin esperar a que Sheets/CSV se
        // refresque), armando el mismo formato de texto que se lee de la
        // columna O, para que el submenu se vea al toque con los cambios.
        var textoOptimista = [
            'Día: ' + dia,
            'Mes: ' + mes,
            'Año: ' + anio,
            'Hora de Inicio: ' + hIni,
            'Hora Final: ' + hFin,
            'Lugar: ' + lugar,
            'Imagen: ' + imagen,
            'Descripcion del Aviso: ' + aviso,
            'Descripcion baja: ' + descB
        ].join('\n');
        aplicarConfigBazar(textoOptimista);

        // Y además se recarga el catálogo (que vuelve a leer la hoja) para
        // que quede sincronizado con lo que de verdad terminó guardado.
        if (typeof cargarDesdeGoogleSheets === 'function') {
            setTimeout(cargarDesdeGoogleSheets, 1500);
        }

        setTimeout(cerrarPantallaAdminBazar, 900);

    } catch (err) {
        console.error('Error guardando configuración de bazar:', err);
        _statusAdminBazar('❌ ' + (err.message || 'No se pudo guardar'), true);
    } finally {
        _adminBazarGuardando = false;
        if (btn) { btn.disabled = false; btn.textContent = '💾 Guardar cambios'; }
    }
}



(function() {
    // ── AQUÍ AÑADES TUS LINKS DE FACEBOOK ──
    // Pega el link directo de cada imagen copiada desde Facebook
    var imagenesGaleriaFB = [
        // Ejemplo de estructura (reemplaza con tus URLs reales de Facebook):
        // "https://scontent.xx.fbcdn.net/v/t1.0-0/...",
        // "https://scontent.xx.fbcdn.net/v/t1.0-0/...",
    ];

    var POR_PAGINA = 12;
    var paginaActual = 1;

    function totalPaginas() {
        return Math.max(1, Math.ceil(imagenesGaleriaFB.length / POR_PAGINA));
    }

    function renderizarGaleriaFB() {
        var grid = document.getElementById('galeria-facebook-grid');
        var pagNav = document.getElementById('galeria-facebook-paginacion');
        if (!grid || !pagNav) return;

        grid.innerHTML = '';
        pagNav.innerHTML = '';

        var inicio = (paginaActual - 1) * POR_PAGINA;
        var fin = Math.min(inicio + POR_PAGINA, imagenesGaleriaFB.length);
        var imagenesPagina = imagenesGaleriaFB.slice(inicio, fin);

        if (imagenesGaleriaFB.length === 0) {
            // Mostrar slots vacíos de ejemplo cuando no hay imágenes
            for (var i = 0; i < 3; i++) {
                var slot = document.createElement('div');
                slot.style.cssText = 'aspect-ratio:1/1; border-radius:8px; overflow:hidden; background:#f5f0eb; border:1px dashed #d4c5b8; display:flex; flex-direction:column; align-items:center; justify-content:center; color:#b09080; font-size:0.75rem; text-align:center; padding:12px; box-sizing:border-box;';
                slot.innerHTML = '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#c9b8a8" stroke-width="1.5" style="margin-bottom:8px;"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg><span>Imagen de<br>Facebook<br>próximamente</span>';
                grid.appendChild(slot);
            }
        } else {
            imagenesPagina.forEach(function(src) {
                var card = document.createElement('div');
                card.style.cssText = 'aspect-ratio:1/1; border-radius:8px; overflow:hidden; background:#f5f0eb; border:1px solid #e8ddd5; cursor:zoom-in; position:relative;';
                var img = document.createElement('img');
                img.src = src;
                img.loading = 'lazy';
                img.referrerpolicy = 'no-referrer';
                img.crossorigin = 'anonymous';
                img.style.cssText = 'width:100%; height:100%; object-fit:cover; display:block; transition:transform 0.25s;';
                img.onerror = function() {
                    card.innerHTML = '<div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f5f0eb;color:#b09080;font-size:0.72rem;text-align:center;padding:10px;box-sizing:border-box;"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#c9b8a8" stroke-width="1.5" style="margin-bottom:6px;"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg><span>No se pudo<br>cargar</span></div>';
                };
                card.addEventListener('mouseenter', function() { img.style.transform = 'scale(1.04)'; });
                card.addEventListener('mouseleave', function() { img.style.transform = 'scale(1)'; });
                // Lightbox simple al tocar la imagen
                card.addEventListener('click', function() { abrirLightboxFB(src); });
                card.appendChild(img);
                grid.appendChild(card);
            });
        }

        // Paginación — solo si hay más de una página
        if (totalPaginas() > 1) {
            // Botón anterior
            var btnPrev = document.createElement('button');
            btnPrev.textContent = '‹ Anterior';
            btnPrev.disabled = paginaActual === 1;
            btnPrev.style.cssText = 'padding:8px 18px; border-radius:999px; border:2px solid #d4c5b8; background:' + (paginaActual === 1 ? '#f0eae4' : '#fff') + '; color:' + (paginaActual === 1 ? '#bbb' : '#5c4d43') + '; font-size:0.88rem; font-weight:700; cursor:' + (paginaActual === 1 ? 'default' : 'pointer') + '; transition:all 0.2s; font-family:inherit;';
            btnPrev.onclick = function() {
                if (paginaActual > 1) { paginaActual--; renderizarGaleriaFB(); }
            };
            pagNav.appendChild(btnPrev);

            // Números de página
            for (var p = 1; p <= totalPaginas(); p++) {
                (function(num) {
                    var btnNum = document.createElement('button');
                    btnNum.textContent = num;
                    var esActivo = num === paginaActual;
                    btnNum.style.cssText = 'width:36px; height:36px; border-radius:50%; border:2px solid ' + (esActivo ? '#8c7565' : '#d4c5b8') + '; background:' + (esActivo ? '#8c7565' : '#fff') + '; color:' + (esActivo ? '#fff' : '#5c4d43') + '; font-size:0.88rem; font-weight:700; cursor:pointer; transition:all 0.2s; font-family:inherit;';
                    btnNum.onclick = function() {
                        paginaActual = num;
                        renderizarGaleriaFB();
                    };
                    pagNav.appendChild(btnNum);
                })(p);
            }

            // Botón siguiente
            var btnNext = document.createElement('button');
            btnNext.textContent = 'Siguiente ›';
            btnNext.disabled = paginaActual === totalPaginas();
            btnNext.style.cssText = 'padding:8px 18px; border-radius:999px; border:2px solid #d4c5b8; background:' + (paginaActual === totalPaginas() ? '#f0eae4' : '#fff') + '; color:' + (paginaActual === totalPaginas() ? '#bbb' : '#5c4d43') + '; font-size:0.88rem; font-weight:700; cursor:' + (paginaActual === totalPaginas() ? 'default' : 'pointer') + '; transition:all 0.2s; font-family:inherit;';
            btnNext.onclick = function() {
                if (paginaActual < totalPaginas()) { paginaActual++; renderizarGaleriaFB(); }
            };
            pagNav.appendChild(btnNext);
        }
    }

    // ── LIGHTBOX SIMPLE ──
    function abrirLightboxFB(src) {
        var lb = document.getElementById('lightboxFB');
        if (!lb) {
            lb = document.createElement('div');
            lb.id = 'lightboxFB';
            lb.style.cssText = 'display:none; position:fixed; inset:0; z-index:99999; background:rgba(0,0,0,0.88); align-items:center; justify-content:center; padding:16px; box-sizing:border-box;';
            lb.innerHTML = '<img id="lightboxFBImg" src="" referrerpolicy="no-referrer" crossorigin="anonymous" style="max-width:100%; max-height:92vh; border-radius:10px; object-fit:contain; box-shadow:0 8px 40px rgba(0,0,0,0.6);"><button onclick="document.getElementById(\'lightboxFB\').style.display=\'none\'; _desbloquearScrollBody();" style="position:fixed; top:14px; right:14px; width:38px; height:38px; border-radius:50%; background:rgba(255,255,255,0.18); color:white; border:none; font-size:22px; cursor:pointer; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(4px);">✕</button>';
            lb.addEventListener('click', function(e) { if (e.target === lb) { lb.style.display = 'none'; _desbloquearScrollBody(); } });
            document.body.appendChild(lb);
        }
        document.getElementById('lightboxFBImg').src = src;
        lb.style.display = 'flex';
        _bloquearScrollBody();
    }

    // Exponer función para agregar imágenes desde fuera si se necesita
    window.agregarImagenFB = function(url) {
        imagenesGaleriaFB.push(url);
        renderizarGaleriaFB();
    };
    window.establecerImagenesFB = function(arr) {
        imagenesGaleriaFB = arr;
        paginaActual = 1;
        renderizarGaleriaFB();
    };

    // Inicializar al cargar
    document.addEventListener('DOMContentLoaded', function() {
        renderizarGaleriaFB();
    });
    // Si el DOM ya cargó
    if (document.readyState !== 'loading') renderizarGaleriaFB();
})();



// ═══════════════════════════════════════════════════════════════════
//  SISTEMA DE ETIQUETAS PRINCIPALES + SUB-ETIQUETAS + CARRUSELES
// ═══════════════════════════════════════════════════════════════════

// Tipos → clase CSS y texto
var TIPO_INFO = {
    producto:     { cls: 'producto',   label: '📦 Producto' },
    productos:    { cls: 'producto',   label: '📦 Producto' },
    arreglo:      { cls: 'arreglo',    label: '🕯️ Arreglo' },
    arreglos:     { cls: 'arreglo',    label: '🕯️ Arreglo' },
    aditamento:   { cls: 'aditamento', label: '✨ Aditamento' },
    aditamentos:  { cls: 'aditamento', label: '✨ Aditamento' },
    decoracion:   { cls: 'decoracion', label: '🎀 Decoración' },
    decoraciones: { cls: 'decoracion', label: '🎀 Decoración' },
    etiqueta:     { cls: 'etiqueta',   label: '🏷️ Etiqueta' },
    etiquetas:    { cls: 'etiqueta',   label: '🏷️ Etiqueta' }
};

// ── Inyectar etiqueta principal (sobre el título) y etiquetas de evento ──
function inyectarEtiquetasModal(card) {
    // 1. ETIQUETAS PRINCIPALES — lee data-tipos (puede haber varias separadas por |)
    var zonaPrincipal = document.getElementById('mpEtiquetaPrincipalZona');
    if (zonaPrincipal) {
        zonaPrincipal.innerHTML = '';
        var rawTipos = (card.getAttribute('data-tipos') || card.getAttribute('data-tipo') || '');
        var tipos = rawTipos.toLowerCase()
            .replace(/^"+|"+$/g, '')
            .split('|')
            .map(function(s) { return s.trim().replace(/^"+|"+$/g, ''); })
            .filter(Boolean);

        var hayEtiqueta = false;
        tipos.forEach(function(tipo) {
            var info = TIPO_INFO[tipo];
            if (info) {
                var ePrincipal = document.createElement('span');
                ePrincipal.className = 'mp-etiqueta-principal ' + info.cls;
                ePrincipal.textContent = info.label;
                zonaPrincipal.appendChild(ePrincipal);
                hayEtiqueta = true;
            }
        });
        if (hayEtiqueta) {
            zonaPrincipal.style.display = 'flex';
            zonaPrincipal.style.flexWrap = 'wrap';
            zonaPrincipal.style.gap = '6px';
        } else {
            zonaPrincipal.style.display = 'none';
        }
    }

    // ── Badge número de fila en Google Sheets (esquina derecha, misma altura) ──
    // Visible para todos como "número de catálogo"; SOLO los 4 correos admin
    // (ADMIN_EMAILS) pueden tocarlo para reubicar el producto de fila.
    var filaSheets = card.getAttribute('data-sheet-row') || '';
    var badge = document.getElementById('mpSheetRowBadge');
    if (badge) {
        if (filaSheets) {
            badge.textContent = '# ' + filaSheets;
            badge.style.display = 'inline-block';

            var _userBadgeFila    = (typeof auth !== 'undefined') ? auth.currentUser : null;
            var _esAdminBadgeFila = (typeof _esAdminUI === 'function') ? _esAdminUI(_userBadgeFila) : false;

            if (_esAdminBadgeFila) {
                badge.title = 'Fila ' + filaSheets + ' en Google Sheets — toca para reubicar';
                badge.classList.add('mp-sheet-row-badge--admin');
                badge.onclick = function (e) {
                    e.stopPropagation();
                    _abrirMoverProductoDesdeModal(card);
                };
            } else {
                badge.title = 'Fila ' + filaSheets + ' en Google Sheets';
                badge.classList.remove('mp-sheet-row-badge--admin');
                badge.onclick = null;
            }
        } else {
            badge.style.display = 'none';
            badge.onclick = null;
        }
    }

    // 2. SUB-ETIQUETAS (Oferta / Más vendido) — se PREPENDEN al inicio de modalTagsInline
    var tagsInline = document.getElementById('modalTagsInline');
    if (!tagsInline) return;

    var ofertaActiva = card.getAttribute('data-oferta') === '1';
    var mvActivo     = card.getAttribute('data-mas-vendido') === '1';

    if (ofertaActiva || mvActivo) {
        var rowSub = document.createElement('div');
        rowSub.style.cssText = 'display:flex; flex-wrap:wrap; gap:6px; width:100%; margin-bottom:8px;';

        if (ofertaActiva) {
            var eOferta = document.createElement('span');
            eOferta.className = 'mp-sub-etiqueta oferta';
            eOferta.innerHTML = '🏷️ Oferta activa';
            eOferta.title = 'Ver info de la oferta';
            eOferta.onclick = (function(c){ return function(e){ e.stopPropagation(); abrirModalInfoEtiqueta(c, 'oferta'); }; })(card);
            rowSub.appendChild(eOferta);
        }
        if (mvActivo) {
            var eMV = document.createElement('span');
            eMV.className = 'mp-sub-etiqueta masvendido';
            eMV.innerHTML = '🏆 Más vendido';
            eMV.title = 'Ver imágenes de pedidos';
            eMV.onclick = (function(c){ return function(e){ e.stopPropagation(); abrirModalInfoEtiqueta(c, 'masvendido'); }; })(card);
            rowSub.appendChild(eMV);
        }

        // Insertar antes del primer hijo (encima de las etiquetas de evento)
        tagsInline.insertBefore(rowSub, tagsInline.firstChild);
    }
}

// ── Modal de info de etiqueta ─────────────────────────────────────
function abrirModalInfoEtiqueta(card, tipo) {
    var cuerpo = document.getElementById('modalEtiquetaCuerpo');
    var titulo = document.getElementById('modalEtiquetaTitulo');
    cuerpo.innerHTML = '';

    if (tipo === 'oferta') {
        titulo.textContent = '🏷️ Información de Oferta';
        var desc = card.getAttribute('data-oferta-desc') || '';
        var dur  = card.getAttribute('data-oferta-duracion') || '';
        var nombre = card.getAttribute('data-nombre') || 'Producto';

        var badgeEl = document.createElement('div');
        badgeEl.style.cssText = 'display:inline-block; background:#e8f5e9; color:#2e7d32; font-size:0.78rem; font-weight:700; padding:4px 12px; border-radius:20px; margin-bottom:8px;';
        badgeEl.textContent = '✅ Oferta activa';
        cuerpo.appendChild(badgeEl);

        var h3 = document.createElement('h3');
        h3.style.cssText = 'font-size:1.1rem; font-weight:800; color:#362a22; margin:0 0 6px;';
        h3.textContent = nombre;
        cuerpo.appendChild(h3);

        if (desc) {
            var descEl = document.createElement('p');
            descEl.style.cssText = 'font-size:0.9rem; color:#5c4d43; line-height:1.7; margin:0 0 10px; background:#fdf6f0; border-left:3px solid #8c7565; padding:10px 12px; border-radius:0 8px 8px 0;';
            descEl.textContent = desc;
            cuerpo.appendChild(descEl);
        }
        if (dur) {
            var durEl = document.createElement('div');
            durEl.style.cssText = 'display:flex; align-items:center; gap:8px; background:#f5f0eb; border-radius:8px; padding:10px 14px; font-size:0.88rem; color:#5c4d43; font-weight:600;';
            durEl.innerHTML = '🗓️ <span>Duración: <strong>' + dur + '</strong></span>';
            cuerpo.appendChild(durEl);
        }
        if (!desc && !dur) {
            var sinInfo = document.createElement('p');
            sinInfo.style.cssText = 'font-size:0.9rem; color:#999; text-align:center; padding:20px 0;';
            sinInfo.textContent = 'Este producto está en oferta especial. Contáctanos para más detalles.';
            cuerpo.appendChild(sinInfo);
        }

    } else if (tipo === 'masvendido') {
        titulo.textContent = '🏆 Pedidos Destacados';
        var nombre = card.getAttribute('data-nombre') || 'Producto';

        var h3 = document.createElement('h3');
        h3.style.cssText = 'font-size:1.1rem; font-weight:800; color:#362a22; margin:0 0 4px;';
        h3.textContent = nombre;
        cuerpo.appendChild(h3);

        var subtitulo = document.createElement('p');
        subtitulo.style.cssText = 'font-size:0.82rem; color:#8c7565; margin:0 0 12px;';
        subtitulo.textContent = '¡Mira qué hermosos lucen los pedidos de este producto!';
        cuerpo.appendChild(subtitulo);

        var imagenesRaw = card.getAttribute('data-mas-vendido-imagenes') || '[]';
        var imagenes = [];
        try { imagenes = JSON.parse(imagenesRaw); } catch(e) { imagenes = []; }

        if (imagenes.length > 0) {
            var galeria = document.createElement('div');
            galeria.className = 'modal-mv-galeria';
            imagenes.forEach(function(src) {
                var img = document.createElement('img');
                img.className = 'modal-mv-img';
                img.src = src;
                img.loading = 'lazy';
                img.onerror = function() { this.style.display = 'none'; };
                img.onclick = function() { abrirLightboxMV(src); };
                galeria.appendChild(img);
            });
            cuerpo.appendChild(galeria);
        } else {
            var sinImg = document.createElement('p');
            sinImg.style.cssText = 'font-size:0.9rem; color:#999; text-align:center; padding:20px 0;';
            sinImg.textContent = 'Las imágenes de pedidos de este producto estarán disponibles próximamente.';
            cuerpo.appendChild(sinImg);
        }
    }

    document.getElementById('modalInfoEtiqueta').classList.add('abierto');
    _bloquearScrollBody();
}

function cerrarModalInfoEtiqueta() {
    document.getElementById('modalInfoEtiqueta').classList.remove('abierto');
    _desbloquearScrollBody();
}
document.getElementById('modalInfoEtiqueta').addEventListener('click', function(e) {
    if (e.target === this) cerrarModalInfoEtiqueta();
});

// Lightbox rápido para imágenes de más vendidos
function abrirLightboxMV(src) {
    var lb = document.getElementById('lightboxFB');
    if (!lb) {
        lb = document.createElement('div');
        lb.id = 'lightboxFB';
        lb.style.cssText = 'display:none; position:fixed; inset:0; z-index:99999; background:rgba(0,0,0,0.88); align-items:center; justify-content:center; padding:16px; box-sizing:border-box;';
        lb.innerHTML = '<img id="lightboxFBImg" src="" style="max-width:100%; max-height:92vh; border-radius:10px; object-fit:contain; box-shadow:0 8px 40px rgba(0,0,0,0.6);"><button onclick="document.getElementById(\'lightboxFB\').style.display=\'none\'; _desbloquearScrollBody();" style="position:fixed; top:14px; right:14px; width:38px; height:38px; border-radius:50%; background:rgba(255,255,255,0.18); color:white; border:none; font-size:22px; cursor:pointer; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(4px);">✕</button>';
        lb.addEventListener('click', function(e) { if (e.target === lb) { lb.style.display = 'none'; _desbloquearScrollBody(); } });
        document.body.appendChild(lb);
    }
    document.getElementById('lightboxFBImg').src = src;
    lb.style.display = 'flex';
    _bloquearScrollBody();
}

// ── Carruseles de Ofertas y Más Vendidos ─────────────────────────
function construirCarrusel(tipo) {
    // tipo: 'ofertas' | 'masvendidos'
    var dataAttr = tipo === 'ofertas' ? 'data-oferta' : 'data-mas-vendido';
    var trackId  = tipo + '-carousel-track';
    var vacioId  = tipo + '-vacio';
    var contadorId = tipo + '-contador';
    var btnPrevId  = tipo + '-btn-prev';
    var btnNextId  = tipo + '-btn-next';

    var track   = document.getElementById(trackId);
    var vacioel = document.getElementById(vacioId);
    var contadorEl = document.getElementById(contadorId);
    if (!track) return;

    // Recoger productos activos
    var cards = Array.from(document.querySelectorAll('.card-dinamica'))
        .filter(function(c) { return c.getAttribute(dataAttr) === '1'; });

    track.innerHTML = '';

    if (cards.length === 0) {
        track.style.display = 'none';
        if (vacioel) vacioel.style.display = 'block';
        if (contadorEl) contadorEl.textContent = '';
        document.getElementById(btnPrevId).style.display = 'none';
        document.getElementById(btnNextId).style.display = 'none';
        return;
    }

    track.style.display = 'flex';
    if (vacioel) vacioel.style.display = 'none';
    if (contadorEl) contadorEl.textContent = cards.length + (cards.length === 1 ? ' producto' : ' productos');

    // Mostrar flechas si hay más de 3
    var mostrarFlechas = cards.length > 3;
    var btnPrev = document.getElementById(btnPrevId);
    var btnNext = document.getElementById(btnNextId);
    if (btnPrev) { btnPrev.style.display = mostrarFlechas ? 'flex' : 'none'; }
    if (btnNext) { btnNext.style.display = mostrarFlechas ? 'flex' : 'none'; }

    cards.forEach(function(card) {
        var nombre = card.getAttribute('data-nombre') || '';
        var precio = card.getAttribute('data-precio') || '';
        var precioBazar = card.getAttribute('data-precio-bazar') || '';
        var imgEl = card.querySelector('.img-contenedor-dinamico img');
        var imgSrc = imgEl ? imgEl.getAttribute('src') : '';
        var _enfoqueCarrusel = _objectPositionDesdeEnfoque(card.getAttribute('data-enfoque-imagen'));
        var _estiloCarrusel = _enfoqueCarrusel ? ' style="object-position:' + _enfoqueCarrusel + ';"' : '';

        var precioMostrar = precioBazar || precio;
        var esOferta = tipo === 'ofertas';

        var cardEl = document.createElement('div');
        cardEl.className = 'carrusel-card';
        cardEl.innerHTML =
            '<img class="carrusel-card-img" src="' + imgSrc + '" alt="' + nombre + '"' + _estiloCarrusel + ' loading="lazy" onerror="this.style.background=\'#f5f0eb\'; this.style.height=\'120px\';">' +
            '<div class="carrusel-card-info">' +
                '<div class="carrusel-card-badge' + (esOferta ? '' : ' mv') + '">' + (esOferta ? '🏷️ Oferta' : '🏆 Top') + '</div>' +
                '<div class="carrusel-card-nombre" title="' + nombre + '">' + nombre + '</div>' +
                '<div class="carrusel-card-precio">' + (card.getAttribute('data-modo-precio') === 'sinprecio' ? 'Precio por consultar' : (precioMostrar ? (card.getAttribute('data-modo-precio') === 'revisar' ? 'Desde ' : '') + '$' + precioMostrar + ' MXN' : '')) + '</div>' +
            '</div>';

        // Al hacer click abre el modal de producto
        cardEl.onclick = (function(c){ return function() { abrirModalProducto(c); }; })(card);
        track.appendChild(cardEl);
    });
}

// Navegar carrusel por scroll programático
function scrollCarrusel(tipo, direccion) {
    var track = document.getElementById(tipo + '-carousel-track');
    if (!track) return;
    var anchoCard = 174; // 160px + 14px gap
    track.scrollBy({ left: direccion * anchoCard * 3, behavior: 'smooth' });
}

// Actualizar flechas según posición de scroll
function actualizarFlechasCarrusel(tipo) {
    var track = document.getElementById(tipo + '-carousel-track');
    var btnPrev = document.getElementById(tipo + '-btn-prev');
    var btnNext = document.getElementById(tipo + '-btn-next');
    if (!track || !btnPrev || !btnNext) return;
    var cards = track.querySelectorAll('.carrusel-card').length;
    if (cards <= 3) return; // flechas ya ocultas
    // En los extremos del scroll, se puede seguir scrollando hacia el lado opuesto (comportamiento circular simulado via el mismo scroll nativo)
    // Simplemente siempre mostrar ambas flechas cuando hay >3
    btnPrev.style.display = 'flex';
    btnNext.style.display = 'flex';
}

// ── Patch abrirModalProducto — YA NO NECESARIO ──
// inyectarEtiquetasModal(card) ahora se llama directamente
// al final de abrirModalProducto con setTimeout(..., 0).

// ── Inicializar al cargar ─────────────────────────────────────────
// ── Carruseles se construyen DESPUÉS de que el catálogo cargue ──
document.addEventListener('catalogoCargado', function() {
    construirCarrusel('ofertas');
    construirCarrusel('masvendidos');
});

// Escuchar scroll en tracks (solo necesita DOM, no catálogo)
document.addEventListener('DOMContentLoaded', function() {
    ['ofertas', 'masvendidos'].forEach(function(tipo) {
        var track = document.getElementById(tipo + '-carousel-track');
        if (track) {
            track.addEventListener('scroll', function() { actualizarFlechasCarrusel(tipo); }, { passive: true });
        }
    });
});

// Exponer para poder refrescar desde fuera
window.refrescarCarruseles = function() {
    construirCarrusel('ofertas');
    construirCarrusel('masvendidos');
};



// ══════════════════════════════════════════════
// SISTEMA DE CARRITO KUKUMITA
// ══════════════════════════════════════════════
var carrito = (function() {
    try { var g = localStorage.getItem('kukumita-carrito'); return g ? JSON.parse(g) : []; }
    catch(e) { return []; }
})();
function _guardarCarrito() {
    try { localStorage.setItem('kukumita-carrito', JSON.stringify(carrito)); } catch(e) {}
}
var _mcCardActual = null;
var _mcCantidadActual = 1;
var _CARRITO_MAX_PRODUCTOS = 20;
var _CARRITO_MAX_PIEZAS = 99;

// ── ANTI-SPAM para cotización ──
var _cotizacionUltimoEnvio = 0;
var _cotizacionCooldown = 30000; // 30 segundos entre envíos


// ═════════════════════════════════════════════════════════════════════
//  REVISAR PRECIOS — submenú con los artículos que trae la imagen y el precio de cada uno
//  (para productos como «catálogo de gatitos» que varían de precio). Cada renglón se puede añadir al carrito.
// ═════════════════════════════════════════════════════════════════════
var _lpCardActual = null;

function abrirListaPrecios(card) {
    if (!card) return;
    _lpCardActual = card;
    var nombre = (card.getAttribute('data-nombre') || 'Producto').trim();
    var lista = _listaPreciosCard(card);
    document.getElementById('lpNombreProducto').textContent = nombre;
    var cont = document.getElementById('lpLista');
    cont.innerHTML = '';
    lista.forEach(function (it) {
        var fila = document.createElement('div');
        fila.className = 'lp-fila';
        if (it.img) {
            var im = document.createElement('img'); im.className = 'lp-img'; im.src = it.img; im.alt = it.nombre; im.loading = 'lazy';
            im.addEventListener('click', function () { if (typeof abrirVisorImagenLista === 'function') abrirVisorImagenLista(it.img, it.nombre); });
            fila.appendChild(im);
        }
        var n = document.createElement('div'); n.className = 'lp-nombre'; n.textContent = it.nombre;
        var pr = document.createElement('div'); pr.className = 'lp-precio'; pr.textContent = it.sinPrecio ? 'Por consultar' : _formatoPrecio(it.precio);
        var b = document.createElement('button'); b.type = 'button'; b.className = 'lp-agregar';
        if (it.sinPrecio) {   // sin precio no se cotiza en el carrito: se consulta por WhatsApp
            b.setAttribute('aria-label', 'Consultar el precio de ' + it.nombre); b.textContent = '💬';
            b.addEventListener('click', function () { _consultarPrecioWA(nombre + ' — ' + it.nombre); });
        } else {
            b.setAttribute('aria-label', 'Añadir ' + it.nombre + ' al carrito'); b.textContent = '🛒';
            b.addEventListener('click', function () { _agregarItemListaCarrito(card, it); });
        }
        fila.appendChild(n); fila.appendChild(pr); fila.appendChild(b);
        cont.appendChild(fila);
    });
    document.getElementById('modalListaPrecios').classList.add('abierto');
    _bloquearScrollBody();
}

function cerrarListaPrecios() {
    var m = document.getElementById('modalListaPrecios');
    if (!m || !m.classList.contains('abierto')) return;
    m.classList.remove('abierto');
    _desbloquearScrollBody();
    _lpCardActual = null;
}

function _agregarItemListaCarrito(card, it) {
    var base = (card.getAttribute('data-nombre') || 'Producto').trim();
    var nombre = base + ' — ' + it.nombre;
    var imagenes = [];
    try { imagenes = JSON.parse(card.getAttribute('data-imagenes') || '[]'); } catch (e) {}
    var imgSrc = it.img || imagenes[0] || ((card.querySelector('.img-contenedor-dinamico img') || {}).src) || '';
    var enfoqueImg = it.img ? '' : (card.getAttribute('data-enfoque-imagen') || '');
    var existente = carrito.find(function (i) { return i.nombre === nombre; });
    if (existente) {
        existente.cantidad = Math.min(_CARRITO_MAX_PIEZAS, existente.cantidad + 1);
        mostrarToast('🛒 Cantidad actualizada: ' + it.nombre + ' (' + existente.cantidad + ')');
    } else {
        if (carrito.length >= _CARRITO_MAX_PRODUCTOS) { mostrarToast('⚠️ Límite de 20 productos alcanzado'); return; }
        carrito.push({ nombre: nombre, precio: parseFloat(it.precio) || 0, img: imgSrc, enfoque: enfoqueImg, cantidad: 1 });
        mostrarToast('✅ ' + it.nombre + ' añadido al carrito');
    }
    actualizarBurbuja();
    _guardarCarrito();
}

// ═════════════════════════════════════════════════════════════════════
//  FORMULARIOS (agregar / editar): botón de precio «Precio» o «Revisar precios» + editor de la lista
//  k = 'add' | 'edit'
// ═════════════════════════════════════════════════════════════════════
var _lpForm = { add: [], edit: [] };
var _lpIds = {
    add:  { radio: 'modoPrecioProducto',     filas: 'filasListaPreciosProducto',     zonaLista: 'zonaListaPreciosProducto',     zonaPrecio: 'zonaPrecioNormalProducto',     zonaOferta: 'zonaPrecioOfertaProducto',     chkOferta: 'inputEnOfertaProducto' },
    edit: { radio: 'modoPrecioProductoEdit', filas: 'filasListaPreciosProductoEdit', zonaLista: 'zonaListaPreciosProductoEdit', zonaPrecio: 'zonaPrecioNormalProductoEdit', zonaOferta: 'zonaPrecioOfertaProductoEdit', chkOferta: 'inputEnOfertaProductoEdit' }
};
function _lpModo(k) {
    var r = document.querySelector('input[name="' + _lpIds[k].radio + '"]:checked');
    return r ? r.value : 'precio';
}
function _lpRender(k) {
    var cont = document.getElementById(_lpIds[k].filas);
    if (!cont) return;
    cont.innerHTML = '';
    if (!_lpForm[k].length) {
        var vac = document.createElement('div'); vac.className = 'lp-vacio-form';
        vac.textContent = 'Todavía no hay productos en la lista. Toca «Agregar producto a la lista».';
        cont.appendChild(vac);
    }
    _lpForm[k].forEach(function (it, i) {
        var fila = document.createElement('div');
        fila.className = 'lp-fila-form lp-fila-form-img';
        var foto = document.createElement('div'); foto.className = 'lp-miniatura';
        var src = it.imgData ? it.imgData.dataUrl : (it.img || '');
        if (src) { var im = document.createElement('img'); im.src = src; im.alt = ''; foto.appendChild(im); } else { foto.textContent = '🖼️'; }
        var centro = document.createElement('div'); centro.className = 'lp-centro-form';
        var n = document.createElement('input');
        n.type = 'text'; n.className = 'panel-nombre-input lp-in-nombre'; n.maxLength = 80;
        n.placeholder = 'Nombre del producto'; n.value = it.nombre;
        n.addEventListener('input', function () { it.nombre = n.value; });
        var etiqueta = document.createElement('span'); etiqueta.className = 'lp-origen';
        etiqueta.textContent = it.nuevo ? (it.creado ? '🆕 Producto nuevo (ya creado)' : '🆕 Se creará como producto nuevo al guardar') : (it.existente ? '📚 Producto existente' : '');
        centro.appendChild(n); if (etiqueta.textContent) centro.appendChild(etiqueta);
        if (it.nuevo && !it.creado) {   // producto nuevo aún sin crear: se puede volver a editar todos sus datos
            var ed = document.createElement('button'); ed.type = 'button'; ed.className = 'lp-editar-datos'; ed.textContent = '✏️ Editar datos';
            ed.addEventListener('click', function () { if (typeof abrirSubmenuListaPrecios === 'function') abrirSubmenuListaPrecios(k, it); });
            centro.appendChild(ed);
        }
        var p = document.createElement('input');
        p.type = 'number'; p.className = 'panel-nombre-input lp-in-precio'; p.min = '0'; p.step = 'any';
        p.setAttribute('inputmode', 'decimal'); p.placeholder = '$ precio'; p.value = it.precio;
        p.addEventListener('input', function () { it.precio = p.value; if (it.nuevo) it.nuevo.precio = p.value; });
        var pw = document.createElement('div'); pw.className = 'lp-precio-wrap';
        var lsp = document.createElement('label'); lsp.className = 'lp-sinprecio-chk';
        var csp = document.createElement('input'); csp.type = 'checkbox'; csp.checked = !!it.sinPrecio;
        var tsp = document.createElement('span'); tsp.textContent = 'Sin precio';
        lsp.appendChild(csp); lsp.appendChild(tsp);
        function aplicarSP() { p.disabled = !!it.sinPrecio; if (it.sinPrecio) p.value = ''; }
        csp.addEventListener('change', function () { it.sinPrecio = csp.checked; if (csp.checked) { it.precio = ''; if (it.nuevo) it.nuevo.precio = ''; } aplicarSP(); });
        aplicarSP();
        pw.appendChild(p); pw.appendChild(lsp);
        var x = document.createElement('button');
        x.type = 'button'; x.className = 'lp-quitar'; x.textContent = '✕'; x.title = 'Quitar de la lista';
        x.addEventListener('click', function () { _lpForm[k].splice(i, 1); _lpRender(k); });
        fila.appendChild(_lpCrearControlOrden(k, i, fila)); fila.appendChild(foto); fila.appendChild(centro); fila.appendChild(pw); fila.appendChild(x);
        cont.appendChild(fila);
    });
}
// Cambiar el orden de la lista (el de arriba es el primero que se muestra en el catálogo): botones ▲ ▼ y asa ⠿ para arrastrar
function _lpMover(k, de, a) {
    var L = _lpForm[k];
    if (a < 0 || a >= L.length || de === a) return;
    var it = L.splice(de, 1)[0];
    L.splice(a, 0, it);
    _lpRender(k);
}
function _lpCrearControlOrden(k, i, fila) {
    var w = document.createElement('div'); w.className = 'lp-orden';
    function btn(txt, cls, titulo) { var b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = txt; b.title = titulo; b.setAttribute('aria-label', titulo); return b; }
    var sube = btn('▲', 'lp-orden-btn', 'Subir'), asa = btn('⠿', 'lp-orden-asa', 'Arrastra para cambiar el orden'), baja = btn('▼', 'lp-orden-btn', 'Bajar');
    sube.disabled = (i === 0); baja.disabled = (i === _lpForm[k].length - 1);
    sube.addEventListener('click', function () { _lpMover(k, i, i - 1); });
    baja.addEventListener('click', function () { _lpMover(k, i, i + 1); });
    asa.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        var cont = fila.parentNode;
        var filas = Array.prototype.slice.call(cont.querySelectorAll('.lp-fila-form-img'));
        var y0 = e.clientY;
        try { asa.setPointerCapture(e.pointerId); } catch (x) { }
        fila.classList.add('lp-arrastrando');
        function mover(ev) { fila.style.transform = 'translateY(' + (ev.clientY - y0) + 'px)'; }
        function limpiar() {
            asa.removeEventListener('pointermove', mover); asa.removeEventListener('pointerup', soltar); asa.removeEventListener('pointercancel', cancelar);
            fila.classList.remove('lp-arrastrando'); fila.style.transform = '';
        }
        function soltar(ev) {
            limpiar();
            var nuevo = 0;
            filas.forEach(function (f, j) { if (j === i) return; var r = f.getBoundingClientRect(); if (r.top + r.height / 2 < ev.clientY) nuevo++; });
            _lpMover(k, i, nuevo);
        }
        function cancelar() { limpiar(); }
        asa.addEventListener('pointermove', mover); asa.addEventListener('pointerup', soltar); asa.addEventListener('pointercancel', cancelar);
    });
    w.appendChild(sube); w.appendChild(asa); w.appendChild(baja);
    return w;
}
// «➕ Agregar producto a la lista»: abre el submenú (ver lista-precios-admin.js)
function _lpAgregarFila(k) {
    if (_lpForm[k].length >= 40) { mostrarToast('Máximo 40 productos en la lista'); return; }
    if (typeof abrirSubmenuListaPrecios === 'function') abrirSubmenuListaPrecios(k);
}
function _cambiarModoPrecio(k) {
    var revisar = _lpModo(k) === 'revisar', sinPrecio = _lpModo(k) === 'sinprecio';
    var ids = _lpIds[k];
    var zp = document.getElementById(ids.zonaPrecio), zl = document.getElementById(ids.zonaLista);
    if (zp) zp.style.display = (revisar || sinPrecio) ? 'none' : '';
    if (zl) zl.style.display = revisar ? 'block' : 'none';
    if (revisar) _lpRender(k);
    var zo = document.getElementById(ids.zonaOferta), chk = document.getElementById(ids.chkOferta);
    if (zo) zo.style.display = (!revisar && !sinPrecio && chk && chk.checked) ? 'block' : 'none';
}
// Carga un modo y una lista en el formulario (al abrir «Editar» o al limpiar «Agregar»)
function _lpCargar(k, modo, lista) {
    var radios = document.querySelectorAll('input[name="' + _lpIds[k].radio + '"]');
    Array.prototype.forEach.call(radios, function (r) { r.checked = (r.value === modo); });
    _lpForm[k] = (lista || []).map(function (x) { return { nombre: x.nombre, precio: x.sinPrecio ? '' : String(x.precio), img: x.img || '', sinPrecio: !!x.sinPrecio }; });
    _lpRender(k);
    _cambiarModoPrecio(k);
}
// Valida la lista del formulario → { ok, items, minimo } | { ok:false, error }
// (las imágenes nuevas y los productos nuevos se resuelven al guardar con _lpResolverParaGuardar)
function _lpRecolectar(k) {
    var salida = [], minimo = null;
    for (var i = 0; i < _lpForm[k].length; i++) {
        var it = _lpForm[k][i];
        var nombre = String(it.nombre || '').replace(/[\r\n\t]+/g, ' ').trim();
        var pr = String(it.precio === undefined ? '' : it.precio).trim();
        var sp = !!it.sinPrecio;
        if (!nombre && pr === '' && !sp) continue;   // renglón vacío: se ignora
        if (!nombre) return { ok: false, error: 'Falta el nombre de un producto de la lista de precios.' };
        if (sp) { salida.push({ ref: it, nombre: nombre, precio: 0, sinPrecio: true }); continue; }   // «Sin precio»: no cuenta para el «Desde»
        if (pr === '' || isNaN(Number(pr)) || Number(pr) < 0) return { ok: false, error: 'Escribe un precio válido para «' + nombre + '».' };
        salida.push({ ref: it, nombre: nombre, precio: Number(pr) });
        if (minimo === null || Number(pr) < minimo) minimo = Number(pr);
    }
    if (!salida.length) return { ok: false, error: 'Agrega al menos un producto a la lista de precios.' };
    if (salida.length > 40) return { ok: false, error: 'La lista admite máximo 40 productos.' };
    if (minimo === null) return { ok: false, error: 'Al menos un producto de la lista debe tener precio (con él se muestra el «Desde $…»).' };
    return { ok: true, items: salida, minimo: minimo };
}
// Sube las imágenes pendientes y crea los productos nuevos de la lista; devuelve el texto para la columna U.
async function _lpResolverParaGuardar(rl, idToken, avisar) {
    var lista = [];
    for (var i = 0; i < rl.items.length; i++) {
        var e = rl.items[i], it = e.ref;
        if (it.nuevo && !it.creado) {
            if (avisar) avisar('Creando el producto nuevo «' + e.nombre + '» (' + (i + 1) + '/' + rl.items.length + ')…');
            var n = it.nuevo;
            var cuerpoN = {
                idToken: idToken, nombre: e.nombre, textoImagen: n.textoImagen || '', mostrarTextoImagen: 'si',
                descripcion: n.descripcion || '', precio: e.sinPrecio ? '0' : String(e.precio), precioMayoreo: e.sinPrecio ? '' : (n.mayoreo || ''), existencia: n.existencia || '',
                etiquetaPrincipal: n.etiquetaPrincipal || '', etiquetaEvento: n.etiquetaEvento || '', enOferta: '', masVendido: '',
                alto: n.alto || '', ancho: n.ancho || '', video: '', filaDestino: '', precioOferta: '', modoPrecio: e.sinPrecio ? 'sinprecio' : '', listaPrecios: '',
                imagenes: [it.imgData.base64], imagenesNombres: [it.imgData.nombre], enfoques: [n.enfoque || '50,0']
            };
            var rN = await fetch(ADMIN_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(cuerpoN) });
            var dN = await rN.json();
            if (!dN.ok) throw new Error('No se pudo crear «' + e.nombre + '»: ' + (dN.error || 'error del servidor'));
            it.creado = true; it.img = (dN.imagenes && dN.imagenes[0]) || dN.imagen || ''; it.imgData = null;
        } else if (it.imgData && !it.img) {
            if (avisar) avisar('Subiendo la imagen de «' + e.nombre + '»…');
            var rI = await fetch(ADMIN_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify({ accion: 'subirimagen', idToken: idToken, imagen: it.imgData.base64, nombre: it.imgData.nombre }) });
            var dI = await rI.json();
            if (!dI.ok) throw new Error('No se pudo subir la imagen de «' + e.nombre + '»: ' + (dI.error || 'error del servidor'));
            it.img = dI.url; it.imgData = null;
        }
        lista.push({ nombre: e.nombre, precio: e.precio, img: it.img || '', sinPrecio: !!e.sinPrecio });
    }
    return _serializarListaPrecios(lista);
}

// ── Modal de Cantidad ──
function abrirModalCantidad(card) {
    if (_esSinPrecio(card)) {   // sin precio no se cotiza en el carrito: se consulta por WhatsApp
        mostrarToast('El precio de este producto aún no está asignado. Pregúntalo por WhatsApp.');
        _consultarPrecioWA((card.getAttribute('data-nombre') || 'Producto').trim());
        return;
    }
    if (_esRevisarPrecios(card)) { abrirListaPrecios(card); return; }   // sin precio único: se elige de la lista
    _mcCardActual = card;
    _mcCantidadActual = 1;
    var nombre = card.getAttribute('data-nombre')
        || (card.querySelector('.nombre-vela, .card-nombre, h3, .producto-nombre') || {}).textContent
        || 'Producto';
    nombre = nombre.trim();
    var precioNum = card.getAttribute('data-precio') || '';
    var precioBazar = card.getAttribute('data-precio-bazar') || '';
    var imagenes = [];
    try { imagenes = JSON.parse(card.getAttribute('data-imagenes') || '[]'); } catch(e) {}
    var imgEl = card.querySelector('.img-contenedor-dinamico img, img');
    var imgSrc = imagenes[0] || (imgEl ? (imgEl.getAttribute('src') || imgEl.src) : '') || '';

    document.getElementById('mcNombreProducto').textContent = nombre;
    if (imgSrc) document.getElementById('mcImgProducto').src = imgSrc;
    document.getElementById('mcNumCantidad').textContent = '1';

    var precioMostrar = precioBazar || precioNum;
    if (precioMostrar) {
        document.getElementById('mcPrecioProducto').textContent = '$' + precioMostrar + ' MXN por pieza';
    } else {
        document.getElementById('mcPrecioProducto').textContent = '';
    }

    actualizarBotonesMC();
    document.getElementById('modalCantidad').classList.add('abierto');
    _bloquearScrollBody();
    history.pushState({ kukumitaModal: 'cantidad' }, '');
    _modalActivo = 'cantidad';
}

function cerrarModalCantidad() {
    document.getElementById('modalCantidad').classList.remove('abierto');
    _desbloquearScrollBody();
    _modalActivo = null;
    _mcCardActual = null;
    if (history.state && history.state.kukumitaModal === 'cantidad') {
        history.replaceState(null, '');
    }
}

function cambiarCantidadMC(delta) {
    _mcCantidadActual = Math.max(1, Math.min(_CARRITO_MAX_PIEZAS, _mcCantidadActual + delta));
    document.getElementById('mcNumCantidad').textContent = _mcCantidadActual;
    actualizarBotonesMC();
}

function actualizarBotonesMC() {
    document.getElementById('mcBtnMenos').disabled = _mcCantidadActual <= 1;
    document.getElementById('mcBtnMas').disabled = _mcCantidadActual >= _CARRITO_MAX_PIEZAS;
}

function confirmarAgregarCarrito() {
    if (!_mcCardActual) return;
    var card = _mcCardActual;
    var nombre = card.getAttribute('data-nombre') || card.querySelector('h3')?.textContent || 'Producto';
    var precioNum = card.getAttribute('data-precio') || '';
    var precioBazar = card.getAttribute('data-precio-bazar') || '';
    var imagenes = [];
    try { imagenes = JSON.parse(card.getAttribute('data-imagenes') || '[]'); } catch(e) {}
    var imgSrc = imagenes[0] || (card.querySelector('.img-contenedor-dinamico img')?.getAttribute('src')) || '';
    var enfoqueImg = card.getAttribute('data-enfoque-imagen') || '';
    var precioFinal = parseFloat(precioBazar || precioNum) || 0;

    // Verificar si ya está en el carrito
    var existente = carrito.find(function(i){ return i.nombre === nombre; });
    if (existente) {
        existente.cantidad = Math.min(_CARRITO_MAX_PIEZAS, existente.cantidad + _mcCantidadActual);
        mostrarToast('🛒 Cantidad actualizada en el carrito');
    } else {
        // Verificar límite de 20 productos diferentes
        if (carrito.length >= _CARRITO_MAX_PRODUCTOS) {
            mostrarToast('⚠️ Límite de 20 productos alcanzado');
            cerrarModalCantidad();
            return;
        }
        carrito.push({ nombre: nombre, precio: precioFinal, img: imgSrc, enfoque: enfoqueImg, cantidad: _mcCantidadActual });
        mostrarToast('✅ ' + nombre + ' añadido al carrito');
    }

    actualizarBurbuja();
    _guardarCarrito();
    cerrarModalCantidad();
}

// ── Burbuja flotante ──
function actualizarBurbuja() {
    var total = carrito.length;
    var burbuja = document.getElementById('burbujaCarrito');
    var badge = document.getElementById('burbujaBadge');
    if (!burbuja || !badge) return;

    // Badge: muestra el número solo cuando hay productos
    if (total > 0) {
        badge.textContent = total;
        badge.style.display = 'flex';
        badge.style.animation = 'none';
        badge.offsetWidth; // reflow para reiniciar animación
        badge.style.animation = 'badge-pop 0.35s cubic-bezier(.34,1.56,.64,1) both';
    } else {
        badge.style.display = 'none';
    }
    // La burbuja SIEMPRE es visible (nunca se oculta aquí)
    burbuja.style.removeProperty('display');
    burbuja.classList.add('visible');
}

// ── Pantalla de carrito ──
function abrirPantallaCarrito() {
    // Cerrar drawer sin usar cerrarDrawer() para evitar conflicto de history.back()
    var drawer = document.getElementById('drawer');
    var overlay = document.getElementById('drawerOverlay');
    if (drawer && drawer.classList.contains('activo')) {
        drawer.classList.remove('activo');
        if (overlay) overlay.classList.remove('activo');
        // Limpiar el estado del drawer del historial para que no interfiera
        if (history.state && history.state.kukumitaModal === 'drawer') {
            history.replaceState(null, '');
        }
    }
    // Limpiar cualquier estado de modal anterior que pudiera haber quedado colgado
    _modalActivo = null;
    try { renderizarCarrito(); } catch(e) { console.error('[Kukumita] Error en renderizarCarrito:', e); }
    var pantalla = document.getElementById('pantallaCarrito');
    if (!pantalla) return;
    // Si ya estaba abierta no hacer doble pushState
    if (pantalla.classList.contains('activa')) return;
    pantalla.classList.add('activa');
    _bloquearScrollBody();
    _modalActivo = 'carrito';
    // Ocultar burbuja mientras el carrito está abierto
    var burbuja = document.getElementById('burbujaCarrito');
    if (burbuja) burbuja.style.display = 'none';
    history.pushState({ kukumitaModal: 'carrito' }, '');
}

function cerrarPantallaCarrito() {
    var pantalla = document.getElementById('pantallaCarrito');
    if (!pantalla || !pantalla.classList.contains('activa')) return;
    pantalla.classList.remove('activa');
    _desbloquearScrollBody();
    _modalActivo = null;
    var burbuja = document.getElementById('burbujaCarrito');
    if (burbuja) { burbuja.style.removeProperty('display'); }
    actualizarBurbuja();
    if (history.state && history.state.kukumitaModal === 'carrito') {
        history.replaceState(null, '');
    }
}

// ── Calcula el total de descuento de los cupones aplicados sobre el carrito ──
function calcularDescuentoCupones(carritoItems) {
    var total = 0;
    _cuponesAplicados.forEach(function(c) {
        var precioBase = 0;
        if (c.productoIdx !== undefined && carritoItems[c.productoIdx]) {
            precioBase = carritoItems[c.productoIdx].precio || 0;
        } else if (carritoItems.length > 0) {
            precioBase = carritoItems[0].precio || 0;
        }
        if (c.tipo === 'porcentaje') {
            total += precioBase * (c.descuento / 100);
        } else {
            total += Math.min(c.descuento, precioBase);
        }
    });
    return total;
}

function renderizarCarrito() {
    var grid = document.getElementById('cartGrid');
    var vacio = document.getElementById('cartVacio');
    var totalZona = document.getElementById('cartTotalZona');
    var ctaZona = document.getElementById('cartCtaZona');
    var limiteMsg = document.getElementById('cartLimiteMsg');
    grid.innerHTML = '';

    if (carrito.length === 0) {
        vacio.style.display = 'block';
        totalZona.style.display = 'none';
        ctaZona.style.display = 'none';
        limiteMsg.classList.remove('visible');
        return;
    }

    vacio.style.display = 'none';
    totalZona.style.display = 'block';
    ctaZona.style.display = 'block';

    // Mostrar/ocultar mensaje de límite
    limiteMsg.classList.toggle('visible', carrito.length >= _CARRITO_MAX_PRODUCTOS);

    var total = 0;
    carrito.forEach(function(item, idx) {
        total += item.precio * item.cantidad;
        var div = document.createElement('div');
        div.className = 'cart-card';

        var _enfoqueCart = _objectPositionDesdeEnfoque(item.enfoque);
        var _estiloCart = _enfoqueCart ? ' style="object-position:' + _enfoqueCart + ';"' : '';
        var imgHtml = item.img
            ? '<img class="cart-card-img" src="' + item.img + '" alt="' + item.nombre + '"' + _estiloCart + ' onerror="this.style.background=\'#f0eae4\'; this.src=\'\';">'
            : '<div class="cart-card-img" style="background:#f0eae4; display:flex; align-items:center; justify-content:center; font-size:2rem;">🕯️</div>';

        var subtotal = item.precio ? '$' + (item.precio * item.cantidad).toFixed(0) + ' MXN' : '';

        div.innerHTML =
            '<button class="btn-quitar-cart" onclick="quitarDelCarrito(' + idx + ')">✕</button>' +
            imgHtml +
            '<div class="cart-card-info">' +
            '<div class="cart-card-nombre">' + item.nombre + '</div>' +
            (item.precio ? '<div class="cart-card-precio">$' + item.precio + ' MXN c/u</div>' : '') +
            // Controles de cantidad editables
            '<div style="display:flex; align-items:center; gap:6px; margin-top:6px;">' +
            '<button onclick="cambiarCantidadCarrito(' + idx + ',-1)" style="width:26px;height:26px;border-radius:50%;background:#8c7565;color:white;border:none;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center;line-height:1;flex-shrink:0;" ' + (item.cantidad <= 1 ? 'disabled style="width:26px;height:26px;border-radius:50%;background:#d9cfc8;color:white;border:none;font-size:16px;cursor:default;display:flex;align-items:center;justify-content:center;line-height:1;flex-shrink:0;"' : '') + '>−</button>' +
            '<span style="font-size:14px;font-weight:800;color:#362a22;min-width:22px;text-align:center;" id="cartQty_' + idx + '">' + item.cantidad + '</span>' +
            '<button onclick="cambiarCantidadCarrito(' + idx + ',1)" style="width:26px;height:26px;border-radius:50%;background:#8c7565;color:white;border:none;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center;line-height:1;flex-shrink:0;" ' + (item.cantidad >= _CARRITO_MAX_PIEZAS ? 'disabled style="width:26px;height:26px;border-radius:50%;background:#d9cfc8;color:white;border:none;font-size:16px;cursor:default;display:flex;align-items:center;justify-content:center;line-height:1;flex-shrink:0;"' : '') + '>+</button>' +
            '</div>' +
            (item.precio ? '<div style="font-size:0.8rem; color:#2e7d32; font-weight:700; margin-top:4px;" id="cartSub_' + idx + '">Subtotal: ' + subtotal + '</div>' : '') +
            '</div>';
        grid.appendChild(div);
    });

    // ── Cupones y total — delegado a _renderizarZonaCupones() ──
    _renderizarZonaCupones();

    // ── Poblar selector de producto para cupón ──
    var selectorZona = document.getElementById('cartCuponSelectorZona');
    var selectEl     = document.getElementById('cartCuponProductoSelect');
    if (selectorZona) selectorZona.style.display = (_cuponesAplicados.length > 0 && carrito.length > 0) ? 'block' : 'none';
    if (selectEl) {
        selectEl.innerHTML = '<option value="">— Elige un producto —</option>';
        carrito.forEach(function(item, idx) {
            var opt = document.createElement('option');
            opt.value = idx;
            var precioUnidad = item.precio ? '$' + item.precio + ' MXN' : 'Sin precio';
            opt.textContent = item.nombre + ' (' + item.cantidad + ' pza' + (item.cantidad !== 1 ? 's' : '') + ' · ' + precioUnidad + ' c/u)';
            selectEl.appendChild(opt);
        });
        var yaAsignado = _cuponesAplicados.find(function(c) { return c.productoIdx !== undefined; });
        if (yaAsignado) selectEl.value = yaAsignado.productoIdx;
        selectEl.onchange = function() { asignarCuponAProducto(parseInt(this.value)); };
    }

    // ── Total con descuento ──
    var descuentoTotal = calcularDescuentoCupones(carrito);
    var hayDescuento   = descuentoTotal > 0;
    var displayTotal   = Math.max(0, total - descuentoTotal);
    document.getElementById('cartTotalValor').textContent = displayTotal > 0 ? '$' + displayTotal.toFixed(0) + ' MXN' : 'Precio por cotizar';
    if (hayDescuento) document.getElementById('cartTotalValor').title = 'Precio original: $' + total.toFixed(0) + ' MXN';
}

function quitarDelCarrito(idx) {
    carrito.splice(idx, 1);
    _guardarCarrito();
    actualizarBurbuja();
    renderizarCarrito();
}

function cambiarCantidadCarrito(idx, delta) {
    if (!carrito[idx]) return;
    var nueva = Math.max(1, Math.min(_CARRITO_MAX_PIEZAS, carrito[idx].cantidad + delta));
    carrito[idx].cantidad = nueva;
    _guardarCarrito();
    renderizarCarrito();
}

// ── Botón pedir cotización con link compartible + anti-spam ──
function pedirCotizacionWA() {
    if (carrito.length === 0) { mostrarToast('Tu carrito está vacío'); return; }

    var ahora = Date.now();
    if (ahora - _cotizacionUltimoEnvio < _cotizacionCooldown) {
        var segsRestantes = Math.ceil((_cotizacionCooldown - (ahora - _cotizacionUltimoEnvio)) / 1000);
        mostrarToast('⏳ Espera ' + segsRestantes + ' segundos antes de volver a enviar');
        return;
    }
    _cotizacionUltimoEnvio = ahora;

    // Construir el link compartible con los productos del carrito
    var baseUrl = window.location.origin + window.location.pathname;
    var params = carrito.map(function(item) {
        return 'p=' + encodeURIComponent(item.nombre) + '&q=' + item.cantidad + '&pr=' + item.precio;
    }).join('&');
    var linkCarrito = baseUrl + '?' + params + '#carrito';

    // Calcular total
    var total = carrito.reduce(function(sum, i){ return sum + i.precio * i.cantidad; }, 0);

    // Construir mensaje
    var lineas = ['Hola, me gustaría pedir una cotización de los siguientes productos de Velas Kukumita:\n'];
    carrito.forEach(function(item, i) {
        lineas.push((i+1) + '. *' + item.nombre + '*');
        lineas.push('   Cantidad: ' + item.cantidad + ' piezas');
        if (item.precio) lineas.push('   Precio unitario: $' + item.precio + ' MXN');
        if (item.precio) lineas.push('   Subtotal: $' + (item.precio * item.cantidad).toFixed(0) + ' MXN');
    });
    if (total > 0) lineas.push('\n*Total estimado: $' + total.toFixed(0) + ' MXN*');
    lineas.push('\n🔗 Ver mi selección: ' + linkCarrito);

    var mensaje = lineas.join('\n');
    var btn = document.getElementById('btnPedirCotizacion');
    btn.disabled = true;
    btn.textContent = '⏳ Enviando...';
    setTimeout(function() {
        window.open('https://wa.me/' + CONFIG.WHATSAPP + '?text=' + encodeURIComponent(mensaje), '_blank');
        btn.disabled = false;
        btn.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.890-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg> Pedir Cotización por WhatsApp';
    }, 800);
}

// ══════════════════════════════════════════════════════════════════════
// SISTEMA DE CUPONES KUKUMITA v2
// - Cupones activos + cupones usados (historial)
// - Persistencia en Firestore por usuario Google
// - Modal de detalle al tocar un cupón
// - Visibles en el carrito aunque esté vacío
// ══════════════════════════════════════════════════════════════════════

var _cuponesAplicados = []; // [{codigo, descuento, descripcion, tipo, origen, fechaObtenido}]
var _cuponesUsados    = []; // [{codigo, descuento, descripcion, tipo, origen, fechaObtenido, fechaUsado}]

// Catálogo de cupones válidos (lado cliente)
var _catalogoCupones = {
    'ZONA15':        { descuento: 15, tipo: 'porcentaje', descripcion: '15% de descuento en 1 pieza', origen: 'Zona Interactiva — Biografía', icono: '🎉' },
    'BIENVENIDA10':  { descuento: 10, tipo: 'porcentaje', descripcion: '10% de descuento en 1 pieza', origen: 'Bienvenida',                   icono: '🎁' }
};

// ── Fingerprint ligero para anti-abuso en dispositivo ──
function _generarFingerprint() {
    var nav = window.navigator;
    var parts = [nav.language||'', nav.platform||'', window.screen.width+'x'+window.screen.height,
                 String(nav.hardwareConcurrency||0), Intl.DateTimeFormat().resolvedOptions().timeZone||''];
    var str = parts.join('|'), hash = 0;
    for (var i = 0; i < str.length; i++) { hash = ((hash << 5) - hash) + str.charCodeAt(i); hash |= 0; }
    return 'fp_' + Math.abs(hash).toString(36);
}
function _getStorageKey(codigo)    { return 'kuku_cupon_'  + codigo.toUpperCase() + '_' + _generarFingerprint(); }
function _getStorageKeyUsado(cod)  { return 'kuku_usado_'  + cod.toUpperCase()    + '_' + _generarFingerprint(); }

function _cuponYaUsado(codigo) {
    try { var raw = localStorage.getItem(_getStorageKey(codigo)); if (!raw) return false; var d = JSON.parse(raw); return !!(d.ts && d.fp); } catch(e) { return false; }
}
function _marcarCuponUsado(codigo) {
    try { localStorage.setItem(_getStorageKey(codigo), JSON.stringify({ codigo: codigo.toUpperCase(), fp: _generarFingerprint(), ts: Date.now(), ua: (navigator.userAgent||'').substring(0,80) })); } catch(e) {}
}
function _cuponEnCarritoActual(codigo) {
    return _cuponesAplicados.some(function(c) { return c.codigo === codigo.toUpperCase(); });
}

// ── Cargar historial de usados desde localStorage ──
function _cargarHistorialUsados() {
    try {
        var raw = localStorage.getItem('kuku_cupones_usados');
        if (raw) _cuponesUsados = JSON.parse(raw);
    } catch(e) {}
}
function _guardarHistorialUsados() {
    try { localStorage.setItem('kuku_cupones_usados', JSON.stringify(_cuponesUsados)); } catch(e) {}
}
function _moverCuponAUsados(codigo) {
    var idx = _cuponesAplicados.findIndex(function(c){ return c.codigo === codigo; });
    if (idx !== -1) {
        var c = _cuponesAplicados.splice(idx, 1)[0];
        c.fechaUsado = new Date().toLocaleDateString('es-MX', { year:'numeric', month:'long', day:'numeric' });
        _cuponesUsados.unshift(c);
        _guardarHistorialUsados();
    }
}

// Inicializar historial al arrancar
_ready(function() { _cargarHistorialUsados(); });

// ── Modal de detalle de cupón ──
(function() {
    var _modal = null;
    function _crearModal() {
        if (_modal) return;
        _modal = document.createElement('div');
        _modal.id = 'modalDetalleCupon';
        _modal.style.cssText = 'display:none;position:fixed;inset:0;z-index:20000;background:rgba(0,0,0,0.55);backdrop-filter:blur(3px);align-items:center;justify-content:center;padding:20px;';
        _modal.innerHTML =
            '<div style="background:#fff;border-radius:20px;max-width:380px;width:100%;padding:28px 24px;box-shadow:0 16px 48px rgba(0,0,0,0.22);position:relative;animation:submenuFadeIn 0.2s ease;">' +
            '<button onclick="cerrarDetalleCupon()" style="position:absolute;top:14px;right:14px;background:#f5ede8;border:none;border-radius:50%;width:32px;height:32px;font-size:16px;cursor:pointer;color:#8c7565;">✕</button>' +
            '<div id="detalleCuponContenido"></div>' +
            '</div>';
        _modal.addEventListener('click', function(e){ if(e.target===_modal) cerrarDetalleCupon(); });
        document.body.appendChild(_modal);
    }
    window.abrirDetalleCupon = function(codigo, esUsado) {
        _crearModal();
        var lista = esUsado ? _cuponesUsados : _cuponesAplicados;
        var c = lista.find(function(x){ return x.codigo === codigo; });
        if (!c) return;
        var def = _catalogoCupones[c.codigo] || {};
        var icono = def.icono || '🎟️';
        var colorFondo = esUsado ? '#f5f5f5' : 'linear-gradient(135deg,#fdf3e7,#fae8d0)';
        var colorBorde = esUsado ? '#ddd'    : '#e8c89a';
        var html =
            '<div style="text-align:center;margin-bottom:20px;">' +
            '<div style="font-size:3rem;margin-bottom:8px;">' + icono + '</div>' +
            '<h3 style="font-size:1.3rem;font-weight:900;color:#362a22;margin:0 0 4px;letter-spacing:1px;">' + c.codigo + '</h3>' +
            '<span style="font-size:0.78rem;font-weight:700;color:' + (esUsado?'#999':'#8c7565') + ';text-transform:uppercase;letter-spacing:0.8px;">' +
            (esUsado ? '✅ Cupón utilizado' : '✨ Cupón activo') + '</span>' +
            '</div>' +
            '<div style="background:' + colorFondo + ';border:2px solid ' + colorBorde + ';border-radius:14px;padding:16px 18px;margin-bottom:16px;">' +
            '<p style="font-size:1.1rem;font-weight:900;color:#362a22;margin:0 0 6px;text-align:center;">' +
            c.descuento + (c.tipo==='porcentaje'?'% de descuento':' MXN de descuento') + ' en 1 pieza' +
            '</p>' +
            '<p style="font-size:0.82rem;color:#8c7565;margin:0;text-align:center;">' + (c.descripcion||'') + '</p>' +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:8px;">' +
            '<div style="display:flex;gap:10px;align-items:flex-start;">' +
            '<span style="font-size:1rem;flex-shrink:0;">📍</span>' +
            '<div><p style="font-size:0.78rem;font-weight:700;color:#aaa;margin:0 0 2px;text-transform:uppercase;letter-spacing:0.6px;">Dónde lo obtuviste</p>' +
            '<p style="font-size:0.88rem;color:#5c4d43;margin:0;font-weight:600;">' + (c.origen || def.origen || 'Desconocido') + '</p></div>' +
            '</div>' +
            (c.fechaObtenido ? '<div style="display:flex;gap:10px;align-items:flex-start;"><span style="font-size:1rem;flex-shrink:0;">📅</span><div><p style="font-size:0.78rem;font-weight:700;color:#aaa;margin:0 0 2px;text-transform:uppercase;letter-spacing:0.6px;">Fecha obtenido</p><p style="font-size:0.88rem;color:#5c4d43;margin:0;font-weight:600;">' + c.fechaObtenido + '</p></div></div>' : '') +
            (esUsado && c.fechaUsado ? '<div style="display:flex;gap:10px;align-items:flex-start;"><span style="font-size:1rem;flex-shrink:0;">🗓️</span><div><p style="font-size:0.78rem;font-weight:700;color:#aaa;margin:0 0 2px;text-transform:uppercase;letter-spacing:0.6px;">Fecha utilizado</p><p style="font-size:0.88rem;color:#5c4d43;margin:0;font-weight:600;">' + c.fechaUsado + '</p></div></div>' : '') +
            '</div>';
        if (!esUsado) {
            html += '<button onclick="cerrarDetalleCupon()" style="width:100%;margin-top:20px;background:linear-gradient(135deg,#8c7565,#5c4d43);color:white;border:none;border-radius:999px;padding:13px;font-size:0.95rem;font-weight:800;cursor:pointer;font-family:inherit;">Entendido ✓</button>';
        } else {
            html += '<div style="margin-top:18px;text-align:center;padding:10px 14px;background:#f9f5f2;border-radius:10px;"><p style="font-size:0.8rem;color:#9a8878;margin:0;font-style:italic;">Este cupón ya fue utilizado, pero lo guardamos como recuerdo 🕯️</p></div>' +
                    '<button onclick="cerrarDetalleCupon()" style="width:100%;margin-top:14px;background:#e8ddd5;color:#5c4d43;border:none;border-radius:999px;padding:13px;font-size:0.95rem;font-weight:800;cursor:pointer;font-family:inherit;">Cerrar</button>';
        }
        document.getElementById('detalleCuponContenido').innerHTML = html;
        _modal.style.display = 'flex';
        _bloquearScrollBody();
    };
    window.cerrarDetalleCupon = function() {
        if (_modal) _modal.style.display = 'none';
        _desbloquearScrollBody();
    };
})();

// ── Aplicar cupón manual (por código) ──
function aplicarCuponManual() {
    var inputEl = document.getElementById('inputCuponManual');
    if (!inputEl) return;
    var codigo  = (inputEl.value || '').trim().toUpperCase();
    if (!codigo) { mostrarToast('Escribe un código de cupón'); return; }

    var def = _catalogoCupones[codigo];
    if (!def) { mostrarToast('❌ Código no válido o no reconocido'); return; }
    if (_cuponEnCarritoActual(codigo)) { mostrarToast('🎟️ Ese cupón ya está aplicado'); return; }
    if (_cuponYaUsado(codigo)) { mostrarToast('⚠️ Este cupón ya fue usado anteriormente'); return; }

    var fechaHoy = new Date().toLocaleDateString('es-MX', { year:'numeric', month:'long', day:'numeric' });
    _cuponesAplicados.push({
        codigo:        codigo,
        descuento:     def.descuento,
        descripcion:   def.descripcion,
        tipo:          def.tipo,
        origen:        def.origen || 'Código manual',
        fechaObtenido: fechaHoy
    });
    _marcarCuponUsado(codigo);
    _guardarCuponFirestore(codigo, def, fechaHoy);
    inputEl.value = '';
    mostrarToast('✅ Cupón ' + codigo + ' aplicado');
    renderizarCarrito();
}

function quitarCupon(codigo) {
    _cuponesAplicados = _cuponesAplicados.filter(function(c) { return c.codigo !== codigo; });
    renderizarCarrito();
}

// ── Renderizar cupones en el carrito (activos + historial usados) ──
// Este bloque reemplaza la lógica de renderizarCarrito relacionada con cupones.
// Se llama desde renderizarCarrito() al final del bloque de cupones.
function _renderizarZonaCupones() {
    var cuponesZona  = document.getElementById('cartCuponesZona');
    var cuponesLista = document.getElementById('cartCuponesLista');
    var cuponDesc    = document.getElementById('cartCuponDesc');
    if (!cuponesZona || !cuponesLista) return;

    // Mostrar la zona si hay cupones activos O si hay historial de usados
    var hayAlgo = _cuponesAplicados.length > 0 || _cuponesUsados.length > 0;
    cuponesZona.style.display = hayAlgo ? 'block' : 'none';

    cuponesLista.innerHTML = '';

    // ── Cupones activos ──
    if (_cuponesAplicados.length === 0) {
        var p = document.createElement('p');
        p.style.cssText = 'font-size:0.8rem;color:#b09080;margin:0 0 8px;';
        p.textContent   = 'No tienes cupones activos.';
        cuponesLista.appendChild(p);
    } else {
        _cuponesAplicados.forEach(function(c) {
            var productoInfo = c.productoIdx !== undefined && carrito[c.productoIdx]
                ? ('→ aplica a 1 pieza de "' + carrito[c.productoIdx].nombre + '"')
                : (c.productoIdx === undefined ? '→ selecciona un producto abajo' : '→ producto eliminado');
            var el = document.createElement('div');
            el.style.cssText = 'display:flex;align-items:flex-start;justify-content:space-between;background:#fff;border:1.5px solid #e8c89a;border-radius:10px;padding:8px 12px;gap:8px;cursor:pointer;transition:border-color 0.2s;';
            el.onmouseover = function(){ this.style.borderColor='#c9a98a'; };
            el.onmouseout  = function(){ this.style.borderColor='#e8c89a'; };
            el.innerHTML =
                '<div style="flex:1;min-width:0;" onclick="abrirDetalleCupon(\'' + c.codigo + '\',false)">' +
                '<span style="font-size:0.85rem;font-weight:800;color:#362a22;">🎟️ ' + c.codigo + '</span>' +
                '<span style="font-size:0.75rem;color:#8c7565;display:block;margin-top:1px;">' + c.descripcion + ' — ' + c.descuento + (c.tipo==='porcentaje'?'%':' MXN') + '</span>' +
                '<span style="font-size:0.72rem;color:#a07850;display:block;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + productoInfo + '</span>' +
                '<span style="font-size:0.68rem;color:#c9a98a;display:block;margin-top:2px;">Toca para ver detalles →</span>' +
                '</div>' +
                '<button onclick="event.stopPropagation();quitarCupon(\'' + c.codigo + '\')" style="background:#f5e8e0;border:none;border-radius:50%;width:26px;height:26px;min-width:26px;font-size:12px;cursor:pointer;color:#8c7565;display:flex;align-items:center;justify-content:center;margin-top:2px;flex-shrink:0;">✕</button>';
            cuponesLista.appendChild(el);
        });
    }

    // ── Historial de cupones usados ──
    if (_cuponesUsados.length > 0) {
        var sep = document.createElement('div');
        sep.style.cssText = 'margin:12px 0 8px;display:flex;align-items:center;gap:8px;';
        sep.innerHTML = '<div style="flex:1;height:1px;background:#e8ddd5;"></div>' +
            '<span style="font-size:0.72rem;font-weight:700;color:#bbb;text-transform:uppercase;letter-spacing:0.7px;white-space:nowrap;">Cupones utilizados</span>' +
            '<div style="flex:1;height:1px;background:#e8ddd5;"></div>';
        cuponesLista.appendChild(sep);

        _cuponesUsados.forEach(function(c) {
            var el = document.createElement('div');
            el.style.cssText = 'display:flex;align-items:center;justify-content:space-between;background:#fafafa;border:1.5px solid #eee;border-radius:10px;padding:8px 12px;gap:8px;cursor:pointer;opacity:0.72;transition:opacity 0.2s;';
            el.onmouseover = function(){ this.style.opacity='1'; };
            el.onmouseout  = function(){ this.style.opacity='0.72'; };
            el.onclick = function(){ abrirDetalleCupon(c.codigo, true); };
            el.innerHTML =
                '<div style="flex:1;min-width:0;">' +
                '<span style="font-size:0.83rem;font-weight:800;color:#999;">✅ ' + c.codigo + '</span>' +
                '<span style="font-size:0.72rem;color:#bbb;display:block;margin-top:1px;">' + c.descripcion + '</span>' +
                '<span style="font-size:0.68rem;color:#c9a98a;display:block;margin-top:2px;">Toca para ver detalles →</span>' +
                '</div>';
            cuponesLista.appendChild(el);
        });
    }

    // Descuento total
    var descuentoTotal = calcularDescuentoCupones(carrito);
    if (cuponDesc) cuponDesc.textContent = descuentoTotal > 0 ? ('Ahorro: $' + descuentoTotal.toFixed(0) + ' MXN') : '';
}

function asignarCuponAProducto(idx) {
    if (isNaN(idx) || idx < 0 || idx >= carrito.length) return;
    // Asignar a todos los cupones sin producto (o reasignar todos si ya tienen)
    _cuponesAplicados.forEach(function(c) {
        c.productoIdx = idx;
    });
    var preview = document.getElementById('cartCuponSelectorPreview');
    if (preview && carrito[idx]) {
        var item = carrito[idx];
        var precioBase = item.precio || 0;
        var cupon = _cuponesAplicados[0];
        var ahorro = cupon
            ? (cupon.tipo === 'porcentaje'
                ? (precioBase * cupon.descuento / 100).toFixed(0)
                : Math.min(cupon.descuento, precioBase).toFixed(0))
            : 0;
        preview.style.display = 'block';
        preview.textContent = '✅ Descuento de $' + ahorro + ' MXN aplicado a 1 pieza de "' + item.nombre + '"';
    }
    renderizarCarrito();
}

// ══════════════════════════════════════════════════════════════════════
// SUBMENÚS DE IMAGEN Y TÍTULO
// ══════════════════════════════════════════════════════════════════════

// Animación CSS para submenús
(function() {
    var style = document.createElement('style');
    style.textContent = '@keyframes submenuFadeIn { from { opacity:0; transform:translateX(-50%) translateY(-8px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }';
    document.head.appendChild(style);
})();

function toggleSubmenuPerfil(tipo) {
    var ids = { imagen: 'submenuImagen', titulo: 'submenuTitulo' };
    var otroIds = { imagen: 'submenuTitulo', titulo: 'submenuImagen' };
    var el = document.getElementById(ids[tipo]);
    var otro = document.getElementById(otroIds[tipo]);
    if (!el) return;
    // Cerrar el otro
    if (otro) otro.style.display = 'none';
    el.style.display = (el.style.display === 'none' || el.style.display === '') ? 'block' : 'none';
}

function cerrarSubmenus() {
    ['submenuImagen', 'submenuTitulo'].forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
}

// Cerrar submenús al hacer clic fuera
document.addEventListener('click', function(e) {
    if (!e.target.closest('#imgPerfilBtn') &&
        !e.target.closest('#submenuImagen') &&
        !e.target.closest('#tituloVelasKukumita') &&
        !e.target.closest('#submenuTitulo')) {
        cerrarSubmenus();
    }
});

// Cerrar modal de cantidad al hacer clic en el fondo
_ready(function() {
    var _mc = document.getElementById('modalCantidad');
    if (_mc) _mc.addEventListener('click', function(e) { if (e.target === this) cerrarModalCantidad(); });
    actualizarBurbuja();
});

// ══════════════════════════════════════════════════════
// LÓGICA DEL SUBMENU DE COMPARTIR
// ══════════════════════════════════════════════════════
var _scUrlActual = '';
var _scNombreActual = '';

function abrirSubmenuCompartir(url, nombre) {
    _scUrlActual = url;
    _scNombreActual = nombre || 'Producto';
    var linkEl = document.getElementById('scLinkTexto');
    if (linkEl) linkEl.textContent = url;
    document.getElementById('submenuCompartir').classList.add('abierto');
    _bloquearScrollBody();
}

function cerrarSubmenuCompartir() {
    document.getElementById('submenuCompartir').classList.remove('abierto');
    _desbloquearScrollBody();
}

// ── Helper: devuelve la URL del Cloudflare Worker si está configurado,
//    o la URL normal de la página en caso contrario.
//    El worker sirve las meta tags OG correctas para que WhatsApp/Facebook
//    muestren la imagen del producto al pegar el link.
function _urlOG(urlPaginaReal) {
    if (!OG_WORKER_URL || !OG_WORKER_URL.trim()) return urlPaginaReal;
    try {
        var urlObj = new URL(urlPaginaReal);
        var producto = urlObj.searchParams.get('producto');
        if (!producto && urlObj.hash) {
            var m = urlObj.hash.match(/[?&]producto=([^&]+)/);
            if (m) producto = decodeURIComponent(m[1]);
        }
        if (!producto) return urlPaginaReal;
        return OG_WORKER_URL.replace(/\/$/, '') + '/?producto=' + encodeURIComponent(producto);
    } catch(e) {
        return urlPaginaReal;
    }
}

function copiarLinkProducto() {
    var urlACopiar = _urlOG(_scUrlActual);
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(urlACopiar).then(function() {
            mostrarToast('✅ ¡Link copiado al portapapeles!');
        }).catch(function() {
            _copiarFallback(urlACopiar);
        });
    } else {
        _copiarFallback(urlACopiar);
    }
}

function _copiarFallback(texto) {
    var ta = document.createElement('textarea');
    ta.value = texto;
    ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); mostrarToast('✅ ¡Link copiado!'); } catch(e) {}
    document.body.removeChild(ta);
}

function compartirEnWhatsApp() {
    var texto = encodeURIComponent('🕯️ Mira este producto de Velas Kukumita: ' + _scNombreActual + '\n' + _urlOG(_scUrlActual));
    window.open('https://wa.me/?text=' + texto, '_blank');
}

function compartirEnFacebook() {
    var url = encodeURIComponent(_urlOG(_scUrlActual));
    window.open('https://www.facebook.com/sharer/sharer.php?u=' + url, '_blank', 'width=600,height=400');
}

function compartirEnInstagram() {
    // Instagram no tiene share URL directa, copiamos el link
    copiarLinkProducto();
    mostrarToast('📸 Link copiado — pégalo en tu historia de Instagram');
}

// Cerrar al hacer clic en el fondo
_ready(function() {
    var _sc = document.getElementById('submenuCompartir');
    if (_sc) _sc.addEventListener('click', function(e) { if (e.target === this) cerrarSubmenuCompartir(); });
});

// ══════════════════════════════════════════════════════════════════════
// FIRESTORE — cupones y favoritos vinculados al usuario Google
// Reglas necesarias en Firebase Console (Firestore Rules):
//
//   rules_version = '2';
//   service cloud.firestore {
//     match /databases/{database}/documents {
//       match /productos/{document} {
//         allow read: if true;
//         allow write: if false;
//       }
//       // Cada usuario solo lee y escribe su propio perfil
//       match /usuarios/{userId}/{document=**} {
//         allow read, write: if request.auth != null && request.auth.uid == userId;
//       }
//     }
//   }
//
// ══════════════════════════════════════════════════════════════════════

var _db = null;

_ready(function() {
    try {
        if (typeof firebase !== 'undefined' && firebase.firestore) {
            _db = firebase.firestore();
        }
    } catch(e) { console.warn('Firestore no disponible:', e); }
});

function _guardarCuponFirestore(codigo, cupDef, fechaObtenido) {
    if (!_db) return;
    try {
        var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
        if (!user) return;
        _db.collection('usuarios').doc(user.uid)
           .collection('cupones').doc(codigo.toUpperCase())
           .set({
               codigo:        codigo.toUpperCase(),
               descuento:     cupDef.descuento,
               tipo:          cupDef.tipo,
               descripcion:   cupDef.descripcion,
               origen:        cupDef.origen || 'desconocido',
               fechaObtenido: fechaObtenido || new Date().toISOString(),
               usado:         false
           }, { merge: true });
    } catch(e) { console.warn('Error guardando cupón:', e); }
}

function _cargarCuponesFirestore(uid) {
    if (!_db || !uid) return;
    _db.collection('usuarios').doc(uid).collection('cupones').get()
       .then(function(snap) {
           snap.forEach(function(doc) {
               var d = doc.data();
               if (d.usado) {
                   // Agregar al historial de usados si no está ya
                   var yaEsta = _cuponesUsados.some(function(c){ return c.codigo === d.codigo; });
                   if (!yaEsta) {
                       _cuponesUsados.push({
                           codigo:        d.codigo,
                           descuento:     d.descuento,
                           tipo:          d.tipo,
                           descripcion:   d.descripcion,
                           origen:        d.origen,
                           fechaObtenido: d.fechaObtenido,
                           fechaUsado:    d.usadoEn || ''
                       });
                       _guardarHistorialUsados();
                   }
               } else {
                   // Agregar a activos si no está ya
                   var yaEstaA = _cuponesAplicados.some(function(c){ return c.codigo === d.codigo; });
                   if (!yaEstaA) {
                       _cuponesAplicados.push({
                           codigo:        d.codigo,
                           descuento:     d.descuento,
                           tipo:          d.tipo,
                           descripcion:   d.descripcion,
                           origen:        d.origen,
                           fechaObtenido: d.fechaObtenido
                       });
                   }
               }
           });
           renderizarCarrito();
       })
       .catch(function(e){ console.warn('Error cargando cupones Firestore:', e); });
}

function _cargarFavoritosFirestore(uid) {
    if (!_db || !uid) return;
    _db.collection('usuarios').doc(uid).get().then(function(doc) {
        if (doc.exists) {
            var d = doc.data();
            if (d.favoritos && Array.isArray(d.favoritos)) {
                var localFavs = [];
                try { localFavs = JSON.parse(localStorage.getItem('velas-favoritos') || '[]'); } catch(e) {}
                var merged = Array.from(new Set(localFavs.concat(d.favoritos)));
                localStorage.setItem('velas-favoritos', JSON.stringify(merged));
                if (typeof syncBotonesLike === 'function') syncBotonesLike();
            }
        }
    }).catch(function(){});
}

// Hook al onAuthStateChanged existente: cargar datos cuando el usuario inicia sesión
(function() {
    _ready(function() {
        var _intentos = 0;
        var _esperar = setInterval(function() {
            _intentos++;
            if (typeof auth !== 'undefined' && auth.onAuthStateChanged) {
                clearInterval(_esperar);
                auth.onAuthStateChanged(function(user) {
                    if (user) {
                        setTimeout(function() {
                            _cargarCuponesFirestore(user.uid);
                            _cargarFavoritosFirestore(user.uid);
                        }, 600);
                    }
                });
            }
            if (_intentos > 40) clearInterval(_esperar);
        }, 250);
    });
})();


// ══════════════════════════════════════════════════════════════════════
// WHATSAPP CARRITO — incluir cupones en el mensaje
// ══════════════════════════════════════════════════════════════════════
(function() {
    var _origWA = window.pedirCotizacionWA;
    window.pedirCotizacionWA = function() {
        if (carrito.length === 0) { mostrarToast('Tu carrito está vacío'); return; }

        var ahora = Date.now();
        if (typeof _cotizacionUltimoEnvio !== 'undefined' && typeof _cotizacionCooldown !== 'undefined') {
            if (ahora - _cotizacionUltimoEnvio < _cotizacionCooldown) {
                var segs = Math.ceil((_cotizacionCooldown - (ahora - _cotizacionUltimoEnvio)) / 1000);
                mostrarToast('⏳ Espera ' + segs + ' segundos antes de volver a enviar');
                return;
            }
            _cotizacionUltimoEnvio = ahora;
        }

        var baseUrl     = window.location.origin + window.location.pathname;
        var params      = carrito.map(function(i){ return 'p='+encodeURIComponent(i.nombre)+'&q='+i.cantidad+'&pr='+i.precio; }).join('&');
        var linkCarrito = baseUrl + '?' + params + '#carrito';
        var total       = carrito.reduce(function(s,i){ return s+(i.precio||0)*i.cantidad; }, 0);
        var descuento   = (typeof calcularDescuentoCupones==='function') ? calcularDescuentoCupones(carrito) : 0;

        var lineas = ['Hola, me gustaría pedir una cotización de los siguientes productos de Velas Kukumita:\n'];
        carrito.forEach(function(item, i) {
            lineas.push((i+1)+'. *'+item.nombre+'*');
            lineas.push('   Cantidad: '+item.cantidad+' piezas');
            if (item.precio) lineas.push('   Precio unitario: $'+item.precio+' MXN');
            if (item.precio) lineas.push('   Subtotal: $'+(item.precio*item.cantidad).toFixed(0)+' MXN');
        });
        if (total > 0) lineas.push('\n*Total estimado: $'+total.toFixed(0)+' MXN*');

        if (_cuponesAplicados && _cuponesAplicados.length > 0) {
            lineas.push('\n🎟️ *Cupones aplicados:*');
            _cuponesAplicados.forEach(function(c) {
                var prod = (c.productoIdx!==undefined && carrito[c.productoIdx]) ? ' (en "'+carrito[c.productoIdx].nombre+'")' : '';
                lineas.push('   • '+c.codigo+' — '+c.descuento+(c.tipo==='porcentaje'?'%':' MXN')+prod);
            });
            if (descuento > 0) lineas.push('   _Ahorro: $'+descuento.toFixed(0)+' MXN_');
            var conDesc = Math.max(0, total - descuento);
            if (conDesc > 0) lineas.push('*Total con descuento: $'+conDesc.toFixed(0)+' MXN*');
        }
        lineas.push('\n🔗 Ver mi selección: '+linkCarrito);

        var mensaje = lineas.join('\n');
        var btn = document.getElementById('btnPedirCotizacion');
        if (btn) { btn.disabled=true; btn.textContent='⏳ Enviando...'; }
        setTimeout(function() {
            window.open('https://wa.me/' + CONFIG.WHATSAPP + '?text='+encodeURIComponent(mensaje), '_blank');
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.890-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg> Pedir Cotización por WhatsApp';
            }
        }, 800);
    };
})();

// ══════════════════════════════════════════════════════════════════
// FILTRO RÁPIDO POR EVENTO (carrusel "Busca por Evento")
// ══════════════════════════════════════════════════════════════════
(function() {
    // Normaliza slugs: quita acentos, espacios→guion, todo minúsculas
    function _normSlug(s) {
        return (s || '').toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, '-')
            .replace(/[^a-z0-9-]/g, '');
    }

    window.filtrarPorEventoCarrusel = function(btnPulsado, evento) {
        // Marcar botón activo
        document.querySelectorAll('.btn-evento-carrusel').forEach(function(b) {
            b.classList.remove('activo-evento');
        });
        btnPulsado.classList.add('activo-evento');

        // Activar modo "Mostrar Todo" para que todas las cards sean candidatas
        if (typeof window.cambiarModoVelas === 'function') {
            window.cambiarModoVelas('mostrar_todo');
        }

        if (evento === 'todos') {
            // Sin filtro de evento adicional — el modo mostrar_todo ya muestra todo
            return;
        }

        // Pequeño retardo para que cambiarModoVelas termine de mostrar las cards
        setTimeout(function() {
            var slugFiltro = _normSlug(evento);
            var cards = document.querySelectorAll('#gridProductos .card-dinamica');
            var hay = false;
            cards.forEach(function(card) {
                var dataEvento = (card.getAttribute('data-evento') || '').toLowerCase();
                // data-evento es multi-valor separado por |
                var slugs = dataEvento.split('|').map(_normSlug).filter(Boolean);
                var coincide = slugs.includes(slugFiltro);
                card.classList.toggle('oculto', !coincide);
                card.classList.remove('paginacion-oculto');
                if (coincide) hay = true;
            });

            // Actualizar paginación
            if (typeof window.actualizarPaginacion === 'function') {
                window.actualizarPaginacion();
            }
        }, 60);
    };

    // Ocultar/mostrar gradientes y botones según posición del scroll
    window.actualizarGradienteEvento = function(el) {
        var gradR = document.getElementById('eventoScrollGradient');
        var gradL = document.getElementById('eventoScrollGradientL');
        var btnPrev = document.getElementById('btnEventoPrev');
        var btnNext = document.getElementById('btnEventoNext');
        var maxScroll = el.scrollWidth - el.clientWidth;
        var atEnd   = el.scrollLeft >= maxScroll - 8;
        var atStart = el.scrollLeft <= 8;
        if (gradR) gradR.style.opacity  = atEnd   ? '0' : '1';
        if (gradL) gradL.style.opacity  = atStart ? '0' : '1';
        if (btnPrev) btnPrev.style.opacity = atStart ? '0.35' : '1';
        if (btnNext) btnNext.style.opacity = atEnd   ? '0.35' : '1';
    };

    window.scrollEventos = function(dir) {
        var el = document.getElementById('eventoCarrusel');
        if (!el) return;
        el.scrollBy({ left: dir * 220, behavior: 'smooth' });
    };

    // Limpiar filtro de evento cuando el usuario cambia de tab manualmente
    _ready(function() {
        document.querySelectorAll('.btn-modo-velas:not(.btn-modo-extra)').forEach(function(btn) {
            btn.addEventListener('click', function() {
                document.querySelectorAll('.btn-evento-carrusel').forEach(function(b) {
                    b.classList.remove('activo-evento');
                });
            });
        });
    });
})();

// ══════════════════════════════════════════════════════════════════
(function() {
    var _modoGuardado = null;
    var _precioExactoGuardado = null;
    var _precioArreglosGuardado = null;

    window.busquedaGlobal = function(valor) {
        var query = (valor || '').trim().toLowerCase();
        var btnLimpiar  = document.getElementById('btnLimpiarGlobal');
        var infoEl      = document.getElementById('resultadosGlobalInfo');
        if (btnLimpiar) btnLimpiar.style.display = query ? 'block' : 'none';

        if (!query) {
            limpiarBusquedaGlobal();
            return;
        }

        // Marcar modo búsqueda global activo
        document.body.classList.add('busqueda-global-activa');

        // Mostrar TODAS las cards que coincidan con el nombre, sin importar tipo ni precio
        var cards = document.querySelectorAll('#gridProductos .card-dinamica');
        var total = 0;
        cards.forEach(function(card) {
            var nombre = (card.getAttribute('data-nombre') || '');
            var match  = coincideNombre(nombre, query, card);
            card.classList.toggle('oculto', !match);
            card.classList.remove('paginacion-oculto');
            if (match) total++;
        });

        // Info de resultados
        if (infoEl) {
            infoEl.style.display = 'block';
            infoEl.textContent = total > 0
                ? total + ' resultado' + (total !== 1 ? 's' : '') + ' para "' + valor.trim() + '"'
                : 'Sin resultados para "' + valor.trim() + '"';
        }

        // Actualizar paginación con resultados globales
        if (typeof window.actualizarPaginacion === 'function') window.actualizarPaginacion();
    };

    // Escribir en la barra busca solo cuando se deja de teclear un instante (la X y el contador se actualizan al momento)
    var _tBusquedaGlobal = null;
    window.busquedaGlobalDebounce = function(valor) {
        var btnLimpiar = document.getElementById('btnLimpiarGlobal');
        if (btnLimpiar) btnLimpiar.style.display = (valor || '').trim() ? 'block' : 'none';
        clearTimeout(_tBusquedaGlobal);
        _tBusquedaGlobal = setTimeout(function() { window.busquedaGlobal(valor); }, 300);
    };
    // Botón «Buscar productos»: lleva a la barra de búsqueda y deja el cursor listo para escribir
    window.irABuscadorCatalogo = function() {
        var zona = document.getElementById('zonaBuscadorCatalogo');
        var input = document.getElementById('inputBusquedaGlobal');
        if (!zona || !input) return;
        zona.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(function() { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }, 350);
    };

    window.limpiarBusquedaGlobal = function() {
        clearTimeout(_tBusquedaGlobal);
        var input    = document.getElementById('inputBusquedaGlobal');
        var btnLimpiar = document.getElementById('btnLimpiarGlobal');
        var infoEl   = document.getElementById('resultadosGlobalInfo');
        if (input) input.value = '';
        if (btnLimpiar) btnLimpiar.style.display = 'none';
        if (infoEl) infoEl.style.display = 'none';
        document.body.classList.remove('busqueda-global-activa');

        // Restaurar el modo activo actual para que sus filtros vuelvan a aplicar
        var btnActivo = document.querySelector('.btn-modo-velas.activo');
        if (btnActivo) {
            var modos = {
                'btnModoTodosProductos': 'mostrar_todo',
                'btnModoTodos':          'todos',
                'btnModoArreglos':       'arreglos',
                'btnModoDecoraciones':   'decoraciones',
                'btnModoCentrosMesa':    'centros_mesa',
                'btnModoEtiquetas':      'etiquetas'
            };
            var modo = modos[btnActivo.id] || 'mostrar_todo';
            if (typeof window.cambiarModoVelas === 'function') window.cambiarModoVelas(modo);
        } else {
            // Fallback: mostrar todo
            if (typeof window.cambiarModoVelas === 'function') window.cambiarModoVelas('mostrar_todo');
        }
    };

    // Limpiar búsqueda global cuando el usuario cambia de tab
    _ready(function() {
        var tabBtns = document.querySelectorAll('.btn-modo-velas:not(.btn-modo-extra)');
        tabBtns.forEach(function(btn) {
            btn.addEventListener('click', function() {
                var input = document.getElementById('inputBusquedaGlobal');
                if (input && input.value.trim()) {
                    input.value = '';
                    document.getElementById('btnLimpiarGlobal').style.display = 'none';
                    var infoEl = document.getElementById('resultadosGlobalInfo');
                    if (infoEl) infoEl.style.display = 'none';
                    document.body.classList.remove('busqueda-global-activa');
                }
            });
        });

        // Enter en la barra también ejecuta búsqueda
        var input = document.getElementById('inputBusquedaGlobal');
        if (input) {
            input.addEventListener('keydown', function(e) {
                if (e.key === 'Escape') limpiarBusquedaGlobal();
            });
        }
    });
})();

// ══════════════════════════════════════════════════════════════════
// PANEL BUSCA POR EVENTO — colapsar / expandir
// ══════════════════════════════════════════════════════════════════
window.togglePanelEventos = function() {
    var panel = document.getElementById('panelEventoCarrusel');
    var icono = document.getElementById('iconToggleEventos');
    var btn   = document.getElementById('btnToggleEventos');
    if (!panel) return;
    var visible = panel.style.display !== 'none';
    panel.style.display = visible ? 'none' : 'block';
    if (icono) icono.textContent = visible ? '▼' : '▲';
    if (btn) btn.style.borderColor = visible ? '#e0d5cc' : '#8c7565';
    var col = btn ? btn.closest('.filtros-efe-col') : null;
    if (col) col.classList.toggle('abierto', !visible);
};

// ── Botón "Filtros de productos": abre / cierra el panel con Evento, Forma, Festividad y Etiquetas ──
window.togglePanelFiltrosProductos = function() {
    var panel = document.getElementById('panelFiltrosProductos');
    var btn   = document.getElementById('btnModoFiltros');
    if (!panel) return;
    var visible = panel.style.display !== 'none';
    panel.style.display = visible ? 'none' : 'block';
    if (btn) btn.classList.toggle('abierto', !visible);
};

// ── Filtrar por Forma (carrusel) ──
window.togglePanelFormas = function() {
    var panel = document.getElementById('panelFormaCarrusel');
    var icono = document.getElementById('iconToggleFormas');
    var btn   = document.getElementById('btnToggleFormas');
    if (!panel) return;
    var visible = panel.style.display !== 'none';
    panel.style.display = visible ? 'none' : 'block';
    if (icono) icono.textContent = visible ? '▼' : '▲';
    if (btn) btn.style.borderColor = visible ? '#e0d5cc' : '#8c7565';
    var col = btn ? btn.closest('.filtros-efe-col') : null;
    if (col) col.classList.toggle('abierto', !visible);
};

// ── Filtrar por Festividad (carrusel) ──
window.togglePanelFestividades = function() {
    var panel = document.getElementById('panelFestividadCarrusel');
    var icono = document.getElementById('iconToggleFestividades');
    var btn   = document.getElementById('btnToggleFestividades');
    if (!panel) return;
    var visible = panel.style.display !== 'none';
    panel.style.display = visible ? 'none' : 'block';
    if (icono) icono.textContent = visible ? '▼' : '▲';
    if (btn) btn.style.borderColor = visible ? '#e0d5cc' : '#8c7565';
    var col = btn ? btn.closest('.filtros-efe-col') : null;
    if (col) col.classList.toggle('abierto', !visible);
};

// ── Scroll suave al grid de productos ──
window.scrollToGrid = function() {
    var grid = document.getElementById('gridProductos');
    if (grid) setTimeout(function() { grid.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
};

// ── Filtrar por Festividad ──
window.filtrarPorFestividadCarrusel = function(btnPulsado, festividad) {
    document.querySelectorAll('.btn-festividad-carrusel').forEach(function(b) {
        b.classList.remove('activo-evento');
    });
    btnPulsado.classList.add('activo-evento');

    var btnToggle = document.getElementById('btnToggleFestividades');
    if (btnToggle) btnToggle.style.borderColor = festividad === 'todos' ? '#e0d5cc' : '#8c7565';

    if (typeof window.cambiarModoVelas === 'function') {
        window.cambiarModoVelas('mostrar_todo');
    }

    if (festividad === 'todos') return;

    setTimeout(function() {
        var slugFiltro = festividad;
        var cards = document.querySelectorAll('#gridProductos .card-dinamica');
        var hay = false;
        cards.forEach(function(card) {
            var dataEvento = (card.getAttribute('data-evento') || '').toLowerCase();
            var slugs = dataEvento.split('|').map(function(s){ return s.trim(); }).filter(Boolean);
            var coincide = slugs.includes(slugFiltro) ||
                           (card.getAttribute('data-nombre') || '').toLowerCase().indexOf(slugFiltro.replace(/-/g,' ')) !== -1;
            card.classList.toggle('oculto', !coincide);
            card.classList.remove('paginacion-oculto');
            if (coincide) hay = true;
        });
        if (typeof window.actualizarPaginacion === 'function') {
            window.actualizarPaginacion();
        }
    }, 60);
};

// Normalizar texto para comparar palabras de forma contra el nombre del producto
function _normForma(txt) {
    return (txt || '').toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // quitar tildes
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

window.filtrarPorFormaCarrusel = function(btnPulsado, forma) {
    // Marcar botón activo
    document.querySelectorAll('.btn-forma-carrusel').forEach(function(b) {
        b.classList.remove('activo-evento');
    });
    btnPulsado.classList.add('activo-evento');

    // Actualizar estilo del botón "Filtrar por Forma"
    var btnToggle = document.getElementById('btnToggleFormas');
    if (btnToggle) btnToggle.style.borderColor = forma === 'todos' ? '#e0d5cc' : '#8c7565';

    // Activar modo "Mostrar Todo" para que todas las cards sean candidatas
    if (typeof window.cambiarModoVelas === 'function') {
        window.cambiarModoVelas('mostrar_todo');
    }

    if (forma === 'todos') {
        return;
    }

    setTimeout(function() {
        var cards = document.querySelectorAll('#gridProductos .card-dinamica');
        var hay = false;
        // La forma ya no vive en una columna aparte (SubEtiqueta) — se identifica
        // directamente en el nombre del producto (columna A), con el mismo
        // sistema de sinónimos que usa el buscador para tolerar variantes.
        var formaNorm  = _normForma(forma);
        var variantes  = (typeof _expandirDrawer === 'function') ? _expandirDrawer(formaNorm) : [formaNorm];
        cards.forEach(function(card) {
            var nombreNorm = _normForma(card.getAttribute('data-nombre') || '');
            var coincide = variantes.some(function(v) { return v && nombreNorm.indexOf(v) !== -1; });
            card.classList.toggle('oculto', !coincide);
            card.classList.remove('paginacion-oculto');
            if (coincide) hay = true;
        });
        if (typeof window.actualizarPaginacion === 'function') {
            window.actualizarPaginacion();
        }
    }, 60);
};

// Limpiar filtro de forma cuando el usuario cambia de tab
_ready(function() {
    document.querySelectorAll('.btn-modo-velas:not(.btn-modo-extra)').forEach(function(btn) {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.btn-forma-carrusel').forEach(function(b) {
                b.classList.remove('activo-evento');
            });
            var btnTodos = document.querySelector('.btn-forma-carrusel[data-forma="todos"]');
            if (btnTodos) btnTodos.classList.add('activo-evento');
            var btnToggle = document.getElementById('btnToggleFormas');
            if (btnToggle) btnToggle.style.borderColor = '#e0d5cc';
        });
    });
});

// ══════════════════════════════════════════════════════════════════
// _reordenarBuscadorArreglos eliminada — el orden se mantiene directamente en cambiarModoVelas.

// ══════════════════════════════════════════════════════════════════
// AVISO DE PRIVACIDAD Y COOKIES
// ══════════════════════════════════════════════════════════════════

var _COOKIE_KEY = 'velas-cookies-aceptadas';

/**
 * Inicializa la barra de cookies al cargar la página.
 * Si el usuario ya aceptó antes, la oculta de inmediato sin animación.
 */
function _initBarraCookies() {
    var barra = document.getElementById('barraCookies');
    if (!barra) return;
    if (localStorage.getItem(_COOKIE_KEY) === '1') {
        barra.classList.add('oculta');
    }
    // Desplaza hacia abajo el botón del drawer para que no quede tapado
    _ajustarOffsetDrawer();
}

/**
 * El usuario presionó "Aceptar" — guarda en localStorage y oculta la barra.
 */
function aceptarCookies() {
    localStorage.setItem(_COOKIE_KEY, '1');
    var barra = document.getElementById('barraCookies');
    if (barra) barra.classList.add('oculta');
}

/**
 * Abre la pantalla de aviso de privacidad (desliza desde la derecha).
 */
function abrirPantallaPrivacidad() {
    var pantalla = document.getElementById('pantallaPrivacidad');
    if (!pantalla) return;
    // Mostrar primero (quita el display:none), luego en el siguiente frame agregar la clase
    // para que la transición CSS se ejecute correctamente
    pantalla.style.display = 'flex';
    requestAnimationFrame(function() {
        requestAnimationFrame(function() {
            pantalla.classList.add('abierta');
        });
    });
    history.pushState({ kukumitaModal: 'privacidad' }, '');
}

/**
 * Cierra la pantalla de aviso de privacidad.
 */
function cerrarPantallaPrivacidad() {
    var pantalla = document.getElementById('pantallaPrivacidad');
    if (!pantalla) return;
    pantalla.classList.remove('abierta');
    // Esperar a que termine la transición (280ms) antes de volver a ocultar
    setTimeout(function() {
        if (!pantalla.classList.contains('abierta')) {
            pantalla.style.display = 'none';
        }
    }, 300);
}

/**
 * Ajusta el top del btn-abrir-drawer para que no quede debajo de la barra de cookies
 * cuando esta está visible. En móvil la barra mide ~38px, en desktop ~32px.
 */
function _ajustarOffsetDrawer() {
    var barra   = document.getElementById('barraCookies');
    var btnMenu = document.querySelector('.btn-abrir-drawer');
    if (!barra || !btnMenu) return;
    if (barra.classList.contains('oculta')) {
        btnMenu.style.top = '';   // valor CSS por defecto
    } else {
        var altoBarra = barra.offsetHeight || 38;
        btnMenu.style.top = (altoBarra + 8) + 'px';
    }
}

// Conectar cierre con el botón Atrás del navegador/móvil
(function _patchPopstatePrivacidad() {
    var _popOriginal = window.onpopstate;
    window.addEventListener('popstate', function(e) {
        // Si la pantalla de privacidad está abierta, cerrarla primero
        var pantalla = document.getElementById('pantallaPrivacidad');
        if (pantalla && pantalla.classList.contains('abierta')) {
            pantalla.classList.remove('abierta');
            return; // no propagar a otros handlers
        }
        if (_popOriginal) _popOriginal.call(window, e);
    });
})();

// Siempre arrancar en el top de la página al cargar o recargar
_ready(function() {
    // Limpiar cualquier hash residual de la URL
    if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    // Forzar scroll al top (por si el navegador restauró la posición anterior)
    window.scrollTo(0, 0);
    // Segunda llamada por si algo del render tardío lo mueve
    setTimeout(function() {
        if (!window._cargaInicialCompletada) window.scrollTo(0, 0);
    }, 200);
    setTimeout(function() {
        if (!window._cargaInicialCompletada) window.scrollTo(0, 0);
    }, 600);
});

// Arrancar cuando el DOM esté listo
_ready(_initBarraCookies);




// ═══════════════════════════════════════════════════════════════════════════
//  MÓDULO ADMIN — AGREGAR PRODUCTO
// ═══════════════════════════════════════════════════════════════════════════
//
//  ⚠️  SOBRE SEGURIDAD — LÉELO
//  ADMIN_EMAILS controla SOLO si se dibuja el botón. NO es seguridad:
//  este archivo es público y cualquiera puede forzar la pantalla desde la
//  consola del navegador. La seguridad real está en el Apps Script, que
//  verifica el token de Firebase contra su propia lista antes de escribir.
//  La API key de ImgBB va DENTRO del Apps Script, NUNCA en este archivo.
// ═══════════════════════════════════════════════════════════════════════════

// Correos autorizados (viven en config.js → CORREOS_ADMIN). Deben coincidir EXACTAMENTE con los de Codigo.gs
// en el Apps Script (ver ADMIN_EMAILS allá).
var ADMIN_EMAILS = CONFIG.CORREOS_ADMIN; // se editan en config.js

// ✅ Apps Script publicado como aplicación web
var ADMIN_ENDPOINT = CONFIG.APPS_SCRIPT_URL; // se edita en config.js

// Estado interno del formulario
// _adminImagenesProducto: array de { base64, nombre, dataUrl }. El índice 0 es la imagen principal.
var _adminImagenesProducto = [];
var _adminGuardando    = false;
var LIMITE_IMAGENES_PRODUCTO = 50;


// ─────────────────────────────────────────────────────────────
//  1. MOSTRAR / OCULTAR EL BOTÓN SEGÚN EL USUARIO
// ─────────────────────────────────────────────────────────────
function _esAdminUI(user) {
    if (!user || !user.email) return false;
    // Exigimos correo verificado para que nadie registre un email ajeno
    if (user.emailVerified === false) return false;
    return ADMIN_EMAILS
        .map(function (e) { return e.trim().toLowerCase(); })
        .indexOf(user.email.trim().toLowerCase()) !== -1;
}

function actualizarBotonAdminProductos(user) {
    var btn = document.getElementById('btnAdminProductos');
    if (btn) btn.style.display = _esAdminUI(user) ? 'flex' : 'none';
    // El botón engranaje del modal de producto se sincroniza con el mismo estado de sesión,
    // así queda correcto aunque el modal ya estuviera abierto cuando cambia el login.
    var btnCfg = document.getElementById('mpBtnConfigProducto');
    if (btnCfg) btnCfg.style.display = _esAdminUI(user) ? 'flex' : 'none';
    // Engranaje de "Editar información del bazar", dentro del submenu de bazar.
    var btnCfgBazar = document.getElementById('btnBazarAdminConfig');
    if (btnCfgBazar) btnCfgBazar.style.display = _esAdminUI(user) ? 'flex' : 'none';
    // Marco «Agregar producto» al final del catálogo (última página)
    if (typeof window.actualizarMarcoAgregar === 'function') window.actualizarMarcoAgregar();
}

// Firebase permite varios listeners: este no interfiere con el que ya existe.
if (typeof auth !== 'undefined' && auth.onAuthStateChanged) {
    auth.onAuthStateChanged(function (user) {
        actualizarBotonAdminProductos(user);
        document.body.classList.toggle('kk-admin-ui', _esAdminUI(user));
    });
}

// Refuerzo: cada vez que se abre el perfil se revalida el botón.
(function () {
    if (typeof abrirPantallaPerfil !== 'function') return;
    var _abrirOriginal = abrirPantallaPerfil;
    window.abrirPantallaPerfil = function () {
        _abrirOriginal.apply(this, arguments);
        actualizarBotonAdminProductos(
            (typeof auth !== 'undefined') ? auth.currentUser : null
        );
    };
})();


// ─────────────────────────────────────────────────────────────
//  2. ABRIR / CERRAR LA PANTALLA
// ─────────────────────────────────────────────────────────────
// Le dice al admin, en el campo "Posición en la hoja", cuántos
// productos hay actualmente y cuál sería la siguiente fila libre
// (se recalcula cada vez que se abre el panel y cada vez que se
// recarga el catálogo desde Sheets).
function _actualizarInfoFilasOcupadas() {
    var el = document.getElementById('infoFilasOcupadasSheet');
    if (!el) return;

    var total = (typeof listaProductos !== 'undefined') ? listaProductos.length : 0;
    if (!total) {
        el.innerHTML = '';
        return;
    }

    var maxFila = 1; // fila 1 = encabezados
    listaProductos.forEach(function (p) {
        var fila = p.id + 1;
        if (fila > maxFila) maxFila = fila;
    });
    var siguienteFila = maxFila + 1;

    el.innerHTML = '📊 Actualmente hay <strong>' + total + '</strong> producto' + (total === 1 ? '' : 's') +
        ' ocupando las filas 2–' + maxFila + ' de la hoja. La siguiente fila disponible es la <strong>' +
        siguienteFila + '</strong>.';
}

function abrirPantallaAdminProductos() {
    var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
    if (!_esAdminUI(user)) {
        mostrarToast('No tienes permiso para acceder a esta sección');
        return;
    }
    var p = document.getElementById('pantallaAdminProductos');
    if (!p) return;
    p.classList.add('activo');
    _bloquearScrollBody();
    _actualizarInfoFilasOcupadas();
    if (typeof _modalActivo !== 'undefined') _modalActivo = 'adminProductos';
    history.pushState({ kukumitaModal: 'adminProductos' }, '');
}

function cerrarPantallaAdminProductos() {
    var p = document.getElementById('pantallaAdminProductos');
    if (p) p.classList.remove('activo');
    _desbloquearScrollBody();
    if (history.state && history.state.kukumitaModal === 'adminProductos') {
        history.replaceState(null, '');
    }
}


// ─────────────────────────────────────────────────────────────
//  3. IMAGEN: SELECCIÓN (Tomar foto / Galería) + CONVERSIÓN A WEBP
// ─────────────────────────────────────────────────────────────
// Detecta si estamos en una pantalla "de escritorio" (mismo criterio que ya
// usa el resto del panel admin para su layout de 2 columnas: min-width 768px).
function _esPantallaPC() {
    return !!(window.matchMedia && window.matchMedia('(min-width: 768px)').matches);
}

function toggleMenuImagenProducto(e) {
    if (e) e.stopPropagation();
    if (_adminImagenesProducto.length >= LIMITE_IMAGENES_PRODUCTO) {
        _statusAdmin('Ya alcanzaste el límite de ' + LIMITE_IMAGENES_PRODUCTO + ' imágenes.', true);
        return;
    }
    // En PC no tiene sentido "Tomar foto" (no hay cámara que abrir de esa
    // forma), así que ahí nos saltamos el menú y vamos directo al explorador
    // de archivos del equipo, para no perder un clic extra al subir varias.
    if (_esPantallaPC()) {
        dispararInputImagen('inputImagenProducto');
        return;
    }
    _alternarMenuImagen('menuSeleccionImagenProducto');
}

function toggleMenuImagenProductoEdit(e) {
    if (e) e.stopPropagation();
    var total = _editImagenesExistentes.length + _editImagenesNuevas.length;
    if (total >= LIMITE_IMAGENES_PRODUCTO) {
        _statusEdit('Ya alcanzaste el límite de ' + LIMITE_IMAGENES_PRODUCTO + ' imágenes.', true);
        return;
    }
    if (_esPantallaPC()) {
        dispararInputImagen('inputImagenProductoEdit');
        return;
    }
    _alternarMenuImagen('menuSeleccionImagenProductoEdit');
}

// Abre el menú pedido (y cierra cualquier otro que estuviera abierto).
function _alternarMenuImagen(id) {
    var menu = document.getElementById(id);
    if (!menu) return;
    var yaAbierto = menu.classList.contains('abierto');
    _cerrarMenusImagenProducto();
    if (!yaAbierto) menu.classList.add('abierto');
}

function _cerrarMenusImagenProducto() {
    ['menuSeleccionImagenProducto', 'menuSeleccionImagenProductoEdit'].forEach(function (id) {
        var m = document.getElementById(id);
        if (m) m.classList.remove('abierto');
    });
}

// Dispara el input de archivo elegido (cámara o galería) y cierra el menú.
function dispararInputImagen(inputId) {
    _cerrarMenusImagenProducto();
    var input = document.getElementById(inputId);
    if (input) input.click();
}

// Cierra los menús si el usuario toca fuera de ellos.
document.addEventListener('click', function (e) {
    var wraps = document.querySelectorAll('.selector-imagen-wrap');
    var dentro = false;
    wraps.forEach(function (w) { if (w.contains(e.target)) dentro = true; });
    if (!dentro) _cerrarMenusImagenProducto();
});

function _statusAdmin(msg, esError) {
    var el = document.getElementById('statusAdminProducto');
    if (!el) return;
    el.textContent = msg || '';
    el.style.color = esError ? '#c0392b' : '';
}

// Convierte un archivo de imagen a WebP (o JPEG si el navegador no soporta WebP)
// y devuelve una promesa con { base64, nombre, dataUrl }.
function _convertirArchivoImagenProducto(archivo) {
    return new Promise(function (resolve, reject) {
        if (!/^image\//.test(archivo.type)) {
            reject('El archivo no es una imagen.');
            return;
        }
        if (archivo.size > 15 * 1024 * 1024) {
            reject('La imagen supera 15 MB. Usa una más ligera.');
            return;
        }

        var lector = new FileReader();
        lector.onload = function (e) {
            var img = new Image();
            img.onload = function () {
                // Redimensionar manteniendo proporción (lado mayor máx. 1400 px)
                var MAX = 1400;
                var w = img.naturalWidth, h = img.naturalHeight;
                if (w > MAX || h > MAX) {
                    if (w >= h) { h = Math.round(h * MAX / w); w = MAX; }
                    else        { w = Math.round(w * MAX / h); h = MAX; }
                }

                var canvas = document.createElement('canvas');
                canvas.width  = w;
                canvas.height = h;
                canvas.getContext('2d').drawImage(img, 0, 0, w, h);

                var dataUrl = canvas.toDataURL('image/webp', 0.85);
                var esWebp  = dataUrl.indexOf('data:image/webp') === 0;
                // Si el navegador no soporta WebP, cae a JPEG
                if (!esWebp) dataUrl = canvas.toDataURL('image/jpeg', 0.85);

                resolve({
                    base64: dataUrl.split(',')[1],
                    nombre: (archivo.name || 'producto').replace(/\.[^.]+$/, '') + (esWebp ? '.webp' : '.jpg'),
                    dataUrl: dataUrl,
                    esWebp: esWebp
                });
            };
            img.onerror = function () { reject('No se pudo leer la imagen.'); };
            img.src = e.target.result;
        };
        lector.onerror = function () { reject('No se pudo leer el archivo.'); };
        lector.readAsDataURL(archivo);
    });
}

function _actualizarContadorImagenesProducto() {
    var _txtBtnImg = document.getElementById('textoBtnAgregarImagen');
    if (_txtBtnImg) _txtBtnImg.textContent = _adminImagenesProducto.length > 0 ? 'Agregar más imágenes' : 'Agregar imagen';
    var contador = document.getElementById('contadorImagenesProducto');
    if (!contador) return;
    var total = _adminImagenesProducto.length;
    if (total > 0) {
        contador.style.display = 'inline-block';
        contador.textContent = total + '/' + LIMITE_IMAGENES_PRODUCTO + ' imágenes';
    } else {
        contador.style.display = 'none';
        contador.textContent = '';
    }
}

// Dibuja UNA miniatura por cada imagen agregada A PARTIR DE LA SEGUNDA
// (la primera se muestra aparte, más grande, junto al botón "Agregar imagen"
// — ver _renderizarMiniaturaPrincipal), cada una con su ✕ para quitarla.
function _renderizarGaleriaImagenesProducto() {
    var cont = document.getElementById('galeriaImagenesProducto');
    if (!cont) return;
    cont.innerHTML = '';
    for (var i = 1; i < _adminImagenesProducto.length; i++) {
        (function (idx) {
            var mini = document.createElement('div');
            mini.className = 'miniatura-imagen-producto';
            mini.setAttribute('data-img-idx', String(idx));
            var img = document.createElement('img');
            img.src = _adminImagenesProducto[idx].dataUrl;
            img.alt = 'Imagen ' + (idx + 1);
            img.draggable = false;
            mini.appendChild(img);
            var btnConfig = document.createElement('button');
            btnConfig.type = 'button';
            btnConfig.className = 'btn-config-miniatura';
            btnConfig.textContent = '⋮';
            btnConfig.title = 'Elegir qué se ve en el catálogo';
            btnConfig.onclick = function () {
                var item = _adminImagenesProducto[idx];
                abrirModalRecorteImagen(item.dataUrl, item.enfoqueX, item.enfoqueY, function (x, y) {
                    item.enfoqueX = x; item.enfoqueY = y;
                    if (idx === 0) _actualizarPosicionRecorteCuadro();
                });
            };
            mini.appendChild(btnConfig);
            var btnX = document.createElement('button');
            btnX.type = 'button';
            btnX.className = 'btn-quitar-miniatura';
            btnX.textContent = '✕';
            btnX.title = 'Quitar esta imagen';
            btnX.onclick = function () { quitarImagenProducto(idx); };
            mini.appendChild(btnX);
            // Botón para volverla la imagen principal (posición 1) de un toque,
            // sin necesidad de arrastrarla hasta arriba.
            var btnPrincipal = document.createElement('button');
            btnPrincipal.type = 'button';
            btnPrincipal.className = 'btn-hacer-principal-miniatura';
            btnPrincipal.textContent = '⭐';
            btnPrincipal.title = 'Usar como imagen principal';
            btnPrincipal.onclick = function () { _moverImagenProducto(idx, 0); };
            mini.appendChild(btnPrincipal);
            // Arrastrar (mouse o dedo) para reordenar entre las demás miniaturas.
            mini.addEventListener('pointerdown', function (e) {
                _iniciarArrastreImagenProducto(e, idx);
            });
            cont.appendChild(mini);
        })(i);
    }
    _renderizarMiniaturaPrincipal();
}

// ─────────────────────────────────────────────────────────────
//  ARRASTRAR PARA REORDENAR LAS IMÁGENES (Agregar producto)
// ─────────────────────────────────────────────────────────────
// Mantener presionada una miniatura y arrastrarla sobre otra: la imagen se
// INSERTA en esa posición y las demás se recorren un lugar (no es un
// intercambio, es "mover", igual que reordenar cualquier lista).
var _dragImgProducto = null; // { idx, el, startX, startY, moved }

function _iniciarArrastreImagenProducto(e, idx) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target && e.target.closest && e.target.closest('button')) return; // no interferir con ⋮ / ✕ / ⭐
    var el = e.currentTarget;
    _dragImgProducto = { idx: idx, el: el, startX: e.clientX, startY: e.clientY, moved: false };
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    el.addEventListener('pointermove', _moverArrastreImagenProducto);
    el.addEventListener('pointerup', _soltarArrastreImagenProducto);
    el.addEventListener('pointercancel', _cancelarArrastreImagenProducto);
}

function _moverArrastreImagenProducto(e) {
    if (!_dragImgProducto) return;
    var dx = e.clientX - _dragImgProducto.startX;
    var dy = e.clientY - _dragImgProducto.startY;
    if (!_dragImgProducto.moved && Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
    _dragImgProducto.moved = true;
    _dragImgProducto.el.classList.add('arrastrando-imagen');
    _dragImgProducto.el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
}

function _soltarArrastreImagenProducto(e) {
    if (!_dragImgProducto) return;
    var drag = _dragImgProducto;
    _limpiarArrastreImagenProducto(drag);
    _dragImgProducto = null;

    if (drag.moved) {
        var visibilidadPrevia = drag.el.style.visibility;
        drag.el.style.visibility = 'hidden'; // para no detectarse a sí misma como blanco
        var destino = document.elementFromPoint(e.clientX, e.clientY);
        drag.el.style.visibility = visibilidadPrevia;
        var slotDestino = destino ? destino.closest('[data-img-idx]') : null;
        if (slotDestino) {
            var destIdx = parseInt(slotDestino.getAttribute('data-img-idx'), 10);
            if (!isNaN(destIdx) && destIdx !== drag.idx) {
                _moverImagenProducto(drag.idx, destIdx);
            }
        }
    }
}

function _cancelarArrastreImagenProducto() {
    if (!_dragImgProducto) return;
    _limpiarArrastreImagenProducto(_dragImgProducto);
    _dragImgProducto = null;
}

function _limpiarArrastreImagenProducto(drag) {
    drag.el.classList.remove('arrastrando-imagen');
    drag.el.style.transform = '';
    drag.el.removeEventListener('pointermove', _moverArrastreImagenProducto);
    drag.el.removeEventListener('pointerup', _soltarArrastreImagenProducto);
    drag.el.removeEventListener('pointercancel', _cancelarArrastreImagenProducto);
}

// Saca la imagen de fromIdx y la vuelve a insertar en toIdx: todas las que
// quedaban entre ambas posiciones se recorren un lugar (no se intercambian).
function _moverImagenProducto(fromIdx, toIdx) {
    if (fromIdx === toIdx) return;
    if (fromIdx < 0 || fromIdx >= _adminImagenesProducto.length) return;
    if (toIdx < 0) toIdx = 0;
    if (toIdx > _adminImagenesProducto.length - 1) toIdx = _adminImagenesProducto.length - 1;
    var item = _adminImagenesProducto.splice(fromIdx, 1)[0];
    _adminImagenesProducto.splice(toIdx, 0, item);
    _renderizarGaleriaImagenesProducto();
}

// ─────────────────────────────────────────────────────────────
//  RECORTE DE LA IMAGEN PRINCIPAL (índice 0)
// Muestra la 1a imagen completa (sin recortar) en un recuadro más alto,
// y encima un recuadro CUADRADO que el usuario arrastra con el mouse o el
// dedo para elegir qué zona se verá en las miniaturas cuadradas del
// catálogo (tarjetas, favoritos, carrito, carruseles). Esa elección se
// guarda como un punto de enfoque (enfoqueX/enfoqueY, 0–100%) y se manda
// al servidor como "enfoqueImagen" al publicar el producto.
// Abre el modal genérico de recorte para la imagen 0 (la miniatura grande).
// Útil sobre todo si esa imagen es horizontal, ya que el arrastre directo
// sobre la miniatura solo mueve el recuadro verticalmente.
function _abrirRecorteImagenPrincipal() {
    var item = _adminImagenesProducto[0];
    if (!item) return;
    abrirModalRecorteImagen(item.dataUrl, item.enfoqueX, item.enfoqueY, function (x, y) {
        item.enfoqueX = x; item.enfoqueY = y;
        _actualizarPosicionRecorteCuadro();
    }, true);
}

// ── Texto sobre la imagen ──
// El texto va APARTE de la imagen (no se imprime en ella): se guarda en la hoja y el catálogo lo dibuja encima de la tarjeta, arriba al
// centro, solo si está activado. Aquí solo hay una vista previa dentro del recuadro de recorte, a escala.
var _TEXTO_IMG_ESCALA = 0.07;          // tamaño de la letra de la vista previa = 7 % del lado del recuadro
var _recorteTextoOverride = null;      // texto propio para la vista previa (lo usa «Producto nuevo» de la lista de «Revisar precios»); null = usar el del formulario
var _recorteTextoVisible = false;      // el modal grande solo muestra el texto cuando se está recortando la imagen principal

// «Texto sobre la imagen» del formulario Agregar siempre arranca con los signos «¡  !» (dos espacios en medio)
// y el cursor entre los dos espacios, listo para escribir. Si se deja tal cual, cuenta como «sin texto».
var _TEXTO_IMG_PLANTILLA = '\u00A1  !';
function _normalizarTextoImagen(t) {
    t = String(t || '').replace(/[\r\n\t]+/g, ' ').trim();
    return (t.replace(/\s+/g, '') === '\u00A1!') ? '' : t;   // solo «¡ !» sin nada adentro = vacío
}
function _textoSobreImagenActual() {
    var el = document.getElementById('inputTextoImagenProducto');
    return _normalizarTextoImagen(el && el.value);
}
function _restablecerTextoImagenPlantilla() {
    var el = document.getElementById('inputTextoImagenProducto');
    if (el) el.value = _TEXTO_IMG_PLANTILLA;
}
(function _iniciarTextoImagenPlantilla() {
    var el = document.getElementById('inputTextoImagenProducto');
    if (!el) return;
    if (!el.value) el.value = _TEXTO_IMG_PLANTILLA;
    function alCentro() { if (el.value === _TEXTO_IMG_PLANTILLA) { try { el.setSelectionRange(2, 2); } catch (e) {} } }
    el.addEventListener('focus', function () { setTimeout(alCentro, 0); });
    el.addEventListener('click', alCentro);
})();
function _actualizarTextoSobreImagen() {
    var chkMostrar = document.getElementById('inputMostrarTextoImagenProducto');
    var t = (_recorteTextoOverride !== null) ? _recorteTextoOverride : ((chkMostrar && !chkMostrar.checked) ? '' : _textoSobreImagenActual());
    [['recorteTextoPreview', 'recorteCuadro', true], ['recorteGrandeTextoPreview', 'recorteGrandeCuadro', _recorteTextoVisible]].forEach(function (x) {
        var el = document.getElementById(x[0]), cuadro = document.getElementById(x[1]);
        if (!el) return;
        el.textContent = t;
        el.style.display = (t && x[2]) ? 'block' : 'none';
        var lado = cuadro ? cuadro.clientWidth : 0;
        if (lado) {
            el.style.fontSize = (lado * _TEXTO_IMG_ESCALA) + 'px';
            _ajustarTextoUnaLinea(el, lado * _TEXTO_IMG_ESCALA, lado * _TEXTO_IMG_ESCALA * 0.75);
        }
    });
}

// Procura que el texto sobre la imagen quede en UNA sola línea: parte del tamaño normal y, si no cabe, lo achica poco a poco
// (hasta un mínimo). Solo si ni así cabe permite que baje a una segunda línea.
function _ajustarTextoUnaLinea(el, tamBase, tamMin) {
    if (!el) return;
    el.style.whiteSpace = '';          // vuelve a la regla del CSS (una sola línea)
    el.style.fontSize = tamBase + 'px';
    if (!el.clientWidth) return;       // oculto o sin medidas todavía
    var tam = tamBase;
    while (el.scrollWidth > el.clientWidth + 0.5 && tam > tamMin) {
        tam -= 0.5;
        el.style.fontSize = tam + 'px';
    }
    if (el.scrollWidth > el.clientWidth + 0.5) el.style.whiteSpace = 'normal';
}
// Igual para el texto de las tarjetas del catálogo (se reajusta si la tarjeta cambia de tamaño)
var _roTextoCard = (typeof ResizeObserver === 'function') ? new ResizeObserver(function (entradas) {
    entradas.forEach(function (en) { var t = en.target.querySelector('.texto-sobre-imagen'); if (t) _ajustarTextoCard(t); });
}) : null;
function _ajustarTextoCard(el) {
    var base = (window.innerWidth <= 600) ? 12 : 14;
    _ajustarTextoUnaLinea(el, base, base * 0.75);
}

function _renderizarMiniaturaPrincipal() {
    var wrap = document.getElementById('miniaturaPrincipalWrap');
    var img  = document.getElementById('miniaturaPrincipalImg');
    if (!wrap || !img) return;
    var principal = _adminImagenesProducto[0];
    if (!principal) {
        wrap.style.display = 'none';
        return;
    }
    wrap.style.display = 'flex';
    _actualizarTextoSobreImagen();
    img.src = principal.dataUrl;
    // Cuando la imagen ya cargó, recién ahí conocemos su tamaño renderizado
    // real dentro del recuadro (por el object-fit:contain), así que
    // posicionamos el recuadro de recorte hasta ese momento.
    img.onload = function () { _actualizarPosicionRecorteCuadro(); };
    // Si ya estaba cargada (misma imagen), posicionar de inmediato también
    _actualizarPosicionRecorteCuadro();
}

// Calcula, dado el punto de enfoque (0–100%) guardado en la imagen 0,
// dónde debe quedar el recuadro cuadrado dentro del contenedor.
function _actualizarPosicionRecorteCuadro() {
    var cont = document.getElementById('miniaturaPrincipal');
    var cuadro = document.getElementById('recorteCuadro');
    var principal = _adminImagenesProducto[0];
    if (!cont || !cuadro || !principal) return;

    var altoCont = cont.clientHeight || 128;
    var ladoCuadro = cont.clientWidth || 92; // el cuadro mide lo mismo que el ancho del recuadro grande
    cuadro.style.height = ladoCuadro + 'px';

    var enfoqueY = (typeof principal.enfoqueY === 'number') ? principal.enfoqueY : 0;
    var maxTop = Math.max(0, altoCont - ladoCuadro);
    var top = (enfoqueY / 100) * maxTop;
    cuadro.style.top = top + 'px';
    _actualizarTextoSobreImagen();
}

// Convierte la posición Y del mouse/touch (relativa al contenedor) en un
// valor de enfoqueY (0–100) y actualiza el recuadro en tiempo real.
function _arrastrarRecorteCuadro(clientY) {
    var cont = document.getElementById('miniaturaPrincipal');
    var cuadro = document.getElementById('recorteCuadro');
    var principal = _adminImagenesProducto[0];
    if (!cont || !cuadro || !principal) return;

    var rect = cont.getBoundingClientRect();
    var ladoCuadro = cont.clientWidth || 92;
    var maxTop = Math.max(0, rect.height - ladoCuadro);
    var topDeseado = (clientY - rect.top) - (ladoCuadro / 2);
    topDeseado = Math.max(0, Math.min(maxTop, topDeseado));

    var enfoqueY = maxTop > 0 ? (topDeseado / maxTop) * 100 : 0;
    principal.enfoqueY = Math.round(enfoqueY);
    if (typeof principal.enfoqueX !== 'number') principal.enfoqueX = 50;
    cuadro.style.top = topDeseado + 'px';
}

(function _inicializarArrastreRecorteCuadro() {
    var arrastrando = false;

    function iniciar(e) {
        if (!_adminImagenesProducto[0]) return;
        arrastrando = true;
        var y = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
        _arrastrarRecorteCuadro(y);
        e.preventDefault();
    }
    function mover(e) {
        if (!arrastrando) return;
        var y = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
        _arrastrarRecorteCuadro(y);
        e.preventDefault();
    }
    function soltar() { arrastrando = false; }

    // Delegado sobre document (no hace falta esperar a que exista el
    // elemento: funciona aunque la miniatura se cree/oculte dinámicamente).
    document.addEventListener('mousedown', function (e) {
        if (e.target.closest && e.target.closest('#miniaturaPrincipal')) iniciar(e);
    });
    document.addEventListener('touchstart', function (e) {
        if (e.target.closest && e.target.closest('#miniaturaPrincipal')) iniciar(e);
    }, { passive: false });
    document.addEventListener('mousemove', mover);
    document.addEventListener('touchmove', mover, { passive: false });
    document.addEventListener('mouseup', soltar);
    document.addEventListener('touchend', soltar);
})();

// ─────────────────────────────────────────────────────────────
//  MODAL GENÉRICO: elegir la zona visible de CUALQUIER imagen
// Reutilizable desde "Agregar producto" y "Editar producto": recibe la
// imagen a mostrar (dataUrl o URL), el enfoque actual (o nada, y usa el
// valor por defecto) y una función que se llama con el nuevo enfoque
// cuando el usuario confirma. No sabe nada de dónde viene la imagen ni
// dónde se va a guardar el resultado — eso lo decide quien lo abre.
// ─────────────────────────────────────────────────────────────
var _recorteModalOnGuardar = null;
var _recorteModalEnfoqueX = 50;
var _recorteModalEnfoqueY = 0;

function abrirModalRecorteImagen(srcImagen, enfoqueXActual, enfoqueYActual, onGuardar, mostrarTexto, textoPropio) {
    _recorteModalOnGuardar = onGuardar;
    _recorteTextoOverride = (typeof textoPropio === 'string') ? textoPropio : null;
    _recorteTextoVisible = !!mostrarTexto;
    _recorteModalEnfoqueX = (typeof enfoqueXActual === 'number') ? enfoqueXActual : 50;
    _recorteModalEnfoqueY = (typeof enfoqueYActual === 'number') ? enfoqueYActual : 0;
    var overlay = document.getElementById('overlayRecorteImagen');
    var img = document.getElementById('recorteGrandeImg');
    if (!overlay || !img) return;
    img.src = srcImagen;
    _actualizarTextoSobreImagen();
    overlay.style.display = 'flex';
    _bloquearScrollBody();
    history.pushState({ kukumitaModal: 'recorteImagen' }, '');
    var posicionar = function () { _actualizarPosicionRecorteGrande(); };
    if (img.complete) posicionar();
    img.onload = posicionar;
    // Recalcular también tras el primer frame por si el layout aún no estaba listo
    setTimeout(posicionar, 0);
}

function cerrarModalRecorteImagen() {
    _recorteTextoVisible = false;
    var overlay = document.getElementById('overlayRecorteImagen');
    if (overlay) { overlay.style.display = 'none'; overlay.style.zIndex = ''; }
    if (_recorteTextoOverride !== null) { _recorteTextoOverride = null; _actualizarTextoSobreImagen(); }
    _desbloquearScrollBody();
    _recorteModalOnGuardar = null;
    if (history.state && history.state.kukumitaModal === 'recorteImagen') {
        history.replaceState(null, '');
    }
}

function confirmarModalRecorteImagen() {
    if (_recorteModalOnGuardar) _recorteModalOnGuardar(_recorteModalEnfoqueX, _recorteModalEnfoqueY);
    cerrarModalRecorteImagen();
}

// Calcula el rectángulo real que ocupa la imagen dentro del recuadro
// (con object-fit:contain puede haber franjas vacías a los lados o
// arriba/abajo), y el tamaño del cuadrado de recorte dentro de ese rectángulo.
function _limitesImagenRecorteGrande() {
    var cont = document.getElementById('recorteGrandeCont');
    var img = document.getElementById('recorteGrandeImg');
    if (!cont || !img || !img.naturalWidth || !img.naturalHeight) return null;
    // Se usa getBoundingClientRect() (valores con decimales) en vez de
    // clientWidth/clientHeight (redondeados a enteros) para que el tamaño
    // aquí calculado coincida EXACTO con el que usa _arrastrarRecorteGrande()
    // al leer la posición del click/touch. Si no coinciden, el recuadro se
    // desfasa uno o varios píxeles respecto al punto donde se dio clic,
    // sobre todo con zoom del navegador o pantallas de alta densidad.
    var contRect = cont.getBoundingClientRect();
    var boxW = contRect.width, boxH = contRect.height;
    if (!boxW || !boxH) return null;
    var escala = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight);
    var dispW = img.naturalWidth * escala, dispH = img.naturalHeight * escala;
    var offsetX = (boxW - dispW) / 2, offsetY = (boxH - dispH) / 2;
    var lado = Math.min(dispW, dispH);
    return { dispW: dispW, dispH: dispH, offsetX: offsetX, offsetY: offsetY, lado: lado };
}

function _actualizarPosicionRecorteGrande() {
    var lim = _limitesImagenRecorteGrande();
    var cuadro = document.getElementById('recorteGrandeCuadro');
    if (!lim || !cuadro) return;
    cuadro.style.width = lim.lado + 'px';
    cuadro.style.height = lim.lado + 'px';
    var maxLeftRel = Math.max(0, lim.dispW - lim.lado);
    var maxTopRel  = Math.max(0, lim.dispH - lim.lado);
    cuadro.style.left = (lim.offsetX + (_recorteModalEnfoqueX / 100) * maxLeftRel) + 'px';
    cuadro.style.top  = (lim.offsetY + (_recorteModalEnfoqueY / 100) * maxTopRel) + 'px';
    _actualizarTextoSobreImagen();
}

// Convierte una posición de mouse/touch (coordenadas de pantalla) en el
// nuevo enfoqueX/enfoqueY, y mueve el cuadro en tiempo real.
function _arrastrarRecorteGrande(clientX, clientY) {
    var lim = _limitesImagenRecorteGrande();
    var cont = document.getElementById('recorteGrandeCont');
    var cuadro = document.getElementById('recorteGrandeCuadro');
    if (!lim || !cont || !cuadro) return;
    var rect = cont.getBoundingClientRect();
    var x = clientX - rect.left, y = clientY - rect.top;
    var maxLeftRel = Math.max(0, lim.dispW - lim.lado);
    var maxTopRel  = Math.max(0, lim.dispH - lim.lado);
    var leftDeseado = Math.max(0, Math.min(maxLeftRel, x - lim.lado / 2 - lim.offsetX));
    var topDeseado  = Math.max(0, Math.min(maxTopRel,  y - lim.lado / 2 - lim.offsetY));
    _recorteModalEnfoqueX = maxLeftRel > 0 ? Math.round((leftDeseado / maxLeftRel) * 100) : 50;
    _recorteModalEnfoqueY = maxTopRel  > 0 ? Math.round((topDeseado  / maxTopRel ) * 100) : 50;
    cuadro.style.left = (lim.offsetX + leftDeseado) + 'px';
    cuadro.style.top  = (lim.offsetY + topDeseado) + 'px';
}

(function _inicializarArrastreRecorteGrande() {
    var arrastrando = false;
    function iniciar(e) {
        if (!document.getElementById('recorteGrandeCont')) return;
        arrastrando = true;
        var p = (e.touches && e.touches[0]) ? e.touches[0] : e;
        _arrastrarRecorteGrande(p.clientX, p.clientY);
        e.preventDefault();
    }
    function mover(e) {
        if (!arrastrando) return;
        var p = (e.touches && e.touches[0]) ? e.touches[0] : e;
        _arrastrarRecorteGrande(p.clientX, p.clientY);
        e.preventDefault();
    }
    function soltar() { arrastrando = false; }

    document.addEventListener('mousedown', function (e) {
        if (e.target.closest && e.target.closest('#recorteGrandeCont')) iniciar(e);
    });
    document.addEventListener('touchstart', function (e) {
        if (e.target.closest && e.target.closest('#recorteGrandeCont')) iniciar(e);
    }, { passive: false });
    document.addEventListener('mousemove', mover);
    document.addEventListener('touchmove', mover, { passive: false });
    document.addEventListener('mouseup', soltar);
    document.addEventListener('touchend', soltar);
})();


function quitarImagenProducto(idx) {
    _adminImagenesProducto.splice(idx, 1);
    _renderizarGaleriaImagenesProducto();
    _actualizarContadorImagenesProducto();
    _statusAdmin('', false);
}

// Vacía por completo el arreglo de imágenes (se usa al terminar de guardar el producto).
function _limpiarImagenesProducto() {
    _adminImagenesProducto = [];
    var input = document.getElementById('inputImagenProducto');
    if (input) { input.value = ''; }
    var inputCamara = document.getElementById('inputImagenProductoCamara');
    if (inputCamara) { inputCamara.value = ''; }
    _renderizarGaleriaImagenesProducto();
    _actualizarContadorImagenesProducto();
    _statusAdmin('', false);
}

// Convierte y AGREGA (nunca reemplaza) uno o varios archivos al arreglo de
// imágenes, sin importar si el usuario los elige uno por uno o varios juntos:
// cada uno se suma a la lista y muestra su propia miniatura de inmediato.
function procesarImagenProducto(event) {
    var archivos = Array.prototype.slice.call(event.target.files || []);
    event.target.value = '';
    if (!archivos.length) return;

    var espacioDisponible = LIMITE_IMAGENES_PRODUCTO - _adminImagenesProducto.length;
    if (espacioDisponible <= 0) {
        _statusAdmin('Ya alcanzaste el límite de ' + LIMITE_IMAGENES_PRODUCTO + ' imágenes.', true);
        return;
    }
    var sobraron = archivos.length > espacioDisponible;
    archivos = archivos.slice(0, espacioDisponible);

    _statusAdmin('Convirtiendo ' + archivos.length + ' imagen(es)…', false);

    var promesas = archivos.map(function (archivo) {
        return _convertirArchivoImagenProducto(archivo).catch(function (err) {
            return { error: err, nombreArchivo: archivo.name };
        });
    });

    Promise.all(promesas).then(function (resultados) {
        var agregadas = 0, errores = [];
        resultados.forEach(function (r) {
            if (r && r.error) { errores.push(r.nombreArchivo + ': ' + r.error); return; }
            // Punto de enfoque por defecto (centrado, en el medio de la imagen) — el usuario
            // puede ajustarlo arrastrando sobre la miniatura grande si esta imagen
            // termina siendo la primera (índice 0).
            r.enfoqueX = 50;
            r.enfoqueY = 50;
            _adminImagenesProducto.push(r);
            agregadas++;
        });
        _renderizarGaleriaImagenesProducto();
        _actualizarContadorImagenesProducto();

        if (errores.length) {
            _statusAdmin('Se agregaron ' + agregadas + '. Fallaron: ' + errores.join(' / '), true);
        } else if (sobraron) {
            _statusAdmin('Se agregaron ' + agregadas + '. Llegaste al límite de ' + LIMITE_IMAGENES_PRODUCTO + '.', false);
        } else {
            _statusAdmin('Se agregaron ' + agregadas + ' imagen(es). Total: ' + _adminImagenesProducto.length, false);
        }
    });
}


// ─────────────────────────────────────────────────────────────
//  4. GUARDAR PRODUCTO
// ─────────────────────────────────────────────────────────────
function seleccionarTodosEventosProducto() {
    document.querySelectorAll('#gridEventosProducto .chk-evento-producto').forEach(function (chk) {
        chk.checked = true;
    });
}

function seleccionarTodasEtiquetasPrincipalProducto() {
    document.querySelectorAll('#gridEtiquetaPrincipalProducto .chk-etiqueta-principal-producto').forEach(function (chk) {
        chk.checked = true;
    });
}

function seleccionarTodasEtiquetasPrincipalProductoEdit() {
    document.querySelectorAll('#gridEtiquetaPrincipalProductoEdit .chk-etiqueta-principal-producto-edit').forEach(function (chk) {
        chk.checked = true;
    });
}

function seleccionarTodosEventosProductoEdit() {
    document.querySelectorAll('#gridEventosProductoEdit .chk-evento-producto-edit').forEach(function (chk) {
        chk.checked = true;
    });
}

// Muestra/oculta el campo de precio de oferta según el checkbox "En Oferta"
function _toggleZonaOfertaProducto() {
    var chk = document.getElementById('inputEnOfertaProducto');
    var zona = document.getElementById('zonaPrecioOfertaProducto');
    if (zona) zona.style.display = (chk && chk.checked && _lpModo('add') === 'precio') ? 'block' : 'none';
}
function _toggleZonaOfertaProductoEdit() {
    var chk = document.getElementById('inputEnOfertaProductoEdit');
    var zona = document.getElementById('zonaPrecioOfertaProductoEdit');
    if (zona) zona.style.display = (chk && chk.checked && _lpModo('edit') === 'precio') ? 'block' : 'none';
}

// Vacía todo el formulario de «Agregar producto» (también lo usa el lote de productos: admin/subida-masiva.js)
function limpiarFormularioProducto() {
    ['inputNombreProducto', 'inputTextoImagenProducto', 'inputDescripcionProducto', 'inputPrecioProducto', 'inputPrecioMayoreoProducto',
     'inputStockProducto',
     'inputAltoProducto', 'inputAnchoProducto', 'inputVideoYoutubeProducto', 'inputFilaProducto',
     'inputPrecioOfertaProducto']
        .forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.value = '';
        });
    ['inputEnOfertaProducto', 'inputMasVendidoProducto']
        .forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.checked = false;
        });
    _lpCargar('add', 'precio', []);
    _toggleZonaOfertaProducto();
    document.querySelectorAll('.chk-etiqueta-principal-producto:checked').forEach(function (chk) {
        chk.checked = false;
    });
    document.querySelectorAll('.chk-evento-producto:checked').forEach(function (chk) {
        chk.checked = false;
    });
    var _inputEventoOtro = document.getElementById('inputEventoOtroProducto');
    if (_inputEventoOtro) _inputEventoOtro.value = '';
    var _chkMostrarTxt = document.getElementById('inputMostrarTextoImagenProducto');
    if (_chkMostrarTxt) _chkMostrarTxt.checked = true;
    _limpiarImagenesProducto();
    _restablecerTextoImagenPlantilla();
    _actualizarTextoSobreImagen();
}

// Lee y valida el formulario. Devuelve { cuerpo, nombre, filaDestino, modoPrecio, rl } (cuerpo SIN idToken ni listaPrecios)
// o null si algo falta (ya mostró el aviso en rojo).
function _leerFormularioProductoAdmin() {
    var nombre          = ((document.getElementById('inputNombreProducto')          || {}).value || '').trim();
    var textoImagen     = _textoSobreImagenActual();
    var mostrarTextoImagen = (document.getElementById('inputMostrarTextoImagenProducto') || {}).checked === false ? 'no' : 'si';
    var descripcion     = ((document.getElementById('inputDescripcionProducto')     || {}).value || '').trim();
    var precio          = ((document.getElementById('inputPrecioProducto')          || {}).value || '').trim();
    var precioMayoreo   = ((document.getElementById('inputPrecioMayoreoProducto')   || {}).value || '').trim();
    var stock           = ((document.getElementById('inputStockProducto')           || {}).value || '').trim();
    var etiquetaPrincipal = Array.prototype.slice.call(document.querySelectorAll('.chk-etiqueta-principal-producto:checked'))
        .map(function (chk) { return chk.value; }).join('|');
    var eventosSeleccionados = Array.prototype.slice.call(document.querySelectorAll('.chk-evento-producto:checked'))
        .map(function (chk) { return chk.value; });
    var eventoOtro = ((document.getElementById('inputEventoOtroProducto') || {}).value || '').trim();
    if (eventoOtro) eventosSeleccionados.push(eventoOtro);
    var etiquetaEvento = eventosSeleccionados.join('|');
    var enOferta        = ((document.getElementById('inputEnOfertaProducto')   || {}).checked) ? 'si' : '';
    var masVendido      = ((document.getElementById('inputMasVendidoProducto') || {}).checked) ? 'si' : '';
    var alto            = ((document.getElementById('inputAltoProducto')  || {}).value || '').trim();
    var ancho           = ((document.getElementById('inputAnchoProducto') || {}).value || '').trim();
    var videoYoutube    = ((document.getElementById('inputVideoYoutubeProducto') || {}).value || '').trim();
    var filaDestino     = ((document.getElementById('inputFilaProducto') || {}).value || '').trim();
    var precioOferta    = ((document.getElementById('inputPrecioOfertaProducto') || {}).value || '').trim();

    // Modo «Revisar precios»: el precio sale de la lista (el más bajo) y no hay mayoreo ni precio de oferta
    var modoPrecio = _lpModo('add'), _rl = null;
    if (modoPrecio === 'revisar') {
        _rl = _lpRecolectar('add');
        if (!_rl.ok) { _statusAdmin(_rl.error, true); return null; }
        precio = String(_rl.minimo); precioMayoreo = ''; precioOferta = '';
    } else if (modoPrecio === 'sinprecio') {
        precio = '0'; precioMayoreo = ''; precioOferta = '';   // «Sin precio»: se guarda 0 y el servidor marca la columna T
    }

    if (!nombre) {
        _statusAdmin('Escribe el nombre del producto.', true); return null;
    }
    if (precio === '' || isNaN(Number(precio)) || Number(precio) < 0) {
        _statusAdmin('Escribe un precio válido.', true); return null;
    }
    if (precioMayoreo !== '' && (isNaN(Number(precioMayoreo)) || Number(precioMayoreo) < 0)) {
        _statusAdmin('El precio de mayoreo debe ser un número válido.', true); return null;
    }
    if (stock !== '' && (isNaN(Number(stock)) || Number(stock) < 0)) {
        _statusAdmin('La existencia debe ser un número.', true); return null;
    }
    if (videoYoutube !== '' && !/^https:\/\/(www\.)?youtube\.com\/embed\/[\w-]{11}(\?.*)?$/.test(videoYoutube)) {
        _statusAdmin('El video debe ser un link embed de YouTube (youtube.com/embed/…).', true); return null;
    }
    if (filaDestino !== '' && (isNaN(Number(filaDestino)) || !Number.isInteger(Number(filaDestino)) || Number(filaDestino) < 2)) {
        _statusAdmin('La posición en la hoja debe ser un número entero de 2 en adelante.', true); return null;
    }
    if (precioOferta !== '' && (isNaN(Number(precioOferta)) || Number(precioOferta) < 0)) {
        _statusAdmin('El precio de oferta debe ser un número válido.', true); return null;
    }
    if (precioOferta !== '' && precio !== '' && Number(precioOferta) >= Number(precio)) {
        _statusAdmin('El precio de oferta debe ser menor al precio original.', true); return null;
    }
    if (!_adminImagenesProducto.length) {
        _statusAdmin('Agrega una imagen del producto.', true); return null;
    }

    return {
        nombre: nombre, filaDestino: filaDestino, modoPrecio: modoPrecio, rl: _rl,
        cuerpo: {
            nombre:            nombre,
            textoImagen:       textoImagen,
            mostrarTextoImagen: mostrarTextoImagen,
            descripcion:       descripcion,
            precio:            precio,
            precioMayoreo:     precioMayoreo,
            existencia:        stock,
            etiquetaPrincipal: etiquetaPrincipal,
            etiquetaEvento:    etiquetaEvento,
            enOferta:          enOferta,
            masVendido:        masVendido,
            alto:              alto,
            ancho:             ancho,
            video:             videoYoutube,
            filaDestino:       filaDestino,
            precioOferta:      precioOferta,
            modoPrecio:        (modoPrecio === 'revisar' || modoPrecio === 'sinprecio') ? modoPrecio : '',
            listaPrecios:      '',
            imagenes:          _adminImagenesProducto.map(function (x) { return x.base64; }),
            imagenesNombres:   _adminImagenesProducto.map(function (x) { return x.nombre; }),
            // Punto de enfoque de CADA imagen ("X,Y" en %), mismo orden que "imagenes".
            enfoques:          _adminImagenesProducto.map(function (x) {
                                    return (typeof x.enfoqueX === 'number') ? (x.enfoqueX + ',' + x.enfoqueY) : '';
                                })
        }
    };
}

// Envía un producto ya armado al Apps Script. Devuelve { ok:true, fila }; si el servidor responde con error lanza un Error con .delServidor = true
// (en ese caso el producto NO se escribió en la hoja).
async function _enviarProductoAdmin(cuerpo, idToken) {
    cuerpo.idToken = idToken;
    // text/plain evita el preflight CORS, que Apps Script no responde
    var resp = await fetch(ADMIN_ENDPOINT, {
        method:  'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body:    JSON.stringify(cuerpo)
    });
    var data = await resp.json();
    if (!data.ok) { var e = new Error(data.error || 'Error del servidor'); e.delServidor = true; throw e; }
    return data;
}

function _textoBtnGuardarProducto() {
    return (window.SubidaMasiva && window.SubidaMasiva.activo()) ? window.SubidaMasiva.textoBtn() : '💾 Guardar producto';
}

async function guardarProductoAdmin() {
    if (_adminGuardando) return;

    var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
    if (!_esAdminUI(user)) {
        _statusAdmin('Tu sesión no está autorizada.', true);
        return;
    }

    var lec = _leerFormularioProductoAdmin();
    if (!lec) return;
    var nombre = lec.nombre, filaDestino = lec.filaDestino;
    var lote = !!(window.SubidaMasiva && window.SubidaMasiva.activo());
    var enCola = lote && window.SubidaMasiva.enCola();

    // Lote en cola: si ya hay demasiados esperando, no se acepta otro hasta que se publiquen
    if (enCola && !window.SubidaMasiva.hayLugar()) { return; }

    var btn = document.getElementById('btnGuardarProductoAdmin');
    _adminGuardando = true;
    if (btn) { btn.disabled = true; btn.textContent = enCola ? '⏳ Preparando…' : '⏳ Guardando…'; }
    _statusAdmin(enCola ? 'Preparando el producto…' : 'Subiendo imagen y guardando en la hoja…', false);

    try {
        // Token fresco de Firebase — el servidor lo verifica antes de escribir
        var idToken = (enCola && lec.modoPrecio !== 'revisar') ? null : await user.getIdToken(true);   // en cola, el token se pide al publicar
        if (lec.modoPrecio === 'revisar') lec.cuerpo.listaPrecios = await _lpResolverParaGuardar(lec.rl, idToken, function (m) { _statusAdmin(m, false); });

        // Lote con publicación en segundo plano: el producto pasa a la cola y se sigue con la siguiente imagen sin esperar al servidor
        if (enCola) {
            window.SubidaMasiva.encolar(lec.cuerpo, nombre);
            _statusAdmin('', false);
            await window.SubidaMasiva.alGuardar();
            return;
        }

        var data = await _enviarProductoAdmin(lec.cuerpo, idToken);

        mostrarToast('✅ Producto agregado');
        // Aviso para otros módulos (zonas-imagen.js ancla el producto nuevo al recuadro desde el que se creó)
        document.dispatchEvent(new CustomEvent('productoAgregado', { detail: { nombre: nombre, fila: data.fila } }));

        // Lote sin cola: el módulo limpia el formulario y carga la siguiente imagen
        if (lote) {
            await window.SubidaMasiva.alGuardar(true);
            return;
        }

        limpiarFormularioProducto();
        var _avisoPosicion = '';
        if (filaDestino !== '' && String(data.fila) !== String(filaDestino)) {
            _avisoPosicion = ' ⚠️ Pediste la posición ' + filaDestino + ' pero se guardó en la ' + data.fila +
                ' — probablemente falta volver a publicar (nueva versión) el Apps Script.';
        }
        _statusAdmin('✅ Guardado en la fila ' + data.fila + _avisoPosicion, !!_avisoPosicion);

        // Recargar catálogo para que aparezca de inmediato
        if (typeof cargarDesdeGoogleSheets === 'function') {
            setTimeout(cargarDesdeGoogleSheets, 1500);
        }

    } catch (err) {
        console.error('Error guardando producto:', err);
        _statusAdmin('❌ ' + (err.message || 'No se pudo guardar'), true);
    } finally {
        _adminGuardando = false;
        if (btn) { btn.disabled = false; btn.textContent = _textoBtnGuardarProducto(); }
    }
}


// ─────────────────────────────────────────────────────────────
//  5. BOTÓN ATRÁS DEL CELULAR
// ─────────────────────────────────────────────────────────────
// NOTA: el manejo del botón "atrás" para Admin Productos y Editar Producto
// ahora vive en el ÚNICO listener de 'popstate' centralizado (más arriba,
// junto al resto de pantallas/modales). Tener dos listeners de 'popstate'
// separados e independientes causaba que ambos reaccionaran al mismo evento
// sin saber uno del otro, lo que en ciertas combinaciones dejaba el contador
// interno de bloqueo de scroll (_bloqueosScrollActivos) desincronizado y el
// scroll de fondo bloqueado permanentemente hasta recargar la página.


// ═══════════════════════════════════════════════════════════════════════════
//  MÓDULO ADMIN — EDITAR PRODUCTO EXISTENTE (botón ⚙️ dentro del producto)
// ═══════════════════════════════════════════════════════════════════════════
//
//  Igual que "Agregar producto": ADMIN_EMAILS solo controla si se ve el botón.
//  La seguridad real está en el Apps Script (editarProducto en Codigo.gs), que
//  vuelve a verificar el token y el correo antes de tocar la hoja.
//
//  Las imágenes que YA tenía el producto NUNCA se tocan desde aquí: solo se
//  muestran como referencia. Las imágenes nuevas que se agreguen se suben a
//  ImgBB y el servidor las escribe DESPUÉS de las actuales, sin borrarlas.
// ═══════════════════════════════════════════════════════════════════════════

var _editFilaActual        = null;  // número de fila en Sheets del producto que se está editando
var _editImagenesExistentes = [];   // URLs que YA estaban en el producto (se pueden quitar con ✕, pero no se re-suben)
var _editEnfoquesExistentes = [];   // { x, y } por cada URL en _editImagenesExistentes, mismo índice
var _editImagenesNuevas     = [];   // { base64, nombre, dataUrl, enfoqueX, enfoqueY } — se suben y se agregan al guardar
var _editGuardando          = false;
var _editEliminando         = false;  // true mientras se elimina el producto de la hoja (botón "Eliminar producto")
var _editNombreOriginal     = '';     // nombre del producto TAL COMO está en la hoja (el servidor lo compara antes de borrar)
var _editMoviendo           = false;  // true mientras se está reubicando el producto de fila (botón "Mover a esa posición")

function abrirEdicionProducto(card) {
    var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
    if (!_esAdminUI(user)) {
        mostrarToast('No tienes permiso para editar productos');
        return;
    }
    if (!card) return;

    var filaSheets = card.getAttribute('data-sheet-row') || '';
    if (!filaSheets) {
        mostrarToast('No se pudo identificar la fila de este producto');
        return;
    }
    _editFilaActual = filaSheets;
    _editNombreOriginal = (card.getAttribute('data-nombre') || '').trim();

    // ── Reubicación de fila: mostrar la fila actual y limpiar el campo/estado ──
    var _spanFilaActualEdit = document.getElementById('filaActualProductoEdit');
    if (_spanFilaActualEdit) _spanFilaActualEdit.textContent = filaSheets;
    var _inputMoverEdit = document.getElementById('inputFilaMoverProductoEdit');
    if (_inputMoverEdit) _inputMoverEdit.value = '';
    _statusMoverProducto('', false);

    // Cerrar el modal de producto para dejar ver la pantalla de edición
    if (typeof cerrarModalProducto === 'function') cerrarModalProducto();

    // ── Prellenar imágenes existentes (se pueden quitar con ✕ y configurar con ⋮) ──
    try {
        _editImagenesExistentes = JSON.parse(card.getAttribute('data-imagenes') || '[]');
    } catch (e) { _editImagenesExistentes = []; }
    var _enfoquesGuardados = [];
    try {
        _enfoquesGuardados = JSON.parse(card.getAttribute('data-enfoques-imagenes') || '[]');
    } catch (e) { _enfoquesGuardados = []; }
    _editEnfoquesExistentes = _editImagenesExistentes.map(function (_, idx) {
        var val = _enfoquesGuardados[idx] || '';
        var partes = val ? val.split(',') : [];
        var x = parseFloat(partes[0]), y = parseFloat(partes[1]);
        return { x: isNaN(x) ? 50 : x, y: isNaN(y) ? 0 : y };
    });
    _editImagenesNuevas = [];
    _renderizarGaleriaExistentesEdit();
    _renderizarGaleriaNuevasEdit();
    _actualizarContadorImagenesEdit();

    // ── Prellenar campos de texto ──
    _setValorEdit('inputNombreProductoEdit',        card.getAttribute('data-nombre') || '');
    _setValorEdit('inputTextoImagenProductoEdit',   card.getAttribute('data-texto-imagen') || '');
    var _chkMostrarTxtEdit = document.getElementById('inputMostrarTextoImagenProductoEdit');
    if (_chkMostrarTxtEdit) _chkMostrarTxtEdit.checked = card.getAttribute('data-mostrar-texto-imagen') !== '0';
    _setValorEdit('inputPrecioProductoEdit',         _esSinPrecio(card) ? '' : (card.getAttribute('data-precio') || ''));
    _setValorEdit('inputPrecioMayoreoProductoEdit',  card.getAttribute('data-precio-bazar') || '');
    _setValorEdit('inputDescripcionProductoEdit',    card.getAttribute('data-descripcion') || '');
    _setValorEdit('inputVideoYoutubeProductoEdit',   card.getAttribute('data-video') || '');
    _setValorEdit('inputAltoProductoEdit',           card.getAttribute('data-alto') || '');
    _setValorEdit('inputAnchoProductoEdit',          card.getAttribute('data-ancho') || '');
    _setValorEdit('inputStockProductoEdit',          card.getAttribute('data-existencia') || '');
    _setValorEdit('inputPrecioOfertaProductoEdit',   card.getAttribute('data-precio-oferta') || '');
    _lpCargar('edit', _esSinPrecio(card) ? 'sinprecio' : (_esRevisarPrecios(card) ? 'revisar' : 'precio'), _esRevisarPrecios(card) ? _listaPreciosCard(card) : []);

    // ── Etiqueta principal (una o varias) ──
    var tiposCard = (card.getAttribute('data-tipos') || card.getAttribute('data-tipo') || '')
        .split('|').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
    document.querySelectorAll('.chk-etiqueta-principal-producto-edit').forEach(function (chk) {
        chk.checked = tiposCard.indexOf(chk.value.trim().toLowerCase()) !== -1;
    });

    // ── Etiquetas de evento (checkboxes + campo "otro" para lo que no coincida) ──
    var eventosCard = (card.getAttribute('data-evento') || '').split('|').map(function (s) { return s.trim(); }).filter(Boolean);
    var checks = document.querySelectorAll('.chk-evento-producto-edit');
    checks.forEach(function (chk) { chk.checked = false; });
    var sobrantes = [];
    eventosCard.forEach(function (slug) {
        var encontrado = false;
        checks.forEach(function (chk) {
            if (chk.value === slug) { chk.checked = true; encontrado = true; }
        });
        if (!encontrado) sobrantes.push(slug);
    });
    _setValorEdit('inputEventoOtroProductoEdit', sobrantes.join(', '));

    // ── Oferta / Más vendido ──
    var chkOferta = document.getElementById('inputEnOfertaProductoEdit');
    if (chkOferta) chkOferta.checked = card.getAttribute('data-oferta') === '1';
    _toggleZonaOfertaProductoEdit();
    var chkMV = document.getElementById('inputMasVendidoProductoEdit');
    if (chkMV) chkMV.checked = card.getAttribute('data-mas-vendido') === '1';

    _statusEdit('', false);

    var p = document.getElementById('pantallaEditarProducto');
    if (!p) return;
    p.classList.add('activo');
    _bloquearScrollBody();
    if (typeof _modalActivo !== 'undefined') _modalActivo = 'editarProducto';
    history.pushState({ kukumitaModal: 'editarProducto' }, '');
}

function _setValorEdit(id, valor) {
    var el = document.getElementById(id);
    if (el) el.value = valor || '';
}

function cerrarPantallaEditarProducto() {
    var p = document.getElementById('pantallaEditarProducto');
    if (p) p.classList.remove('activo');
    _desbloquearScrollBody();
    if (history.state && history.state.kukumitaModal === 'editarProducto') {
        history.replaceState(null, '');
    }
}

// ── Eliminar el producto que se está editando (también lo borra de la hoja de Google Sheets) ──
// Usa la acción «eliminar» del Apps Script: quita la fila y sube las de abajo (sin mover la configuración del bazar).
async function eliminarProductoEdit() {
    if (_editEliminando || _editGuardando || _editMoviendo) return;

    var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
    if (!_esAdminUI(user)) { _statusEdit('Tu sesión no está autorizada.', true); return; }
    if (!_editFilaActual || !_editNombreOriginal) { _statusEdit('No se pudo identificar el producto a eliminar.', true); return; }

    if (!window.confirm('¿Eliminar «' + _editNombreOriginal + '» de la hoja de Google Sheets?\n\n' +
        'Esta acción no se puede deshacer y el producto desaparecerá del sitio para todos.')) return;

    var btn = document.getElementById('btnEliminarProductoEdit');
    _editEliminando = true;
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Eliminando…'; }
    _statusEdit('Eliminando de la hoja… no cierres esta pantalla.', false);

    try {
        var idToken = await user.getIdToken(true);
        var resp = await fetch(ADMIN_ENDPOINT, {
            method:  'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body:    JSON.stringify({ accion: 'eliminar', idToken: idToken, filaEditar: _editFilaActual, nombreActual: _editNombreOriginal })
        });
        var data = await resp.json();
        if (!data.ok) throw new Error(data.error || 'Error del servidor');

        mostrarToast('🗑️ Producto eliminado');
        _statusEdit('', false);
        cerrarPantallaEditarProducto();
        var cerrarMP = (typeof cerrarModalProducto === 'function') ? cerrarModalProducto : window.cerrarModalProducto;
        if (typeof cerrarMP === 'function') { try { cerrarMP(); } catch (e) { } }
        // Las filas de abajo subieron una posición: se recarga el catálogo desde la hoja
        if (typeof cargarDesdeGoogleSheets === 'function') setTimeout(cargarDesdeGoogleSheets, 1200);
        _avisoImgbbEliminado(data);
    } catch (err) {
        console.error('Error eliminando producto:', err);
        var m = String((err && err.message) || 'No se pudo eliminar');
        // Si el Apps Script aún no tiene el código nuevo, cae en la rama de «agregar producto» y responde esto:
        if (/Falta el imagen|Falta la imagen|Falta el nombre|Precio inv/i.test(m)) m = 'el Apps Script todavía no tiene la acción de eliminar: pega el codigo.gs nuevo y publícalo otra vez.';
        _statusEdit('❌ ' + m, true);
    } finally {
        _editEliminando = false;
        if (btn) { btn.disabled = false; btn.textContent = '🗑️ Eliminar producto'; }
    }
}

// Las imágenes del producto siguen en ImgBB: el servidor devuelve un enlace de borrado por imagen (cuando lo tiene guardado)
function _avisoImgbbEliminado(d) {
    var enlaces = (d && d.imgbbBorrar) || [], sin = (d && d.imgbbSinEnlace) || 0;
    if (!enlaces.length && !sin) return;
    var fondo = document.createElement('div');
    fondo.className = 'ep-imgbb-fondo';
    var caja = document.createElement('div'); caja.className = 'ep-imgbb-caja';
    var t = document.createElement('h4'); t.textContent = 'Imágenes en ImgBB'; caja.appendChild(t);
    if (enlaces.length) {
        var p = document.createElement('p'); p.textContent = 'Para borrarlas también de tu galería de ImgBB abre cada enlace y confirma ahí el borrado:'; caja.appendChild(p);
        enlaces.forEach(function (u, i) {
            var a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer';
            a.textContent = 'Borrar imagen ' + (i + 1) + ' en ImgBB ↗'; caja.appendChild(a);
        });
    }
    if (sin) {
        var p2 = document.createElement('p');
        p2.textContent = (sin === 1 ? 'Una imagen se subió' : sin + ' imágenes se subieron') + ' antes de que el sistema guardara enlaces de borrado; tendrás que quitarla' + (sin === 1 ? '' : 's') + ' a mano desde tu cuenta de ImgBB.';
        caja.appendChild(p2);
    }
    var ok = document.createElement('button'); ok.type = 'button'; ok.textContent = 'Listo';
    ok.addEventListener('click', function () { fondo.remove(); });
    caja.appendChild(ok); fondo.appendChild(caja); document.body.appendChild(fondo);
}
window.eliminarProductoEdit = eliminarProductoEdit;

function _statusEdit(msg, esError) {
    var el = document.getElementById('statusEdicionProducto');
    if (!el) return;
    el.textContent = msg || '';
    el.style.color = esError ? '#c0392b' : '';
}

// Dibuja las miniaturas de las imágenes que YA tenía el producto, cada una
// con su ✕ en la esquina superior derecha para quitarla (se aplica al
// guardar los cambios; no borra nada en la hoja hasta ese momento).
function _renderizarGaleriaExistentesEdit() {
    var cont = document.getElementById('galeriaImagenesExistentesEdit');
    var titulo = document.getElementById('tituloGaleriaExistenteEdit');
    if (!cont) return;
    cont.innerHTML = '';
    _editImagenesExistentes.forEach(function (url, idx) {
        var mini = document.createElement('div');
        mini.className = 'miniatura-imagen-producto es-existente';
        var img = document.createElement('img');
        img.src = url;
        img.alt = 'Imagen actual ' + (idx + 1);
        mini.appendChild(img);
        var btnConfig = document.createElement('button');
        btnConfig.type = 'button';
        btnConfig.className = 'btn-config-miniatura';
        btnConfig.textContent = '⋮';
        btnConfig.title = 'Elegir qué se ve en el catálogo';
        btnConfig.onclick = function () {
            var enfoque = _editEnfoquesExistentes[idx] || { x: 50, y: 0 };
            abrirModalRecorteImagen(url, enfoque.x, enfoque.y, function (x, y) {
                _editEnfoquesExistentes[idx] = { x: x, y: y };
            });
        };
        mini.appendChild(btnConfig);
        var btnX = document.createElement('button');
        btnX.type = 'button';
        btnX.className = 'btn-quitar-miniatura';
        btnX.textContent = '✕';
        btnX.title = 'Quitar esta imagen';
        btnX.onclick = function () { quitarImagenExistenteEdit(idx); };
        mini.appendChild(btnX);
        cont.appendChild(mini);
    });
    if (titulo) titulo.style.display = _editImagenesExistentes.length ? 'block' : 'none';
}

// Quita una imagen YA GUARDADA (por su posición en el arreglo). El cambio
// solo se aplica de verdad al presionar "Guardar cambios".
function quitarImagenExistenteEdit(idx) {
    _editImagenesExistentes.splice(idx, 1);
    _editEnfoquesExistentes.splice(idx, 1);
    _renderizarGaleriaExistentesEdit();
    _actualizarContadorImagenesEdit();
    _statusEdit('', false);
}

// Dibuja las miniaturas de las imágenes NUEVAS (con ✕, aún no se han subido)
function _renderizarGaleriaNuevasEdit() {
    var cont = document.getElementById('galeriaImagenesNuevasEdit');
    var titulo = document.getElementById('tituloGaleriaNuevaEdit');
    if (!cont) return;
    cont.innerHTML = '';
    for (var i = 0; i < _editImagenesNuevas.length; i++) {
        (function (idx) {
            var mini = document.createElement('div');
            mini.className = 'miniatura-imagen-producto';
            var img = document.createElement('img');
            img.src = _editImagenesNuevas[idx].dataUrl;
            img.alt = 'Imagen nueva ' + (idx + 1);
            mini.appendChild(img);
            var btnConfig = document.createElement('button');
            btnConfig.type = 'button';
            btnConfig.className = 'btn-config-miniatura';
            btnConfig.textContent = '⋮';
            btnConfig.title = 'Elegir qué se ve en el catálogo';
            btnConfig.onclick = function () {
                var item = _editImagenesNuevas[idx];
                abrirModalRecorteImagen(item.dataUrl, item.enfoqueX, item.enfoqueY, function (x, y) {
                    item.enfoqueX = x; item.enfoqueY = y;
                });
            };
            mini.appendChild(btnConfig);
            var btnX = document.createElement('button');
            btnX.type = 'button';
            btnX.className = 'btn-quitar-miniatura';
            btnX.textContent = '✕';
            btnX.title = 'Quitar esta imagen nueva';
            btnX.onclick = function () { quitarImagenNuevaEdit(idx); };
            mini.appendChild(btnX);
            cont.appendChild(mini);
        })(i);
    }
    if (titulo) titulo.style.display = _editImagenesNuevas.length ? 'block' : 'none';
}

function quitarImagenNuevaEdit(idx) {
    _editImagenesNuevas.splice(idx, 1);
    _renderizarGaleriaNuevasEdit();
    _actualizarContadorImagenesEdit();
    _statusEdit('', false);
}

function _actualizarContadorImagenesEdit() {
    var contador = document.getElementById('contadorImagenesEdit');
    if (!contador) return;
    var total = _editImagenesExistentes.length + _editImagenesNuevas.length;
    if (total > 0) {
        contador.style.display = 'inline-block';
        contador.textContent = total + '/' + LIMITE_IMAGENES_PRODUCTO + ' imágenes (' +
            _editImagenesExistentes.length + ' actuales + ' + _editImagenesNuevas.length + ' nuevas)';
    } else {
        contador.style.display = 'none';
        contador.textContent = '';
    }
}

// (La apertura del selector de imágenes de edición ahora la maneja
// toggleMenuImagenProductoEdit(), arriba — con las opciones de
// Tomar foto / Elegir de la galería.)

// Convierte y AGREGA (a la galería de "nuevas") uno o varios archivos,
// reutilizando el mismo conversor a WebP que usa el alta de productos.
function procesarImagenProductoEdit(event) {
    var archivos = Array.prototype.slice.call(event.target.files || []);
    event.target.value = '';
    if (!archivos.length) return;

    var espacioDisponible = LIMITE_IMAGENES_PRODUCTO - (_editImagenesExistentes.length + _editImagenesNuevas.length);
    if (espacioDisponible <= 0) {
        _statusEdit('Ya alcanzaste el límite de ' + LIMITE_IMAGENES_PRODUCTO + ' imágenes.', true);
        return;
    }
    var sobraron = archivos.length > espacioDisponible;
    archivos = archivos.slice(0, espacioDisponible);

    _statusEdit('Convirtiendo ' + archivos.length + ' imagen(es)…', false);

    var promesas = archivos.map(function (archivo) {
        return _convertirArchivoImagenProducto(archivo).catch(function (err) {
            return { error: err, nombreArchivo: archivo.name };
        });
    });

    Promise.all(promesas).then(function (resultados) {
        var agregadas = 0, errores = [];
        resultados.forEach(function (r) {
            if (r && r.error) { errores.push(r.nombreArchivo + ': ' + r.error); return; }
            r.enfoqueX = 50;
            r.enfoqueY = 50;
            _editImagenesNuevas.push(r);
            agregadas++;
        });
        _renderizarGaleriaNuevasEdit();
        _actualizarContadorImagenesEdit();

        if (errores.length) {
            _statusEdit('Se agregaron ' + agregadas + '. Fallaron: ' + errores.join(' / '), true);
        } else if (sobraron) {
            _statusEdit('Se agregaron ' + agregadas + '. Llegaste al límite de ' + LIMITE_IMAGENES_PRODUCTO + '.', false);
        } else {
            _statusEdit('Se agregaron ' + agregadas + ' imagen(es) nueva(s).', false);
        }
    });
}

async function guardarEdicionProducto() {
    if (_editGuardando) return;

    var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
    if (!_esAdminUI(user)) {
        _statusEdit('Tu sesión no está autorizada.', true);
        return;
    }
    if (!_editFilaActual) {
        _statusEdit('No se pudo identificar el producto a editar.', true);
        return;
    }

    var nombre          = ((document.getElementById('inputNombreProductoEdit')          || {}).value || '').trim();
    var textoImagen     = ((document.getElementById('inputTextoImagenProductoEdit')     || {}).value || '').replace(/[\r\n\t]+/g, ' ').trim();
    var mostrarTextoImagen = (document.getElementById('inputMostrarTextoImagenProductoEdit') || {}).checked === false ? 'no' : 'si';
    var descripcion     = ((document.getElementById('inputDescripcionProductoEdit')     || {}).value || '').trim();
    var precio          = ((document.getElementById('inputPrecioProductoEdit')          || {}).value || '').trim();
    var precioMayoreo   = ((document.getElementById('inputPrecioMayoreoProductoEdit')   || {}).value || '').trim();
    var stock           = ((document.getElementById('inputStockProductoEdit')           || {}).value || '').trim();
    var etiquetaPrincipal = Array.prototype.slice.call(document.querySelectorAll('.chk-etiqueta-principal-producto-edit:checked'))
        .map(function (chk) { return chk.value; }).join('|');
    var eventosSeleccionados = Array.prototype.slice.call(document.querySelectorAll('.chk-evento-producto-edit:checked'))
        .map(function (chk) { return chk.value; });
    var eventoOtro = ((document.getElementById('inputEventoOtroProductoEdit') || {}).value || '').trim();
    if (eventoOtro) eventosSeleccionados.push(eventoOtro);
    var etiquetaEvento = eventosSeleccionados.join('|');
    var enOferta        = ((document.getElementById('inputEnOfertaProductoEdit')   || {}).checked) ? 'si' : '';
    var masVendido      = ((document.getElementById('inputMasVendidoProductoEdit') || {}).checked) ? 'si' : '';
    var alto            = ((document.getElementById('inputAltoProductoEdit')  || {}).value || '').trim();
    var ancho           = ((document.getElementById('inputAnchoProductoEdit') || {}).value || '').trim();
    var videoYoutube    = ((document.getElementById('inputVideoYoutubeProductoEdit') || {}).value || '').trim();
    var precioOferta    = ((document.getElementById('inputPrecioOfertaProductoEdit') || {}).value || '').trim();

    var modoPrecio = _lpModo('edit'), listaPrecios = '';
    if (modoPrecio === 'revisar') {
        var _rl = _lpRecolectar('edit');
        if (!_rl.ok) { _statusEdit(_rl.error, true); return; }
        precio = String(_rl.minimo); precioMayoreo = ''; precioOferta = '';
    } else if (modoPrecio === 'sinprecio') {
        precio = '0'; precioMayoreo = ''; precioOferta = '';   // «Sin precio»: se guarda 0 y el servidor marca la columna T
    }

    if (!nombre) { _statusEdit('Escribe el nombre del producto.', true); return; }
    if (precio === '' || isNaN(Number(precio)) || Number(precio) < 0) {
        _statusEdit('Escribe un precio válido.', true); return;
    }
    if (precioMayoreo !== '' && (isNaN(Number(precioMayoreo)) || Number(precioMayoreo) < 0)) {
        _statusEdit('El precio de mayoreo debe ser un número válido.', true); return;
    }
    if (stock !== '' && (isNaN(Number(stock)) || Number(stock) < 0)) {
        _statusEdit('La existencia debe ser un número.', true); return;
    }
    if (videoYoutube !== '' && !/^https:\/\/(www\.)?youtube\.com\/embed\/[\w-]{11}(\?.*)?$/.test(videoYoutube)) {
        _statusEdit('El video debe ser un link embed de YouTube (youtube.com/embed/…).', true); return;
    }
    if (precioOferta !== '' && (isNaN(Number(precioOferta)) || Number(precioOferta) < 0)) {
        _statusEdit('El precio de oferta debe ser un número válido.', true); return;
    }
    if (precioOferta !== '' && precio !== '' && Number(precioOferta) >= Number(precio)) {
        _statusEdit('El precio de oferta debe ser menor al precio original.', true); return;
    }
    if (_editImagenesExistentes.length + _editImagenesNuevas.length === 0) {
        _statusEdit('El producto debe tener al menos una imagen.', true); return;
    }

    var btn = document.getElementById('btnGuardarEdicionProducto');
    _editGuardando = true;
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Guardando…'; }
    _statusEdit(_editImagenesNuevas.length ? 'Subiendo imágenes nuevas y guardando cambios…' : 'Guardando cambios…', false);

    try {
        var idToken = await user.getIdToken(true);
        if (modoPrecio === 'revisar') listaPrecios = await _lpResolverParaGuardar(_rl, idToken, function (m) { _statusEdit(m, false); });

        var cuerpo = {
            accion:            'editar',
            idToken:           idToken,
            filaEditar:        _editFilaActual,
            nombre:            nombre,
            textoImagen:       textoImagen,
            mostrarTextoImagen: mostrarTextoImagen,
            descripcion:       descripcion,
            precio:            precio,
            precioMayoreo:     precioMayoreo,
            existencia:        stock,
            etiquetaPrincipal: etiquetaPrincipal,
            etiquetaEvento:    etiquetaEvento,
            enOferta:          enOferta,
            masVendido:        masVendido,
            alto:              alto,
            ancho:             ancho,
            video:             videoYoutube,
            precioOferta:      precioOferta,
            modoPrecio:        (modoPrecio === 'revisar' || modoPrecio === 'sinprecio') ? modoPrecio : '',
            listaPrecios:      listaPrecios,
            imagenesNuevas:        _editImagenesNuevas.map(function (x) { return x.base64; }),
            imagenesNuevasNombres: _editImagenesNuevas.map(function (x) { return x.nombre; }),
            // Las que quedaron (ya guardadas) después de quitar las que el usuario
            // marcó con ✕. El servidor las cruza contra lo que hay en la hoja
            // por seguridad, y a estas les agrega las nuevas subidas.
            imagenesExistentes:    _editImagenesExistentes.slice(),
            // Enfoque ("X,Y" en %) de cada imagen, en el MISMO ORDEN que las
            // listas de arriba, para que el servidor arme la lista final alineada.
            enfoquesExistentes:    _editEnfoquesExistentes.map(function (e) { return e ? (e.x + ',' + e.y) : ''; }),
            enfoquesNuevos:        _editImagenesNuevas.map(function (x) { return x.enfoqueX + ',' + x.enfoqueY; })
        };

        var resp = await fetch(ADMIN_ENDPOINT, {
            method:  'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body:    JSON.stringify(cuerpo)
        });

        var data = await resp.json();
        if (!data.ok) throw new Error(data.error || 'Error del servidor');

        mostrarToast('✅ Producto actualizado');
        _statusEdit('✅ Cambios guardados en la fila ' + data.fila, false);

        if (typeof cargarDesdeGoogleSheets === 'function') {
            setTimeout(cargarDesdeGoogleSheets, 1200);
        }

        setTimeout(cerrarPantallaEditarProducto, 900);

    } catch (err) {
        console.error('Error editando producto:', err);
        _statusEdit('❌ ' + (err.message || 'No se pudo guardar'), true);
    } finally {
        _editGuardando = false;
        if (btn) { btn.disabled = false; btn.textContent = '💾 Guardar cambios'; }
    }
}

// ─────────────────────────────────────────────────────────────
//  REUBICAR PRODUCTO A OTRA FILA (botón "Mover a esa posición")
// ─────────────────────────────────────────────────────────────
// Es una acción independiente de "Guardar cambios": se aplica al instante.
// Si la fila destino ya tiene otro producto, el servidor simplemente
// INTERCAMBIA los dos productos de lugar (ver moverProducto() en Codigo.gs).
// ─────────────────────────────────────────────────────────────
//  REUBICAR PRODUCTO DESDE EL BADGE "# fila" DEL SUBMENU (atajo rápido)
// ─────────────────────────────────────────────────────────────
// Mismo mecanismo que moverProductoEdit() (intercambio de filas en el
// Apps Script), pero disparado directamente desde el badge de número de
// fila en el modal de producto, sin necesidad de abrir "Editar producto".
// Solo los 4 correos en ADMIN_EMAILS pueden ver/usar esto (ver
// inyectarEtiquetasModal()). En vez de un window.prompt (se ve como el
// navegador y desentona con el diseño del sitio), abre un submenú propio
// con la misma estética que "Compartir producto" (ver #submenuMoverProducto).
var _mpCardActual       = null; // <card> del producto que se está reubicando
var _mpFilaActualGlobal = null; // fila actual de ese producto en Sheets

function _abrirMoverProductoDesdeModal(card) {
    var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
    if (!_esAdminUI(user)) return; // el badge ya está oculto/no-clickeable para no-admins

    var filaActual = card.getAttribute('data-sheet-row') || '';
    if (!filaActual) return;

    _mpCardActual       = card;
    _mpFilaActualGlobal = filaActual;

    var textoFila = document.getElementById('mpFilaActualTexto');
    if (textoFila) textoFila.textContent = filaActual;

    var input = document.getElementById('mpInputFilaDestino');
    if (input) input.value = '';

    var err = document.getElementById('mpMoverError');
    if (err) err.style.display = 'none';

    var btn = document.getElementById('mpBtnConfirmarMover');
    if (btn) { btn.disabled = false; btn.textContent = '✅ Mover'; }

    var modal = document.getElementById('submenuMoverProducto');
    if (!modal) return;
    modal.classList.add('abierto');
    _bloquearScrollBody();
    setTimeout(function () { if (input) input.focus(); }, 250);
}

function cerrarSubmenuMoverProducto() {
    var modal = document.getElementById('submenuMoverProducto');
    if (modal) modal.classList.remove('abierto');
    _desbloquearScrollBody();
}

function confirmarMoverProducto() {
    var input = document.getElementById('mpInputFilaDestino');
    var err   = document.getElementById('mpMoverError');
    var entrada = input ? input.value.trim() : '';

    var mostrarError = function (msg) {
        if (err) { err.textContent = msg; err.style.display = 'block'; }
    };

    if (entrada === '' || isNaN(Number(entrada)) || !Number.isInteger(Number(entrada)) || Number(entrada) < 2) {
        mostrarError('❌ Escribe un número de fila válido (2 en adelante).');
        return;
    }
    if (Number(entrada) === Number(_mpFilaActualGlobal)) {
        mostrarError('Ya está en esa fila.');
        return;
    }
    if (err) err.style.display = 'none';

    var card        = _mpCardActual;
    var filaActual  = _mpFilaActualGlobal;
    cerrarSubmenuMoverProducto();
    _ejecutarMoverProductoRapido(card, filaActual, entrada);
}

// Cerrar el submenú de mover producto al hacer clic en el fondo
_ready(function () {
    var _mp = document.getElementById('submenuMoverProducto');
    if (_mp) _mp.addEventListener('click', function (e) { if (e.target === this) cerrarSubmenuMoverProducto(); });
});

async function _ejecutarMoverProductoRapido(card, filaOrigen, filaDestino) {
    var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
    if (!_esAdminUI(user)) return;

    var badge = document.getElementById('mpSheetRowBadge');
    var textoOriginal = badge ? badge.textContent : '';
    if (badge) badge.textContent = '…';

    try {
        var idToken = await user.getIdToken(true);
        var cuerpo = {
            accion:      'mover',
            idToken:     idToken,
            filaEditar:  filaOrigen,
            filaDestino: filaDestino
        };

        var resp = await fetch(ADMIN_ENDPOINT, {
            method:  'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body:    JSON.stringify(cuerpo)
        });
        var data = await resp.json();
        if (!data.ok) throw new Error(data.error || 'Error del servidor');

        card.setAttribute('data-sheet-row', String(data.fila));
        if (badge) {
            badge.textContent = '# ' + data.fila;
            badge.title = 'Fila ' + data.fila + ' en Google Sheets — toca para reubicar';
        }

        var aviso = data.intercambiado
            ? (' (intercambió lugar con "' + data.nombreIntercambiado + '")')
            : '';
        mostrarToast('✅ Movido a la fila ' + data.fila + aviso);

        if (typeof cargarDesdeGoogleSheets === 'function') {
            setTimeout(cargarDesdeGoogleSheets, 1200);
        }

    } catch (err) {
        console.error('Error moviendo producto:', err);
        if (badge) badge.textContent = textoOriginal;
        mostrarToast('❌ ' + (err.message || 'No se pudo mover'));
    }
}

function _statusMoverProducto(msg, esError) {
    var el = document.getElementById('statusMoverProducto');
    if (!el) return;
    el.textContent = msg || '';
    el.style.color = esError ? '#c0392b' : '';
}

async function moverProductoEdit() {
    if (_editMoviendo) return;

    var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
    if (!_esAdminUI(user)) {
        _statusMoverProducto('Tu sesión no está autorizada.', true);
        return;
    }
    if (!_editFilaActual) {
        _statusMoverProducto('No se pudo identificar el producto.', true);
        return;
    }

    var filaDestino = ((document.getElementById('inputFilaMoverProductoEdit') || {}).value || '').trim();
    if (filaDestino === '' || isNaN(Number(filaDestino)) || !Number.isInteger(Number(filaDestino)) || Number(filaDestino) < 2) {
        _statusMoverProducto('Escribe una fila válida (número entero de 2 en adelante).', true);
        return;
    }
    if (Number(filaDestino) === Number(_editFilaActual)) {
        _statusMoverProducto('El producto ya está en esa fila.', true);
        return;
    }

    var btn = document.getElementById('btnMoverProductoEdit');
    _editMoviendo = true;
    if (btn) btn.disabled = true;
    _statusMoverProducto('Moviendo producto…', false);

    try {
        var idToken = await user.getIdToken(true);

        var cuerpo = {
            accion:      'mover',
            idToken:     idToken,
            filaEditar:  _editFilaActual,
            filaDestino: filaDestino
        };

        var resp = await fetch(ADMIN_ENDPOINT, {
            method:  'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body:    JSON.stringify(cuerpo)
        });

        var data = await resp.json();
        if (!data.ok) throw new Error(data.error || 'Error del servidor');

        _editFilaActual = String(data.fila);
        var spanFilaActual = document.getElementById('filaActualProductoEdit');
        if (spanFilaActual) spanFilaActual.textContent = _editFilaActual;
        var inputMover = document.getElementById('inputFilaMoverProductoEdit');
        if (inputMover) inputMover.value = '';

        var aviso = data.intercambiado
            ? (' (intercambió lugar con "' + data.nombreIntercambiado + '")')
            : '';
        mostrarToast('✅ Producto movido a la fila ' + data.fila);
        _statusMoverProducto('✅ Ahora está en la fila ' + data.fila + aviso, false);

        // Recargar catálogo para que el orden se refleje de inmediato
        if (typeof cargarDesdeGoogleSheets === 'function') {
            setTimeout(cargarDesdeGoogleSheets, 1200);
        }

    } catch (err) {
        console.error('Error moviendo producto:', err);
        _statusMoverProducto('❌ ' + (err.message || 'No se pudo mover'), true);
    } finally {
        _editMoviendo = false;
        if (btn) btn.disabled = false;
    }
}


// ═══════════════════════════════════════════════════════════════════════════
//  ETIQUETAS PERSONALIZADAS (Etiqueta principal / Etiqueta de evento)
//  Las que crea el administrador se guardan en la pestaña «EtiquetasPersonalizadas» de la hoja
//  (la crea sola el Apps Script) y se muestran como casillas en «Agregar» y «Editar producto».
// ═══════════════════════════════════════════════════════════════════════════
var _etiquetasPersonalizadas = [];   // [{ tipo: 'principal'|'evento', valor, texto }]
var _creandoEtiqueta = false;

// Mismo formato que usa el catálogo para las etiquetas de evento (sin acentos, minúsculas, guiones)
function _slugEtiquetaEvento(t) {
    return String(t || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
}

// Agrega la casilla en las dos pantallas (agregar y editar). Devuelve las casillas creadas (o las ya existentes).
function _pintarEtiquetaPersonalizada(tipo, valor, texto) {
    var grids = (tipo === 'evento')
        ? [['gridEventosProducto', 'chk-evento-producto'], ['gridEventosProductoEdit', 'chk-evento-producto-edit']]
        : [['gridEtiquetaPrincipalProducto', 'chk-etiqueta-principal-producto'], ['gridEtiquetaPrincipalProductoEdit', 'chk-etiqueta-principal-producto-edit']];
    var resultado = [];
    grids.forEach(function (g) {
        var grid = document.getElementById(g[0]);
        if (!grid) return;
        var existente = null;
        grid.querySelectorAll('input[type="checkbox"]').forEach(function (chk) {
            if (chk.value.trim().toLowerCase() === String(valor).trim().toLowerCase()) existente = chk;
        });
        if (existente) { resultado.push(existente); return; }
        var lab = document.createElement('label');
        lab.className = 'check-evento-producto';
        var inp = document.createElement('input');
        inp.type = 'checkbox'; inp.className = g[1]; inp.value = valor;
        inp.setAttribute('data-personalizada', '1');
        var sp = document.createElement('span');
        sp.textContent = texto;
        lab.appendChild(inp); lab.appendChild(sp);
        grid.appendChild(lab);
        resultado.push(inp);
    });
    return resultado;
}

// Lee la pestaña de etiquetas al abrir el sitio (si no existe todavía, simplemente no hay ninguna)
function _cargarEtiquetasPersonalizadas() {
    if (typeof SHEET_ID === 'undefined') return;
    var url = 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/gviz/tq?tqx=out:csv&sheet=' +
        encodeURIComponent('EtiquetasPersonalizadas') + '&_=' + Date.now();
    fetch(url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (txt) {
            var filas = parsearCSV(txt);
            // Si la pestaña no existe, Google devuelve otra hoja: se valida el encabezado para no confundirse
            if (!filas.length || (filas[0][0] || '').trim().toLowerCase() !== 'tipo' || (filas[0][1] || '').trim().toLowerCase() !== 'valor') return;
            for (var i = 1; i < filas.length; i++) {
                var tipo = (filas[i][0] || '').trim().toLowerCase();
                var valor = (filas[i][1] || '').trim();
                var texto = (filas[i][2] || '').trim() || valor;
                if ((tipo !== 'principal' && tipo !== 'evento') || !valor) continue;
                _etiquetasPersonalizadas.push({ tipo: tipo, valor: valor, texto: texto });
                _pintarEtiquetaPersonalizada(tipo, valor, texto);
            }
        })
        .catch(function (e) { console.warn('[Kukumita] No se pudieron cargar las etiquetas personalizadas:', e); });
}

async function crearEtiquetaPersonalizada(tipo, inputId) {
    if (_creandoEtiqueta) return;
    var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
    if (!_esAdminUI(user)) { mostrarToast('Tu sesión no está autorizada.'); return; }
    var input = document.getElementById(inputId);
    if (!input) return;
    var texto = input.value.replace(/[\r\n\t|,]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[=+\-@]+/, '').trim();
    if (!texto) { mostrarToast('Escribe el nombre de la etiqueta.'); return; }
    var valorLocal = (tipo === 'evento') ? _slugEtiquetaEvento(texto) : texto;
    if (!valorLocal) { mostrarToast('Ese nombre no es válido, usa letras o números.'); return; }

    // ¿Ya existe (de las de fábrica o una creada antes)? Entonces solo se marca.
    var gridId = (tipo === 'evento') ? '#gridEventosProducto' : '#gridEtiquetaPrincipalProducto';
    var gridIdEdit = gridId + 'Edit';
    var esEdit = /Edit$/.test(inputId);
    var existente = null;
    document.querySelectorAll((esEdit ? gridIdEdit : gridId) + ' input[type="checkbox"]').forEach(function (chk) {
        if (chk.value.trim().toLowerCase() === valorLocal.toLowerCase()) existente = chk;
    });
    if (existente) {
        existente.checked = true;
        existente.dispatchEvent(new Event('change', { bubbles: true }));
        input.value = '';
        mostrarToast('Esa etiqueta ya existía: quedó marcada.');
        return;
    }

    var btn = input.parentNode.querySelector('.btn-nueva-etiqueta');
    _creandoEtiqueta = true;
    if (btn) { btn.disabled = true; btn.textContent = '⏳'; }
    try {
        var idToken = await user.getIdToken(true);
        var resp = await fetch(ADMIN_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ accion: 'etiqueta', idToken: idToken, tipo: tipo, texto: texto })
        });
        var data = await resp.json();
        if (!data.ok) throw new Error(data.error || 'Error del servidor');

        var valor = data.valor || valorLocal, textoFinal = data.texto || texto;
        _etiquetasPersonalizadas.push({ tipo: tipo, valor: valor, texto: textoFinal });
        var casillas = _pintarEtiquetaPersonalizada(tipo, valor, textoFinal);
        // Se marca en el formulario donde se creó
        var sel = (esEdit ? gridIdEdit : gridId);
        casillas.forEach(function (chk) {
            if (chk.closest(sel)) {
                chk.checked = true;
                chk.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });
        input.value = '';
        mostrarToast(data.duplicado ? 'Esa etiqueta ya estaba guardada: quedó marcada.' : '✅ Etiqueta creada y guardada');
    } catch (err) {
        console.error('Error creando etiqueta:', err);
        mostrarToast('❌ ' + (err.message || 'No se pudo crear la etiqueta'));
    } finally {
        _creandoEtiqueta = false;
        if (btn) { btn.disabled = false; btn.textContent = '➕ Crear'; }
    }
}

// Enter dentro del campo = Crear
document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !e.target || !/^inputNuevaEtiqueta/.test(e.target.id || '')) return;
    e.preventDefault();
    var b = e.target.parentNode.querySelector('.btn-nueva-etiqueta');
    if (b) b.click();
});

_cargarEtiquetasPersonalizadas();


// ═══════════════════════════════════════════════════════════════════════════
//  OCULTAR / MOSTRAR EL TEXTO SOBRE LA IMAGEN desde las tarjetas del catálogo (solo administradores)
//  Guarda «no» / «si» en la columna S del producto (acción «textoimagen» del Apps Script) y actualiza
//  de inmediato la tarjeta del catálogo.
// ═══════════════════════════════════════════════════════════════════════════
var _alternandoTextoImagen = false;

function _aplicarEstadoTextoImagen(idx, mostrar) {
    document.querySelectorAll('[data-idx="' + idx + '"]').forEach(function (c) {
        if (!c.classList.contains('card-dinamica')) return;
        c.setAttribute('data-mostrar-texto-imagen', mostrar ? '1' : '0');
        var t = c.querySelector('.texto-sobre-imagen');
        if (t) { t.classList.toggle('texto-sobre-imagen-oculto', !mostrar); if (mostrar || document.body.classList.contains('kk-admin-ui')) _ajustarTextoCard(t); }
        var b = c.querySelector('.btn-texto-card');
        if (b) {
            b.textContent = mostrar ? '👁️' : '🚫';
            b.title = mostrar ? 'Ocultar el texto sobre la imagen' : 'Mostrar el texto sobre la imagen';
            b.setAttribute('aria-label', b.title);
        }
    });
}

// Muestra / oculta y pone el icono correcto del botón del texto en el modal del producto
function _refrescarBtnTextoModal() {
    var b = document.getElementById('mpBtnTextoProducto'), c = window._mpCardActual;
    if (!b) return;
    var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
    var orig = (c && c._cardOriginal) ? c._cardOriginal() : c;
    var admin = (typeof _esAdminUI === 'function') ? _esAdminUI(user) : false;
    var tieneTexto = !!(orig && orig.getAttribute('data-texto-imagen'));
    b.style.display = (admin && tieneTexto) ? 'flex' : 'none';
    var visible = !orig || orig.getAttribute('data-mostrar-texto-imagen') !== '0';
    b.textContent = visible ? '👁️' : '🚫';
    b.title = visible ? 'Ocultar el texto sobre la imagen' : 'Mostrar el texto sobre la imagen';
}

async function _alternarTextoImagenCard(card) {
    if (_alternandoTextoImagen) return;
    var user = (typeof auth !== 'undefined') ? auth.currentUser : null;
    if (!_esAdminUI(user)) return;
    var orig = (card && card._cardOriginal) ? card._cardOriginal() : card;
    if (!orig) return;
    var idx = orig.getAttribute('data-idx');
    var fila = orig.getAttribute('data-sheet-row');
    var nombre = orig.getAttribute('data-nombre') || '';
    var mostrarAhora = orig.getAttribute('data-mostrar-texto-imagen') !== '0';
    var nuevo = !mostrarAhora;

    _alternandoTextoImagen = true;
    var botones = document.querySelectorAll('.btn-texto-card');
    botones.forEach(function (b) { b.disabled = true; });
    try {
        var idToken = await user.getIdToken(true);
        var resp = await fetch(ADMIN_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
                accion: 'textoimagen', idToken: idToken,
                filaEditar: fila, nombreActual: nombre, mostrar: nuevo ? 'si' : 'no'
            })
        });
        var data = await resp.json();
        if (!data.ok) throw new Error(data.error || 'Error del servidor');
        _aplicarEstadoTextoImagen(idx, nuevo);
        _refrescarBtnTextoModal();
        mostrarToast(nuevo ? '👁️ Texto visible en el catálogo' : '🚫 Texto oculto en el catálogo');
    } catch (err) {
        console.error('Error alternando el texto sobre la imagen:', err);
        mostrarToast('❌ ' + (err.message || 'No se pudo guardar el cambio'));
    } finally {
        _alternandoTextoImagen = false;
        botones.forEach(function (b) { b.disabled = false; });
    }
}
