// PROYECTO: Velas Kukúmita · Ruta: modulos/curso.js
// Botón «Curso de velas»: pantalla completa con el Curso de Velas de Semilla (video, explicación e imágenes de materiales), solo para quien pagó.
// Los administradores (ADMIN_EMAILS) ven un botón «Editar» para cambiar la explicación y las imágenes.
//  1. La persona inicia sesión con Google (el mismo inicio de sesión de la página).
//  2. Se le pregunta al Apps Script (acción «cursoacceso») si su correo está en la lista de compradores.
//  3. Si está, el servidor le devuelve el video y aquí se muestra con una marca de agua con su correo.
//     Si no está, se le explica cómo pagar y se le deja un botón de WhatsApp con el mensaje ya escrito.
// El video NO está en este archivo ni en el código de la página: solo lo entrega el servidor a quien tiene acceso.
(function () {
  'use strict';

  var C = (typeof CONFIG !== 'undefined' && CONFIG.CURSO) || {};
  // Valores de respaldo (config.js). Cuando el servidor contesta, la hoja «Configuración» manda sobre estos.
  var NOMBRE = C.NOMBRE || 'Curso de Velas de Semilla';
  var PRECIO = C.PRECIO || '';
  var PAGO   = C.FORMAS_DE_PAGO || 'transferencia';
  var BIENVENIDA = 'Aprende paso a paso a hacer una hermosa vela de semillas.';
  var MSG_WA = 'Hola, quiero comprar el {curso}. Mi correo de Google es: {correo}';
  function aplicarConfig(c) {
    if (!c) return;
    if (c.nombre) NOMBRE = c.nombre;
    if (c.precio) PRECIO = c.precio;
    if (c.pago) PAGO = c.pago;
    if (c.bienvenida) BIENVENIDA = c.bienvenida;
    if (c.whatsapp) MSG_WA = c.whatsapp;
  }
  var abierto = false;
  var consultando = false;
  var VERSION = 'v12';          // versión de esta página (se muestra al pie, junto a la del servidor)
  var _modoAdmin = false;      // solo administradores: «entrar como administrador» (sin código). Por defecto SIEMPRE falso.
  var _adminReal = false;      // el servidor confirmó que esta cuenta es administradora
  var _verServidor = '';       // versión del Apps Script que contestó
  var _authListo = false, _esperando = [];   // Firebase tarda un instante en recordar la sesión al abrir la página

  // Espera (máx. 3.5 s) a que Firebase termine de revisar si ya hay una sesión iniciada en la página principal
  function esperarSesion() {
    return new Promise(function (res) {
      var a = getAuth();
      if (_authListo || !a) return res(a ? a.currentUser : null);
      var hecho = false;
      function fin() { if (hecho) return; hecho = true; res(a.currentUser); }
      _esperando.push(fin);
      setTimeout(fin, 3500);
    });
  }
  var enMenu = false;   // true mientras se ve el menú de dos botones (así un cambio de sesión no lo salta)
  var codigoURL = '';   // código que llegó en el link (?curso=CODIGO); se deja escrito en la casilla

  // La sesión de Firebase (const auth de app.js); si aún no existe, devuelve null en vez de fallar
  function getAuth() { try { return (typeof auth !== 'undefined') ? auth : null; } catch (e) { return null; } }

  // ── Estilos propios (no tocan style.css) ──
  var css = '' +
    '.curso-overlay{display:none;position:fixed;inset:0;z-index:99999;background:#fff;flex-direction:column;font-family:inherit;animation:cursoEntra .25s ease-out}' +
    '.curso-overlay.abierto{display:flex}' +
    '@keyframes cursoEntra{from{opacity:0}to{opacity:1}}' +
    '.curso-header{display:flex;align-items:center;width:100%;box-sizing:border-box;padding:max(10px,env(safe-area-inset-top)) 12px 10px;border-bottom:1px solid #e8ddd5;flex-shrink:0;background:#fff}' +
    '.curso-atras{background:none;border:none;font-size:26px;line-height:1;cursor:pointer;color:#5c4d43;padding:4px 0;border-radius:8px;width:42px}' +
    '.curso-atras:hover{background:#f0eae4}' +
    '.curso-header-titulo{flex:1;text-align:center;font-size:18px;font-weight:700;color:#362a22}' +
    '.curso-cuerpo{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:18px 16px calc(40px + env(safe-area-inset-bottom));box-sizing:border-box;text-align:center}' +
    '.curso-columna{margin:0 auto;max-width:420px;padding-top:4vh}' +
    '.curso-columna.ancha{max-width:900px;padding-top:0}' +
    '.curso-titulo{font-family:"Playfair Display",Georgia,serif;font-weight:900;font-size:1.45rem;color:#3F2C25;margin:0 0 6px;line-height:1.2}' +
    '.curso-sub{font-size:.92rem;color:#6b5b50;line-height:1.55;margin:0 0 16px}' +
    '.curso-precio{display:inline-block;background:linear-gradient(135deg,#fbe9a0,#f2cf5b 50%,#f7dc7a);color:#5a4300;font-weight:800;border-radius:999px;padding:6px 18px;margin:0 0 14px;box-shadow:0 2px 8px rgba(214,170,40,.45)}' +
    '.curso-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:none;border-radius:999px;padding:11px 24px;font-size:.95rem;font-weight:700;font-family:inherit;cursor:pointer;margin:4px;text-decoration:none;transition:transform .15s,box-shadow .2s}' +
    '.curso-btn:active{transform:scale(.97)}' +
    '.curso-btn-dorado{background:linear-gradient(135deg,#fbe9a0,#f2cf5b 50%,#f7dc7a);color:#5a4300;box-shadow:0 2px 8px rgba(214,170,40,.45)}' +
    '.curso-btn-wa{background:#25D366;color:#fff}' +
    '.curso-btn-claro{background:#f1ede4;color:#5c4d43}' +
    '.curso-nota{font-size:.78rem;color:#8c7565;margin:12px 0 0;line-height:1.5}' +
    '.curso-correo{font-weight:700;color:#3F2C25;word-break:break-all}' +
    '.curso-error{color:#a33;font-size:.88rem;margin:10px 0 0}' +
    '.curso-input{width:100%;max-width:280px;box-sizing:border-box;border:2px solid #e0d5cc;border-radius:12px;padding:10px 12px;font-size:1rem;font-family:inherit;text-align:center;letter-spacing:1px;text-transform:uppercase;color:#3F2C25;margin:0 0 6px;outline:none}' +
    '.curso-input:focus{border-color:#d6aa28}' +
    '.curso-codigo{margin-top:16px;padding-top:14px;border-top:1px solid #f1ede4}' +
    '.curso-spinner{width:34px;height:34px;border:4px solid #f1ede4;border-top-color:#d6aa28;border-radius:50%;margin:18px auto;animation:cursoGira .9s linear infinite}' +
    '@keyframes cursoGira{to{transform:rotate(360deg)}}' +
    '.curso-video{position:relative;width:100%;aspect-ratio:16/9;background:#000;border-radius:12px;overflow:hidden}' +
    '.curso-video iframe{position:absolute;inset:0;width:100%;height:100%;border:0}' +
    '.curso-video-marco{width:100%;max-width:900px;margin:0 auto}' +
    '@media (orientation:landscape) and (max-height:520px){.curso-video-marco{max-width:calc((100vh - 110px)*1.7778)}}' +
    '.curso-video.pc{position:fixed;inset:0;z-index:100000;width:100vw;height:100vh;height:100dvh;border-radius:0;aspect-ratio:auto}' +
    '.curso-salir{display:none;position:absolute;top:10px;left:10px;z-index:6;border:none;border-radius:999px;background:rgba(0,0,0,.55);color:#fff;font-size:.85rem;font-weight:700;padding:8px 14px;cursor:pointer;font-family:inherit}' +
    '.curso-video.pc .curso-salir{display:block}' +
    '.curso-vista{background:#fff6d6;border:1px solid #f2cf5b;border-radius:10px;padding:8px 12px;font-size:.82rem;color:#5a4300;margin:0 auto 12px;max-width:900px}' +
    '.curso-aviso{max-width:900px;margin:0 auto 12px;text-align:center;font-size:.95rem;font-weight:600;color:#8a6a1f;line-height:1.4}' +
    '.curso-vista a{color:#5a4300;font-weight:700}' +
    '.curso-texto{text-align:left;max-width:900px;margin:18px auto 0;color:#3F2C25;font-size:1rem;line-height:1.65;word-break:break-word}' +
    '.curso-texto p{margin:0 0 12px}.curso-texto ul{margin:0 0 12px;padding-left:22px}.curso-texto li{margin:0 0 4px}' +
    '.curso-texto .curso-grande{font-size:clamp(1.5rem,8vw,3rem);font-weight:700;text-align:center;line-height:1.15;margin:34px 0 18px;color:#3F2C25;word-break:normal;overflow-wrap:normal;hyphens:none;text-wrap:balance}' +
    '.curso-ed-prev{margin-top:10px;padding:10px 12px;border:1px dashed #c9b8a8;border-radius:10px;background:#fffdf8}.curso-ed-prev .curso-grande{font-size:clamp(1.5rem,8vw,3rem);font-weight:700;text-align:center;line-height:1.15;margin:10px 0;color:#3F2C25;word-break:normal;overflow-wrap:normal;hyphens:none;text-wrap:balance}' +
    '.curso-galeria{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;max-width:900px;margin:18px auto 0}' +
    '.curso-fig{margin:0;text-align:center}' +
    '.curso-fig img{width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:12px;background:#f1ede4;cursor:zoom-in;display:block}' +
    '.curso-fig figcaption{font-size:.82rem;color:#5c4d43;margin-top:6px;line-height:1.35}' +
    '.curso-visor{position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;padding:12px;cursor:zoom-out}' +
    '.curso-visor img{max-width:96vw;max-height:92vh;object-fit:contain;border-radius:8px}' +
    '.curso-editor{max-width:900px;margin:18px auto 0;text-align:left}' +
    '.curso-editor label{display:block;font-weight:700;color:#3F2C25;font-size:.92rem;margin:0 0 6px}' +
    '.curso-editor textarea{width:100%;box-sizing:border-box;border:2px solid #e0d5cc;border-radius:12px;padding:10px 12px;font-size:1rem;font-family:inherit;color:#3F2C25;resize:vertical;outline:none;line-height:1.5}' +
    '.curso-editor textarea:focus,.curso-ed-pie:focus{border-color:#d6aa28}' +
    '.curso-ed-img{display:flex;align-items:center;gap:8px;margin:8px 0;padding:8px;border:1px solid #f1ede4;border-radius:12px;background:#fdfbf7}' +
    '.curso-ed-img img{width:56px;height:56px;object-fit:cover;border-radius:8px;flex-shrink:0;background:#f1ede4}' +
    '.curso-ed-pie{flex:1;min-width:0;border:2px solid #e0d5cc;border-radius:10px;padding:8px 10px;font-size:.9rem;font-family:inherit;color:#3F2C25;outline:none}' +
    '.curso-ed-mini{border:none;background:#f1ede4;color:#5c4d43;border-radius:8px;width:32px;height:32px;cursor:pointer;font-size:14px;flex-shrink:0}' +
    '.curso-ed-mini:disabled{opacity:.35;cursor:default}' +
    '.curso-portada{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:linear-gradient(135deg,#3F2C25,#5c4d43);color:#fbe9a0;font-weight:700;font-size:.95rem}' +
    '.curso-play{width:76px;height:76px;border-radius:50%;border:none;background:linear-gradient(135deg,#fbe9a0,#f2cf5b 50%,#f7dc7a);color:#5a4300;font-size:30px;padding:0 0 0 5px;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.4);transition:opacity .3s,transform .15s}' +
    '.curso-play:active{transform:scale(.95)}' +
    '.curso-play:disabled{opacity:.45;cursor:default}' +
    // Marca de agua: el correo de quien está viendo, muy suave, recorriendo el video
    '.curso-marca{position:absolute;left:0;top:0;z-index:2147483000;pointer-events:none;user-select:none;color:rgba(255,255,255,.30);font-size:clamp(11px,1.7vw,16px);font-weight:700;text-shadow:0 0 3px rgba(0,0,0,.55),0 0 1px rgba(0,0,0,.8);white-space:nowrap;animation:cursoMarca 38s linear infinite}' +
    '.curso-marca.m2{animation-duration:47s;animation-delay:-19s}' +
    '.curso-marca.m3{animation-duration:29s;animation-delay:-8s}' +
    '@keyframes cursoMarca{0%{transform:translate(4%,12%)}25%{transform:translate(55%,72%)}50%{transform:translate(8%,45%)}75%{transform:translate(50%,10%)}100%{transform:translate(4%,12%)}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // ── Ventana ──
  var ov = document.createElement('div');
  ov.className = 'curso-overlay'; ov.id = 'modalCurso';
  ov.innerHTML = '<div class="curso-header"><button class="curso-atras" type="button" aria-label="Volver" id="cursoCerrar">‹</button>' +
    '<span class="curso-header-titulo">Curso de velas</span><div style="width:42px"></div></div>' +
    '<div class="curso-cuerpo" id="cursoCaja"><div class="curso-columna" id="cursoContenido"></div></div>';
  document.body.appendChild(ov);
  document.getElementById('cursoCerrar').addEventListener('click', cerrarCurso);
  // Escape: primero cierra lo que esté más arriba (imagen grande → pantalla completa del video → el curso)
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !abierto) return;
    if (ov.querySelector('.curso-visor')) { cerrarVisor(); return; }
    var caja = document.getElementById('cursoVideoCaja');
    if (caja && caja.classList.contains('pc')) { pcSalir(); return; }
    cerrarCurso();
  });

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pinta(html, ancha) {
    var col = document.getElementById('cursoContenido');
    col.classList.toggle('ancha', !!ancha);
    col.innerHTML = html;
    document.getElementById('cursoCaja').scrollTop = 0;
  }

  // ── Pantallas ──
  function pantallaMenu() {
    enMenu = true;
    pinta('<div class="curso-titulo">🕯️ ' + esc(NOMBRE) + '</div>' +
      '<p class="curso-sub">' + esc(BIENVENIDA) + '</p>' +
      '<button type="button" class="curso-btn curso-btn-dorado" id="cursoMenuCodigo" style="width:100%;max-width:300px;margin:6px 0">🔑 Tengo un código</button><br>' +
      '<button type="button" class="curso-btn curso-btn-wa" id="cursoMenuWa" style="width:100%;max-width:300px;margin:6px 0">💬 Comprar por WhatsApp</button>' +
      '<p class="curso-nota">¿Ya compraste? Canjea tu código o entra a tu curso con el primer botón.</p>');
    document.getElementById('cursoMenuCodigo').onclick = function () { enMenu = false; verificar(); };
    document.getElementById('cursoMenuWa').onclick = comprarCurso;
  }
  function pantallaCargando(msg) {
    pinta('<div class="curso-titulo">🕯️ ' + esc(NOMBRE) + '</div><div class="curso-spinner"></div><p class="curso-sub">' + esc(msg || 'Revisando tu acceso…') + '</p>');
  }
  function pantallaLogin() {
    pinta('<div class="curso-titulo">🕯️ ' + esc(NOMBRE) + '</div>' +
      '<p class="curso-sub">' + esc(BIENVENIDA) + ' Para entrar al curso, inicia sesión con tu cuenta de Google.</p>' +
      '<button type="button" class="curso-btn curso-btn-dorado" id="cursoBtnLogin">Iniciar sesión con Google</button>' +
      '<p class="curso-nota">Usaremos tu correo solo para verificar que ya compraste el curso.</p>');
    document.getElementById('cursoBtnLogin').onclick = function () {
      // Mismo inicio de sesión que usa el resto de la página (abre la ventana de Google)
      if (typeof iniciarSesionGoogle === 'function') iniciarSesionGoogle();
    };
  }
  function pantallaSinAcceso(email) {
    var msg = MSG_WA.replace(/\{curso\}/g, NOMBRE).replace(/\{correo\}/g, email);
    var num = C.WHATSAPP || (typeof CONFIG !== 'undefined' && CONFIG.WHATSAPP) || '';
    var wa = 'https://wa.me/' + num + '?text=' + encodeURIComponent(msg);
    pinta('<div class="curso-titulo">🕯️ ' + esc(NOMBRE) + '</div>' +
      '<p class="curso-sub">Iniciaste sesión con <span class="curso-correo">' + esc(email) + '</span>.<br>Para activar tu acceso al curso, escribe aquí el código que te enviamos:</p>' +
      '<input type="text" class="curso-input" id="cursoCodigo" placeholder="VELA-XXXX-XXXX" maxlength="30" autocomplete="off" autocapitalize="characters" spellcheck="false" value="' + esc(codigoURL) + '"><br>' +
      '<button type="button" class="curso-btn curso-btn-dorado" id="cursoBtnCanjear">Activar mi acceso</button>' +
      '<div class="curso-error" id="cursoMsgCodigo" style="min-height:1em"></div>' +
      '<p class="curso-nota" style="margin-top:6px">El código solo funciona <b>una vez</b> y el acceso queda ligado a este correo para siempre. Al activarlo aceptas las condiciones del curso (las encuentras en el Aviso de privacidad, dentro del menú ☰ del sitio).</p>' +
      '<div class="curso-codigo"><p class="curso-sub" style="margin-bottom:10px"><b>¿Todavía no tienes código?</b><br>' + (PRECIO ? 'Precio: ' + esc(PRECIO) + '. ' : '') +
      'Escríbenos por WhatsApp: te damos los datos de pago (' + esc(PAGO) + ') y, en cuanto lo recibamos, te enviamos tu código de un solo uso.</p>' +
      '<a class="curso-btn curso-btn-wa" href="' + esc(wa) + '" target="_blank" rel="noopener">💬 Comprar por WhatsApp</a></div>' +
      ((_adminReal && !_modoAdmin) ? '<div class="curso-codigo"><p class="curso-nota" style="margin:0 0 8px">Esta cuenta es de administrador.</p><button type="button" class="curso-btn curso-btn-claro" id="cursoModoAdmin">👑 Entrar como administrador (sin código)</button></div>' : '') +
      '<p class="curso-nota" style="margin-top:14px"><a href="#" id="cursoReintentar" style="color:#8c7565">Ya me activaron, volver a revisar</a> · <a href="#" id="cursoOtraCuenta" style="color:#8c7565">Usar otra cuenta de Google</a></p>' + pieVersion());
    document.getElementById('cursoBtnCanjear').onclick = canjear;
    document.getElementById('cursoCodigo').addEventListener('keydown', function (e) { if (e.key === 'Enter') canjear(); });
    document.getElementById('cursoReintentar').onclick = function (e) { e.preventDefault(); verificar(); };
    var bm = document.getElementById('cursoModoAdmin'); if (bm) bm.onclick = function () { _modoAdmin = true; verificar(); };
    document.getElementById('cursoOtraCuenta').onclick = function (e) {
      e.preventDefault();
      var a = getAuth(); if (a) a.signOut().then(function () { pantallaLogin(); });
    };
  }
  function pantallaError(txt) {
    pinta('<div class="curso-titulo">🕯️ ' + esc(NOMBRE) + '</div><p class="curso-error">' + esc(txt) + '</p>' +
      '<button type="button" class="curso-btn curso-btn-claro" id="cursoReintentar">Intentar de nuevo</button>');
    document.getElementById('cursoReintentar').onclick = verificar;
  }
  function urlVideo(v) {
    if (v.tipo === 'youtube') return 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.id) + '?rel=0&modestbranding=1&playsinline=1';
    if (v.tipo === 'vimeo')   return 'https://player.vimeo.com/video/' + encodeURIComponent(v.id) + '?dnt=1' + (v.hash ? '&h=' + encodeURIComponent(v.hash) : '');
    return '';
  }
  var _contenido = { texto: '', imagenes: [] }, _esAdmin = false, _ed = null;

  // Aviso para administradores que entraron en modo administrador (sin código)
  function bannerVista() {
    return (_adminReal && _modoAdmin) ? '<div class="curso-vista">👑 <b>Modo administrador</b>: entraste sin código. <a href="#" id="cursoSalirVista">Ver como cliente</a></div>' : '';
  }
  function enlazarBanner() {
    var a = document.getElementById('cursoSalirVista');
    if (a) a.onclick = function (e) { e.preventDefault(); _modoAdmin = false; verificar(); };
  }
  // Versión de la página y del servidor (para detectar si quedó publicada una versión vieja)
  function pieVersion() {
    return '<p class="curso-nota" style="opacity:.5;margin-top:18px;font-size:.7rem">página ' + VERSION + ' · servidor ' + (_verServidor || 'versión anterior ⚠️') + '</p>';
  }

  function pantallaVideo(d) {
    var src = urlVideo(d.video);
    if (!src) { pantallaError('El video del curso aún no está disponible. Escríbenos por WhatsApp.'); return; }
    _esAdmin = !!d.esAdmin;   // el botón Editar lo ve toda cuenta administradora (con o sin modo administrador); el servidor vuelve a verificar al guardar
    _contenido = d.contenido || { texto: '', imagenes: [] };
    _ed = null;
    var marca = esc(d.email);
    // El video va arriba, grande. NO se carga hasta que la persona toca ▶ (así un toque suelto no lo inicia solo).
    pinta(bannerVista() + '<p class="curso-aviso">Pronto esta zona será mejorada y podrás ver o comprar más cursos.</p>' + '<div class="curso-video-marco"><div class="curso-video" id="cursoVideoCaja">' +
      '<div class="curso-portada" id="cursoPortada"><button type="button" class="curso-play" id="cursoPlay" disabled aria-label="Ver el curso">▶</button><span>Toca para ver el curso</span></div>' +
      '<button type="button" class="curso-salir" id="cursoSalirPC">✕ Salir de pantalla completa</button></div>' +
      '<div style="text-align:right;margin-top:8px"><button type="button" class="curso-btn curso-btn-claro" id="cursoPC" style="padding:7px 16px;font-size:.82rem;margin:0">⛶ Pantalla completa (horizontal)</button></div></div>' +
      '<p class="curso-nota">Este curso es personal y está asociado a <span class="curso-correo">' + marca + '</span>. Por favor no lo compartas.</p>' +
      '<div id="cursoExtra"></div>' + pieVersion(), true);
    enlazarBanner();
    ponerMarcas(d.email);
    pintarExtra();
    var btnPlay = document.getElementById('cursoPlay');
    setTimeout(function () { if (btnPlay) btnPlay.disabled = false; }, 900);   // breve pausa: absorbe toques dobles al abrir
    btnPlay.onclick = function () {
      var caja = document.getElementById('cursoVideoCaja');
      if (!caja || btnPlay.disabled) return;
      var f = document.createElement('iframe');
      f.src = src + (src.indexOf('?') > -1 ? '&' : '?') + 'autoplay=1&fs=0';   // autoplay solo porque tocó ▶; fs=0: la pantalla completa es la nuestra (así la marca de agua nunca se pierde)
      f.title = NOMBRE;
      f.allow = 'autoplay; encrypted-media; picture-in-picture';
      f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      caja.insertBefore(f, caja.firstChild);
      var por = document.getElementById('cursoPortada'); if (por) por.remove();
    };
    document.getElementById('cursoPC').onclick = pcEntrar;
    document.getElementById('cursoSalirPC').onclick = pcSalir;
  }

  // ── Pantalla completa propia (el contenedor lleva la marca de agua; en horizontal cuando el aparato lo permite) ──
  function pcEntrar() {
    var caja = document.getElementById('cursoVideoCaja');
    if (!caja) return;
    caja.classList.add('pc');   // respaldo en CSS (iPhone no permite la API de pantalla completa en elementos)
    var rf = caja.requestFullscreen || caja.webkitRequestFullscreen;
    if (rf) {
      try {
        var pr = rf.call(caja);
        if (pr && pr.then) pr.then(function () {
          try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {}); } catch (e) {}
        }).catch(function () {});
      } catch (e) {}
    }
  }
  function pcSalir() {
    var caja = document.getElementById('cursoVideoCaja');
    if (caja) caja.classList.remove('pc');
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } catch (e) {}
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
  }
  function alCambiarPantallaCompleta() {
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    var caja = document.getElementById('cursoVideoCaja');
    if (caja) caja.classList.remove('pc');
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
  }
  document.addEventListener('fullscreenchange', alCambiarPantallaCompleta);
  document.addEventListener('webkitfullscreenchange', alCambiarPantallaCompleta);

  // ── Texto de explicación e imágenes de materiales (debajo del video) ──
  // Formato sencillo: línea en blanco = párrafo nuevo · «- » al inicio = viñeta · **texto** = negrita
  // Título grande: una línea escrita como  *textogrande: Zona de Materiales*  (el asterisco de cierre es opcional)
  var GRANDE_RE = /^\s*\*(?!\*)\s*textogrande\s*:\s*(.+?)\s*\*?\s*$/i;
  function fmt(t) {
    var lineas = String(t || '').replace(/\r/g, '').split('\n'), out = '', lista = false, parr = [];
    function inline(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }
    function cierraP() { if (parr.length) { out += '<p>' + parr.join('<br>') + '</p>'; parr = []; } }
    function cierraL() { if (lista) { out += '</ul>'; lista = false; } }
    lineas.forEach(function (l) {
      var g = l.match(GRANDE_RE);
      var m = g ? null : l.match(/^\s*[-•]\s+(.*)$/);
      if (g) { cierraP(); cierraL(); out += '<h2 class="curso-grande">' + inline(g[1]) + '</h2>'; }
      else if (m) { cierraP(); if (!lista) { out += '<ul>'; lista = true; } out += '<li>' + inline(m[1]) + '</li>'; }
      else if (!l.trim()) { cierraP(); cierraL(); }
      else { cierraL(); parr.push(inline(l)); }
    });
    cierraP(); cierraL();
    return out;
  }
  function pintarExtra() {
    var cx = document.getElementById('cursoExtra');
    if (!cx) return;
    var t = (_contenido && _contenido.texto) || '', im = (_contenido && _contenido.imagenes) || [];
    var h = '';
    if (t) h += '<div class="curso-texto">' + fmt(t) + '</div>';
    if (im.length) {
      h += '<div class="curso-galeria">' + im.map(function (x, i) {
        return '<figure class="curso-fig"><img loading="lazy" decoding="async" alt="' + esc(x.pie || ('Material ' + (i + 1))) + '" src="' + esc(x.url) + '">' +
          (x.pie ? '<figcaption>' + esc(x.pie) + '</figcaption>' : '') + '</figure>';
      }).join('') + '</div>';
    }
    if (_esAdmin) {
      if (!t && !im.length) h += '<p class="curso-nota">Todavía no hay explicación ni materiales. Toca «Editar» para agregarlos.</p>';
      h += '<button type="button" class="curso-btn curso-btn-claro" id="cursoEditar" style="margin-top:18px">✏️ Editar texto y materiales</button>';
    }
    cx.innerHTML = h;
    Array.prototype.forEach.call(cx.querySelectorAll('.curso-fig img'), function (img) { img.onclick = function () { abrirVisor(img.src); }; });
    var be = document.getElementById('cursoEditar'); if (be) be.onclick = pantallaEditor;
  }
  function abrirVisor(src) {
    cerrarVisor();
    var v = document.createElement('div'); v.className = 'curso-visor';
    var im = document.createElement('img'); im.src = src; v.appendChild(im);
    v.onclick = cerrarVisor;
    ov.appendChild(v);
  }
  function cerrarVisor() { var v = ov.querySelector('.curso-visor'); if (v) v.remove(); }

  // ── Editor (solo administradores; el servidor lo vuelve a verificar al guardar) ──
  function pantallaEditor() {
    var cx = document.getElementById('cursoExtra');
    if (!cx) return;
    _ed = { imagenes: (_contenido.imagenes || []).map(function (x) { return { url: x.url, pie: x.pie || '' }; }), subiendo: 0 };
    cx.innerHTML = '<div class="curso-editor">' +
      '<label for="cursoEdTexto">Explicación para quienes compran el curso</label>' +
      '<textarea id="cursoEdTexto" rows="10" maxlength="8000" placeholder="Escribe aquí las instrucciones, la lista de materiales, consejos…"></textarea>' +
      '<p class="curso-nota" style="text-align:left">Para hacer una lista, empieza cada línea con «- ». Para <b>negrita</b>, escribe **así**. Deja una línea en blanco para separar párrafos. Para un título grande y centrado, escribe una línea así: *textogrande: Zona de Materiales*</p>' +
      '<button type=\"button\" class=\"curso-btn curso-btn-claro\" id=\"cursoEdGrandes\" style=\"padding:7px 16px;font-size:.82rem;margin:6px 0 0\">🔎 Detectar textos con asterisco para agrandar</button>' +
      '<div id=\"cursoEdPrev\"></div>' +
      '<label style="margin-top:14px">Imágenes de los materiales</label><div id="cursoEdImgs"></div>' +
      '<input type="file" id="cursoEdArchivo" accept="image/*" multiple style="display:none">' +
      '<button type="button" class="curso-btn curso-btn-claro" id="cursoEdAgregar">➕ Agregar imágenes</button>' +
      '<div class="curso-error" id="cursoEdMsg" style="min-height:1em;text-align:left"></div>' +
      '<div style="text-align:center;margin-top:10px"><button type="button" class="curso-btn curso-btn-dorado" id="cursoEdGuardar">Guardar cambios</button>' +
      '<button type="button" class="curso-btn curso-btn-claro" id="cursoEdCancelar">Cancelar</button></div></div>';
    document.getElementById('cursoEdTexto').value = _contenido.texto || '';
    pintarEdImgs();
    var arch = document.getElementById('cursoEdArchivo');
    document.getElementById('cursoEdAgregar').onclick = function () { arch.click(); };
    arch.onchange = function () { var fs = Array.prototype.slice.call(arch.files || []); arch.value = ''; if (fs.length) subirImagenes(fs); };
    document.getElementById('cursoEdCancelar').onclick = function () { _ed = null; pintarExtra(); };
    document.getElementById('cursoEdGuardar').onclick = guardarEditor;
    document.getElementById('cursoEdGrandes').onclick = detectarGrandes;
  }
  // Busca las líneas *textogrande: ...*, las deja bien escritas y muestra cómo se verán (grandes y centradas)
  function detectarGrandes() {
    var ta = document.getElementById('cursoEdTexto'), pv = document.getElementById('cursoEdPrev');
    if (!ta || !pv) return;
    var n = 0, arregladas = 0, titulos = [];
    var nuevas = ta.value.replace(/\r/g, '').split('\n').map(function (l) {
      var g = l.match(GRANDE_RE);
      if (!g) return l;
      n++; titulos.push(g[1]);
      var ok = '*textogrande: ' + g[1] + '*';
      if (ok !== l.trim()) arregladas++;
      return ok;
    });
    if (!n) {
      pv.innerHTML = '<div class="curso-ed-prev"><p class="curso-nota" style="margin:0;text-align:left">No encontré ningún texto grande. Escríbelo en su propia línea, así: <b>*textogrande: Zona de Materiales*</b></p></div>';
      return;
    }
    ta.value = nuevas.join('\n');
    pv.innerHTML = '<div class="curso-ed-prev"><p class="curso-nota" style="margin:0 0 4px;text-align:left">Se detectaron <b>' + n + '</b> texto(s) grande(s)' +
      (arregladas ? ' (acomodé ' + arregladas + ' que tenían espacios o les faltaba el asterisco de cierre)' : '') +
      '. Así se verán al guardar:</p>' + titulos.map(function (t) { return '<h2 class="curso-grande">' + esc(t) + '</h2>'; }).join('') + '</div>';
  }
  function pintarEdImgs() {
    var c = document.getElementById('cursoEdImgs');
    if (!c || !_ed) return;
    var L = _ed.imagenes;
    c.innerHTML = L.map(function (x, i) {
      return '<div class="curso-ed-img"><img src="' + esc(x.url) + '" alt="">' +
        '<input type="text" class="curso-ed-pie" data-i="' + i + '" maxlength="150" placeholder="Nombre o nota (opcional)" value="' + esc(x.pie) + '">' +
        '<button type="button" class="curso-ed-mini" data-a="sube" data-i="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="Subir">↑</button>' +
        '<button type="button" class="curso-ed-mini" data-a="baja" data-i="' + i + '"' + (i === L.length - 1 ? ' disabled' : '') + ' aria-label="Bajar">↓</button>' +
        '<button type="button" class="curso-ed-mini" data-a="quita" data-i="' + i + '" aria-label="Quitar">✕</button></div>';
    }).join('') + (_ed.subiendo ? '<p class="curso-nota" style="text-align:left">Subiendo ' + _ed.subiendo + ' imagen(es)…</p>' : '');
    c.oninput = function (e) { var t = e.target; if (t.classList && t.classList.contains('curso-ed-pie')) L[+t.getAttribute('data-i')].pie = t.value; };
    c.onclick = function (e) {
      var b = e.target.closest ? e.target.closest('button[data-a]') : null;
      if (!b || b.disabled) return;
      var i = +b.getAttribute('data-i'), a = b.getAttribute('data-a'), x;
      if (a === 'quita') L.splice(i, 1);
      else if (a === 'sube' && i > 0) { x = L[i]; L[i] = L[i - 1]; L[i - 1] = x; }
      else if (a === 'baja' && i < L.length - 1) { x = L[i]; L[i] = L[i + 1]; L[i + 1] = x; }
      pintarEdImgs();
    };
  }
  // Reduce la foto (máx. 1400 px) y la pasa a JPEG: sube rápido y el servidor solo acepta JPEG/WebP
  function comprimirImagen(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, 1400 / Math.max(w, h));
        var cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
        var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(u);
        res(cv.toDataURL('image/jpeg', 0.85).split(',')[1]);
      };
      im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('no se pudo leer esa imagen')); };
      im.src = u;
    });
  }
  async function subirImagenes(files) {
    var msg = document.getElementById('cursoEdMsg');
    var a = getAuth(), user = a ? a.currentUser : null;
    if (!user) { if (msg) msg.textContent = 'Tu sesión se cerró. Vuelve a entrar al curso.'; return; }
    if (msg) msg.textContent = '';
    for (var n = 0; n < files.length; n++) {
      if (!_ed) return;
      if (_ed.imagenes.length + _ed.subiendo >= 30) { if (msg) msg.textContent = 'Máximo 30 imágenes.'; break; }
      _ed.subiendo++; pintarEdImgs();
      try {
        var b64 = await comprimirImagen(files[n]);
        var token = await user.getIdToken();
        var resp = await fetch(CONFIG.APPS_SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ accion: 'subirimagen', idToken: token, imagen: b64, nombre: 'curso-' + Date.now() }) });
        var d = await resp.json();
        if (!d.ok) throw new Error(d.error || 'error del servidor');
        if (_ed) _ed.imagenes.push({ url: d.url, pie: '' });
      } catch (e) {
        if (msg) msg.textContent = 'No se pudo subir «' + files[n].name + '»: ' + (e.message || e);
      } finally {
        if (_ed) { _ed.subiendo--; pintarEdImgs(); }
      }
    }
  }
  async function guardarEditor() {
    var msg = document.getElementById('cursoEdMsg'), btn = document.getElementById('cursoEdGuardar');
    if (!_ed) return;
    if (_ed.subiendo) { msg.textContent = 'Espera a que terminen de subirse las imágenes.'; return; }
    var a = getAuth(), user = a ? a.currentUser : null;
    if (!user) { msg.textContent = 'Tu sesión se cerró. Vuelve a entrar al curso.'; return; }
    btn.disabled = true; btn.textContent = 'Guardando…'; msg.textContent = '';
    try {
      var token = await user.getIdToken(true);
      var resp = await fetch(CONFIG.APPS_SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ accion: 'cursoguardarcontenido', idToken: token, texto: document.getElementById('cursoEdTexto').value, imagenes: _ed.imagenes }) });
      var d = await resp.json();
      if (!d.ok) throw new Error(d.error || 'error del servidor');
      _contenido = d.contenido; _ed = null;
      pintarExtra();
    } catch (e) {
      msg.textContent = 'No se pudo guardar: ' + (e.message || e);
      btn.disabled = false; btn.textContent = 'Guardar cambios';
    }
  }

  // Marca de agua con el correo de quien ve el video: 3 copias moviéndose a distinto ritmo.
  // Si alguien las quita o las oculta desde las herramientas del navegador, se vuelven a poner
  // y, si insiste, el video se cierra. (Es un freno, no un blindaje: nada en un navegador lo es del todo.)
  var _vigilante = null, _strikes = 0;
  function ponerMarcas(email) {
    var cont = document.querySelector('#cursoContenido .curso-video');
    if (!cont) return;
    function crear() {
      ['', 'm2', 'm3'].forEach(function (cl) {
        var d = document.createElement('div');
        d.className = 'curso-marca ' + cl; d.setAttribute('data-marca', '1'); d.textContent = email;
        cont.appendChild(d);
      });
    }
    function sanas() {
      var ms = cont.querySelectorAll('[data-marca]');
      if (ms.length !== 3) return false;
      for (var i = 0; i < ms.length; i++) {
        var cs = getComputedStyle(ms[i]);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.15 || ms[i].textContent !== email) return false;
      }
      return true;
    }
    crear(); _strikes = 0;
    if (_vigilante) _vigilante.disconnect();
    _vigilante = new MutationObserver(function () {
      if (sanas()) return;
      _strikes++;
      cont.querySelectorAll('[data-marca]').forEach(function (n) { n.remove(); });
      if (_strikes > 3) { cerrarCurso(); mostrarAvisoMarca(); return; }
      crear();
    });
    _vigilante.observe(cont, { childList: true, subtree: true, attributes: true, characterData: true });
  }
  function mostrarAvisoMarca() {
    abierto = true; ov.classList.add('abierto'); bloquear();
    pantallaError('La marca de agua del curso no se puede quitar. Vuelve a abrir el curso.');
  }

  // ── Consulta al servidor ──
  async function verificar() {
    if (consultando) return;
    var a = getAuth();
    var user = a ? a.currentUser : null;
    if (!user && !_authListo) {
      consultando = true; pantallaCargando('Revisando tu sesión…');
      user = await esperarSesion();
      consultando = false;
    }
    if (!user) { pantallaLogin(); return; }
    consultando = true;
    pantallaCargando();
    try {
      var token = await user.getIdToken(true);
      // text/plain evita el preflight CORS, que Apps Script no responde
      var resp = await fetch(CONFIG.APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ accion: 'cursoacceso', idToken: token, modoAdmin: _modoAdmin })
      });
      var d = await resp.json();
      if (!d.ok) { pantallaError(d.error || 'No se pudo revisar tu acceso.'); return; }
      aplicarConfig(d.config);
      _adminReal = !!d.esAdmin; _modoAdmin = !!d.modoAdmin; _verServidor = d.ver || '';
      if (d.acceso) pantallaVideo(d); else pantallaSinAcceso(d.email || user.email || '');
    } catch (e) {
      console.warn('[Curso]', e);
      pantallaError('No se pudo conectar. Revisa tu internet e intenta de nuevo.');
    } finally {
      consultando = false;
    }
  }

  // ── Canje del código de compra ──
  async function canjear() {
    if (consultando) return;
    var inp = document.getElementById('cursoCodigo');
    var msg = document.getElementById('cursoMsgCodigo');
    var btn = document.getElementById('cursoBtnCanjear');
    var codigo = inp ? inp.value.trim() : '';
    if (!codigo) { if (msg) msg.textContent = 'Escribe tu código de acceso.'; return; }
    var a = getAuth();
    var user = a ? a.currentUser : null;
    if (!user) { pantallaLogin(); return; }
    consultando = true;
    if (btn) { btn.disabled = true; btn.textContent = 'Activando…'; }
    if (msg) msg.textContent = '';
    try {
      var token = await user.getIdToken(true);
      var resp = await fetch(CONFIG.APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ accion: 'cursocanjear', idToken: token, codigo: codigo, modoAdmin: _modoAdmin })
      });
      var d = await resp.json();
      if (!d.ok) {
        if (msg) msg.textContent = d.error || 'No se pudo activar el código.';
        if (btn) { btn.disabled = false; btn.textContent = 'Activar mi acceso'; }
        return;
      }
      codigoURL = '';
      aplicarConfig(d.config);
      _adminReal = !!d.esAdmin; _modoAdmin = !!d.modoAdmin; _verServidor = d.ver || '';
      if (d.acceso) pantallaVideo(d); else pantallaSinAcceso(d.email || user.email || '');
    } catch (e) {
      console.warn('[Curso]', e);
      if (msg) msg.textContent = 'No se pudo conectar. Revisa tu internet e intenta de nuevo.';
      if (btn) { btn.disabled = false; btn.textContent = 'Activar mi acceso'; }
    } finally {
      consultando = false;
    }
  }

  // ── API pública (la usa el botón del index.html) ──
  var _bloqueado = false;
  function bloquear() { if (!_bloqueado) { _bloqueado = true; try { if (typeof _bloquearScrollBody === 'function') _bloquearScrollBody(); } catch (e) {} } }
  function desbloquear() { if (_bloqueado) { _bloqueado = false; try { if (typeof _desbloquearScrollBody === 'function') _desbloquearScrollBody(); } catch (e) {} } }
  function abrirMenuCurso() {
    abierto = true;
    ov.classList.add('abierto');
    bloquear();
    pantallaMenu();
  }
  function abrirCurso() {
    enMenu = false;
    abierto = true;
    ov.classList.add('abierto');
    bloquear();
    verificar();
  }
  // «Comprar por WhatsApp» (menú del botón «Curso de velas»): abre el WhatsApp de quien vende el curso con el mensaje escrito.
  // El otro botón del menú, «Tengo un código», abre el inicio de sesión y el canje del código.
  function comprarCurso() {
    var num = C.WHATSAPP || (typeof CONFIG !== 'undefined' && CONFIG.WHATSAPP) || '';
    var msg = (C.MENSAJE_WHATSAPP || 'Hola, me interesa comprar el {curso}. ¿Me puedes dar los datos de pago?').replace(/\{curso\}/g, NOMBRE);
    window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  }
  function cerrarCurso() {
    pcSalir();
    cerrarVisor();
    _ed = null;
    _modoAdmin = false;
    abierto = false;
    enMenu = false;
    ov.classList.remove('abierto');
    desbloquear();
    if (_vigilante) { _vigilante.disconnect(); _vigilante = null; }
    document.getElementById('cursoContenido').innerHTML = '';   // al cerrar se quita el video (se detiene la reproducción)
  }
  window.abrirCurso = abrirCurso;
  window.abrirMenuCurso = abrirMenuCurso;
  window.comprarCurso = comprarCurso;
  window.cerrarCurso = cerrarCurso;

  // Si la persona inicia sesión con la ventana abierta, se revisa solo
  function enlazarSesion() {
    var a = getAuth();
    if (!a || !a.onAuthStateChanged) { return setTimeout(enlazarSesion, 300); }
    var primera = true;
    a.onAuthStateChanged(function (user) {
      if (primera) { primera = false; _authListo = true; _esperando.splice(0).forEach(function (f) { f(); }); return; }   // la primera llamada es solo el estado inicial
      if (abierto && !enMenu) { if (user) verificar(); else pantallaLogin(); }
    });
  }
  enlazarSesion();

  // Link con código: velaskukumita.com/?curso=VELA-XXXX-XXXX abre el curso con el código ya escrito.
  // (Se quita de la barra de direcciones para que no se quede en el historial; el código sirve una sola vez.)
  try {
    var qs = new URLSearchParams(window.location.search);
    var cp = qs.get('curso');
    if (cp) {
      codigoURL = cp.slice(0, 30);
      qs.delete('curso');
      var resto = qs.toString();
      window.history.replaceState(null, '', window.location.pathname + (resto ? '?' + resto : '') + window.location.hash);
      setTimeout(abrirCurso, 900);
    }
  } catch (e) { /* si algo falla, el botón normal sigue funcionando */ }
})();
