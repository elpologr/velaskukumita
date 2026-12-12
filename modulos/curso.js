// PROYECTO: Velas Kukúmita · Ruta: modulos/curso.js
// Botón «Curso de velas»: ventana con el Curso de Velas de Semilla, solo para quien pagó.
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
  var codigoURL = '';   // código que llegó en el link (?curso=CODIGO); se deja escrito en la casilla

  // La sesión de Firebase (const auth de app.js); si aún no existe, devuelve null en vez de fallar
  function getAuth() { try { return (typeof auth !== 'undefined') ? auth : null; } catch (e) { return null; } }

  // ── Estilos propios (no tocan style.css) ──
  var css = '' +
    '.curso-overlay{display:none;position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);backdrop-filter:blur(4px);align-items:center;justify-content:center;padding:12px;box-sizing:border-box}' +
    '.curso-overlay.abierto{display:flex}' +
    '.curso-caja{background:#fff;border-radius:20px;padding:30px 24px 24px;text-align:center;box-shadow:0 8px 40px rgba(0,0,0,.3);width:100%;max-width:420px;max-height:94vh;overflow-y:auto;position:relative;box-sizing:border-box;font-family:inherit}' +
    '.curso-caja.ancha{max-width:900px;padding:22px 18px 18px}' +
    '.curso-cerrar{position:absolute;top:10px;right:14px;width:32px;height:32px;border:none;border-radius:50%;background:#f1ede4;color:#5c4d43;font-size:16px;cursor:pointer}' +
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
  ov.innerHTML = '<div class="curso-caja" id="cursoCaja">' +
    '<button class="curso-cerrar" type="button" aria-label="Cerrar" id="cursoCerrar">✕</button>' +
    '<div id="cursoContenido"></div></div>';
  document.body.appendChild(ov);
  ov.addEventListener('click', function (e) { if (e.target === ov) cerrarCurso(); });
  document.getElementById('cursoCerrar').addEventListener('click', cerrarCurso);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && abierto) cerrarCurso(); });

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pinta(html, ancha) {
    document.getElementById('cursoCaja').classList.toggle('ancha', !!ancha);
    document.getElementById('cursoContenido').innerHTML = html;
  }

  // ── Pantallas ──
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
    var wa = 'https://wa.me/' + ((typeof CONFIG !== 'undefined' && CONFIG.WHATSAPP) || '') + '?text=' + encodeURIComponent(msg);
    pinta('<div class="curso-titulo">🕯️ ' + esc(NOMBRE) + '</div>' +
      (PRECIO ? '<div class="curso-precio">' + esc(PRECIO) + '</div>' : '') +
      '<p class="curso-sub">Todavía no tienes acceso con <span class="curso-correo">' + esc(email) + '</span>.<br><br>' +
      'Para comprarlo, escríbenos por WhatsApp: te damos los datos de pago (' + esc(PAGO) + ') y, en cuanto lo recibamos, te enviamos un código de un solo uso para activar tu acceso al instante.</p>' +
      '<a class="curso-btn curso-btn-wa" href="' + esc(wa) + '" target="_blank" rel="noopener">💬 Comprar por WhatsApp</a>' +
      '<div class="curso-codigo"><p class="curso-sub" style="margin-bottom:8px"><b>¿Ya pagaste?</b> Escribe aquí tu código de acceso:</p>' +
      '<input type="text" class="curso-input" id="cursoCodigo" placeholder="VELA-XXXX-XXXX" maxlength="30" autocomplete="off" autocapitalize="characters" spellcheck="false" value="' + esc(codigoURL) + '"><br>' +
      '<button type="button" class="curso-btn curso-btn-dorado" id="cursoBtnCanjear">Activar mi acceso</button>' +
      '<div class="curso-error" id="cursoMsgCodigo" style="min-height:1em"></div>' +
      '<p class="curso-nota" style="margin-top:6px">El código solo funciona <b>una vez</b> y el acceso queda ligado a este correo para siempre. Al activarlo aceptas las condiciones del curso (las encuentras en el Aviso de privacidad, dentro del menú ☰ del sitio).</p></div>' +
      '<button type="button" class="curso-btn curso-btn-claro" id="cursoReintentar" style="margin-top:10px">Ya me activaron, volver a revisar</button>' +
      '<p class="curso-nota">¿Pagaste con otro correo? Escríbenos y lo cambiamos. · <a href="#" id="cursoOtraCuenta" style="color:#8c7565">Usar otra cuenta de Google</a></p>');
    document.getElementById('cursoReintentar').onclick = verificar;
    document.getElementById('cursoBtnCanjear').onclick = canjear;
    document.getElementById('cursoCodigo').addEventListener('keydown', function (e) { if (e.key === 'Enter') canjear(); });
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
  function pantallaVideo(d) {
    var src = urlVideo(d.video);
    if (!src) { pantallaError('El video del curso aún no está disponible. Escríbenos por WhatsApp.'); return; }
    var marca = esc(d.email);
    // El video NO se carga hasta que la persona toca ▶ (así un toque suelto mientras abre la ventana no lo inicia solo)
    pinta('<div class="curso-titulo" style="font-size:1.2rem;margin-bottom:12px">🕯️ ' + esc(NOMBRE) + '</div>' +
      '<div class="curso-video" id="cursoVideoCaja">' +
      '<div class="curso-portada" id="cursoPortada"><button type="button" class="curso-play" id="cursoPlay" disabled aria-label="Ver el curso">▶</button><span>Toca para ver el curso</span></div>' +
      '</div>' +
      '<p class="curso-nota">Este curso es personal y está asociado a <span class="curso-correo">' + marca + '</span>. Por favor no lo compartas.</p>', true);
    ponerMarcas(d.email);
    var btnPlay = document.getElementById('cursoPlay');
    setTimeout(function () { if (btnPlay) btnPlay.disabled = false; }, 900);   // breve pausa: absorbe toques dobles al abrir
    btnPlay.onclick = function () {
      var caja = document.getElementById('cursoVideoCaja');
      if (!caja || btnPlay.disabled) return;
      var f = document.createElement('iframe');
      f.src = src + (src.indexOf('?') > -1 ? '&' : '?') + 'autoplay=1';   // autoplay solo porque la persona tocó ▶
      f.title = NOMBRE;
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      caja.insertBefore(f, caja.firstChild);
      var por = document.getElementById('cursoPortada'); if (por) por.remove();
    };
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
    abierto = true; ov.classList.add('abierto');
    pantallaError('La marca de agua del curso no se puede quitar. Vuelve a abrir el curso.');
  }

  // ── Consulta al servidor ──
  async function verificar() {
    if (consultando) return;
    var a = getAuth();
    var user = a ? a.currentUser : null;
    if (!user) { pantallaLogin(); return; }
    consultando = true;
    pantallaCargando();
    try {
      var token = await user.getIdToken(true);
      // text/plain evita el preflight CORS, que Apps Script no responde
      var resp = await fetch(CONFIG.APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ accion: 'cursoacceso', idToken: token })
      });
      var d = await resp.json();
      if (!d.ok) { pantallaError(d.error || 'No se pudo revisar tu acceso.'); return; }
      aplicarConfig(d.config);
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
        body: JSON.stringify({ accion: 'cursocanjear', idToken: token, codigo: codigo })
      });
      var d = await resp.json();
      if (!d.ok) {
        if (msg) msg.textContent = d.error || 'No se pudo activar el código.';
        if (btn) { btn.disabled = false; btn.textContent = 'Activar mi acceso'; }
        return;
      }
      codigoURL = '';
      aplicarConfig(d.config);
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
  function abrirCurso() {
    abierto = true;
    ov.classList.add('abierto');
    verificar();
  }
  // Botón «Curso de velas» de la página: lleva directo al WhatsApp de quien vende el curso.
  // (La ventana de inicio de sesión y código solo se abre desde el link que se manda al comprador, o desde «¿Ya compraste?».)
  function comprarCurso() {
    var num = C.WHATSAPP || (typeof CONFIG !== 'undefined' && CONFIG.WHATSAPP) || '';
    var msg = (C.MENSAJE_WHATSAPP || 'Hola, me interesa comprar el {curso}. ¿Me puedes dar los datos de pago?').replace(/\{curso\}/g, NOMBRE);
    window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  }
  function cerrarCurso() {
    abierto = false;
    ov.classList.remove('abierto');
    if (_vigilante) { _vigilante.disconnect(); _vigilante = null; }
    document.getElementById('cursoContenido').innerHTML = '';   // al cerrar se quita el video (se detiene la reproducción)
  }
  window.abrirCurso = abrirCurso;
  window.comprarCurso = comprarCurso;
  window.cerrarCurso = cerrarCurso;

  // Si la persona inicia sesión con la ventana abierta, se revisa solo
  function enlazarSesion() {
    var a = getAuth();
    if (!a || !a.onAuthStateChanged) { return setTimeout(enlazarSesion, 300); }
    var primera = true;
    a.onAuthStateChanged(function (user) {
      if (primera) { primera = false; return; }       // la primera llamada es solo el estado inicial
      if (abierto) { if (user) verificar(); else pantallaLogin(); }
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
