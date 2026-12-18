/* Núcleo del sitio: no necesitas editar este archivo. */
(function () {
  var D = window.Dreamers = window.Dreamers || {};
  D.contenido = D.contenido || {};
  D.talentos = [];
  D.secciones = {};
  D.listaTalentos = D.listaTalentos || [];
  D.t = D.t || function (s) { return s; };   // traductor (lo reemplaza assets/js/idiomas.js); sin él, todo queda en español
  // Raíz del sitio (URL completa), calculada desde la ubicación de este archivo (assets/js/nucleo.js).
  // Así todos los enlaces funcionan igual en "/", "/creadores/kimera", o si el sitio está en una subcarpeta.
  var _s = document.currentScript;
  D.raiz = _s && _s.src ? new URL('../../', _s.src).href : location.origin + '/';
  D.base = D.raiz;

  D.registrar = function (id, fn) { D.secciones[id] = fn; };

  // Cada creadores/<carpeta>/datos.js llama a Dreamers.talento({...})
  D.talento = function (datos) { datos.carpeta = D._actual; D.talentos.push(datos); };

  // Categorías de un creador de contenido: una lista de textos independientes (t.categorias).
  // Si el archivo es antiguo y trae un solo texto "Gaming/Cosplay" en t.categoria, se separa aquí.
  D.categoriasDe = function (t) {
    var fuente = t && Array.isArray(t.categorias) ? t.categorias : String((t && t.categoria) || '').split(/[\/,]/);
    var vistos = {}, salida = [];
    fuente.forEach(function (x) {
      x = String(x == null ? '' : x).trim();
      var k = x.toLowerCase();
      if (x && !vistos[k]) { vistos[k] = 1; salida.push(x); }
    });
    return salida;
  };

  D.esc = function (t) {
    return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };

  var ABREV = { Twitch: 'TW', YouTube: 'YT', TikTok: 'TT', Instagram: 'IG', Facebook: 'FB', X: 'X', Twitter: 'X', Kick: 'KI', Discord: 'DC' };
  D.abrev = function (p) { return ABREV[p] || String(p || '?').slice(0, 2).toUpperCase(); };


  // ---- Redes: enlace, seguidores por red y total automático
  var BASES = { instagram: 'https://www.instagram.com/', tiktok: 'https://www.tiktok.com/@', twitch: 'https://www.twitch.tv/', youtube: 'https://www.youtube.com/@',
                facebook: 'https://www.facebook.com/', x: 'https://x.com/', twitter: 'https://x.com/', kick: 'https://kick.com/' };
  // Enlace de una red. Si el talento solo tiene "usuario" (formato anterior), se arma el enlace con la plataforma.
  D.enlaceRed = function (r) {
    var e = String((r && r.enlace) || '').trim();
    if (e) return /^https?:\/\//i.test(e) ? e : 'https://' + e;
    var u = String((r && r.usuario) || '').trim();
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    var base = BASES[String((r && r.plataforma) || '').trim().toLowerCase()];
    return base ? base + u.replace(/^@/, '') : '';
  };
  // "3.4K" -> 3400, "1.2M" -> 1200000, "12,500" -> 12500, "36 mil" -> 36000. Devuelve null si no es un número.
  D.numSeguidores = function (txt) {
    var s = String(txt == null ? '' : txt).trim().toLowerCase().replace(/\s+/g, '');
    var m = s.match(/^([\d.,]+)(k|m|mil|millon|millón|millones|million)?\+?$/);
    if (!m) return null;
    var num = m[1], suf = m[2], v;
    if (!suf && /^\d{1,3}([.,]\d{3})+$/.test(num)) v = parseFloat(num.replace(/[.,]/g, ''));
    else if (/^\d+([.,]\d+)?$/.test(num)) v = parseFloat(num.replace(',', '.'));
    else return null;   // «1.2.3» u otra mezcla rara: no se adivina
    if (isNaN(v)) return null;
    if (suf === 'k' || suf === 'mil') v *= 1e3;
    else if (suf) v *= 1e6;
    return Math.round(v);
  };
  D.formatoSeguidores = function (n) {
    function corto(x, s) { return String(Math.round(x * 10) / 10).replace(/\.0$/, '') + s; }
    if (n >= 1e6) return corto(n / 1e6, 'M');
    if (n >= 1e3) return corto(n / 1e3, 'K');
    return String(n);
  };
  // Total del talento: suma los seguidores de sus redes. Si ninguna red tiene número, usa el campo "seguidores" escrito a mano.
  D.totalSeguidores = function (t) {
    var suma = 0, hay = false;
    ((t && t.redes) || []).forEach(function (r) { var n = D.numSeguidores(r.seguidores); if (n !== null) { suma += n; hay = true; } });
    return hay ? D.formatoSeguidores(suma) : String((t && t.seguidores) || '');
  };

  D.iconoRed = function (plataforma) {
    var nombre = String(plataforma || '').trim().toLowerCase();
    var iconos = {
      facebook: '<path d="M13.5 22v-8h3l.5-3.5h-3.5V7.3c0-1 .4-1.7 1.9-1.7H17V2.6c-.3 0-1.4-.2-2.8-.2-2.8 0-4.7 1.7-4.7 4.8V10.5H7V14h2.5v8h4z"/>',
      instagram: '<path d="M7 2.5h10A4.5 4.5 0 0 1 21.5 7v10A4.5 4.5 0 0 1 17 21.5H7A4.5 4.5 0 0 1 2.5 17V7A4.5 4.5 0 0 1 7 2.5zm0 2A2.5 2.5 0 0 0 4.5 7v10A2.5 2.5 0 0 0 7 19.5h10A2.5 2.5 0 0 0 19.5 17V7A2.5 2.5 0 0 0 17 4.5H7zm5 2.2a5.3 5.3 0 1 1 0 10.6 5.3 5.3 0 0 1 0-10.6zm0 2a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6zm5.5-2.1a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z"/>',
      youtube: '<path d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.7 4.8 12 4.8 12 4.8s-5.7 0-7.6.4a2.8 2.8 0 0 0-2 2A29.4 29.4 0 0 0 2 12a29.4 29.4 0 0 0 .4 4.8 2.8 2.8 0 0 0 2 2c1.9.4 7.6.4 7.6.4s5.7 0 7.6-.4a2.8 2.8 0 0 0 2-2A29.4 29.4 0 0 0 22 12a29.4 29.4 0 0 0-.4-4.8zM10 15.5v-7l6 3.5-6 3.5z"/>',
      tiktok: '<path d="M14.7 2.5c.6 1.6 1.8 2.8 3.4 3.2v2.1c-1.5-.1-2.9-.7-4.1-1.8v8.1a4.9 4.9 0 1 1-4.9-4.9c.2 0 .4 0 .6.1v2.4a2.6 2.6 0 0 0-.7-.1 2.7 2.7 0 1 0 2.7 2.7V2.5h2.9z"/>',
      twitch: '<path d="M3 4.5h17.5v9.2L15.8 17l-2.8.8-2.6.7V17l-4.9-3.3V4.5zm3 2.3v6.3h2.3v1.6l1.7-1.6h4.2l2.2-2V6.8H6zm3.2 2.1h1.7v4.1H9.2v-4.1zm4.8 0h1.7v4.1h-1.7v-4.1z"/>',
      x: '<path d="M18.9 2h3.4l-7.4 8.5L22.9 22h-6.8l-5.3-7.4L4.9 22H1.4l7.9-9L1 2h6.9l4.8 6.8L18.9 2zm-1.2 18h1.9L7.2 3.9H5.2l12.5 16.1z"/>',
      twitter: '<path d="M18.9 2h3.4l-7.4 8.5L22.9 22h-6.8l-5.3-7.4L4.9 22H1.4l7.9-9L1 2h6.9l4.8 6.8L18.9 2zm-1.2 18h1.9L7.2 3.9H5.2l12.5 16.1z"/>',
      kick: '<path d="M4 5h6v2H4V5zm0 4h8v2H4v-2zm0 4h8v2H4v-2zm10 0h6v2h-6v-2zm-3 4h6v2H11v-2zm10-12h2v12h-2V5z"/>',
      discord: '<path d="M19.5 5.5A15.2 15.2 0 0 0 15.1 4l-.4.8c1.2.3 2.2.8 3.1 1.4-.9-.5-1.8-.9-2.8-1.2-.6-.2-1.3-.4-2-.5-.8-.1-1.6-.1-2.5 0-.7.1-1.4.3-2 .5-1 .3-1.9.7-2.8 1.2.9-.6 2-1.1 3.1-1.4L8.9 4a15.2 15.2 0 0 0-4.4 1.5C3.3 7.8 2.5 11 2.5 14.8c0 0 1.8 3.2 6.6 3.2.8 0 1.7-.3 2.6-.8l.5-.4c-.8-.5-1.5-1.1-2.1-1.8.4.2.9.4 1.4.6.5.2 1 .3 1.5.5.5-.2 1-.3 1.5-.5.5-.2.9-.4 1.4-.6-.6.7-1.3 1.3-2.1 1.8l.5.4c.9.5 1.8.8 2.6.8 4.8 0 6.6-3.2 6.6-3.2 0-3.8-.8-7-2.1-9.3zM9.9 14.3c-.8 0-1.5-.7-1.5-1.6s.7-1.6 1.5-1.6 1.5.7 1.5 1.6-.7 1.6-1.5 1.6zm4.2 0c-.8 0-1.5-.7-1.5-1.6s.7-1.6 1.5-1.6 1.5.7 1.5 1.6-.7 1.6-1.5 1.6z"/>',
      spotify: '<path d="M12 2.5A9.5 9.5 0 1 0 21.5 12 9.5 9.5 0 0 0 12 2.5zm4.9 13.7a.9.9 0 0 1-1.2.3c-3.3-2-7.4-2.4-12.2-1.3a.9.9 0 0 1-.4-1.7c5.3-1.1 10.1-.7 14.1 1.4a.9.9 0 0 1 .3 1.3zm1.6-3.2a1.1 1.1 0 0 1-1.5.4c-3.8-2.4-9.4-3.1-13.8-1.7a1.1 1.1 0 1 1-.5-2.1c5.1-1.7 11.5-1 15.7 1.6a1.1 1.1 0 0 1 .4 1.8zm.2-3.3c-4.3-2.5-11.4-2.8-15.6-1.5a1.2 1.2 0 1 1-.6-2.2c4.9-1.6 13.1-1.3 18.2 1.7a1.2 1.2 0 0 1-1.9 1.5z"/>'
    };
    return '<svg class="red-icon" viewBox="0 0 24 24" aria-label="' + D.esc(plataforma) + '" title="' + D.esc(plataforma) + '"><g fill="currentColor">' + (iconos[nombre] || '<text x="50%" y="58%" text-anchor="middle" dominant-baseline="middle" font-size="8" font-family="Arial, sans-serif">' + D.esc(D.abrev(plataforma)) + '</text>') + '</g></svg>';
  };

  // ---- Red clave: la red donde el creador predomina (se marca en el editor). En la página se ve con el color original de la red.
  D.claveRed = function (plataforma) { var n = String(plataforma || '').trim().toLowerCase().replace(/[^a-z0-9]/g, ''); return n === 'twitter' ? 'x' : n; };
  D.esRedClave = function (r) { return !!r && (r.clave === true || r.clave === 'true'); };
  D.redClave = function (t) { return ((t && t.redes) || []).filter(D.esRedClave)[0] || null; };
  // Íconos de redes de las tarjetas (enlace si lo tiene). La red clave lleva la clase «clave» y su color (ver base.css).
  D.insigniasRedes = function (t) {
    return ((t && t.redes) || []).map(function (r) {
      var href = D.enlaceRed(r), clave = D.esRedClave(r);
      var attrs = ' class="red-badge' + (clave ? ' clave' : '') + '"' + (clave ? ' data-redclave="' + D.esc(D.claveRed(r.plataforma)) + '"' : '') +
                  ' title="' + D.esc(r.plataforma) + (clave ? ' · ' + D.esc(D.t('Red clave')) : '') + '"';
      return href ? '<a' + attrs + ' href="' + D.esc(href) + '" target="_blank" rel="noopener noreferrer">' + D.iconoRed(r.plataforma) + '</a>'
                  : '<span' + attrs + '>' + D.iconoRed(r.plataforma) + '</span>';
    }).join('');
  };

  // ---- Visitas a la página de cada creador (para «Creador Más Visitado»). Contador gratuito en línea.
  // API y espacio deben ser IGUALES a API y ESPACIO en visitas.py. Una visita por visitante y por día; no cuenta localhost ni robots.
  D.visitas = { api: 'https://abacus.jasoncameron.dev', espacio: 'dreamersmedianicaragua' };
  D.contarVisita = function (carpeta) {
    try {
      if (!carpeta || location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[?::1\]?)$/.test(location.hostname) || navigator.webdriver) return;
      var k = 'dmn-visita-' + carpeta, hoy = new Date().toISOString().slice(0, 10);
      if (localStorage.getItem(k) === hoy) return;
      localStorage.setItem(k, hoy);
      fetch(D.visitas.api + '/hit/' + D.visitas.espacio + '/' + encodeURIComponent(carpeta), { keepalive: true }).catch(function () {});
    } catch (e) {}
  };

  // Cumpleaños: a mano desde el editor (campo "cumpleanos": true en datos.js del creador) o solo con su fecha de nacimiento.
  // También se activa solo: si el creador tiene «nacimiento» ("MM-DD", sin año; lo escribe el editor), el efecto se enciende el día de su
  // cumpleaños (hora de Nicaragua) y se apaga al día siguiente. Se revisa en cada visita; no hay que acordarse de quitarlo.
  D.hoyNicaragua = function () {
    if (D._hoyNic) return D._hoyNic;
    var m, d, a;
    try {
      var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Managua', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
      p.forEach(function (x) { if (x.type === 'month') m = +x.value; if (x.type === 'day') d = +x.value; if (x.type === 'year') a = +x.value; });
    } catch (e) { var n = new Date(); m = n.getMonth() + 1; d = n.getDate(); a = n.getFullYear(); }
    return (D._hoyNic = { m: m, d: d, a: a });
  };
  D.cumpleHoy = function (t) {
    var x = /^(\d{1,2})-(\d{1,2})$/.exec(String((t && t.nacimiento) || '').trim());
    if (!x) return false;
    var mes = +x[1], dia = +x[2], h = D.hoyNicaragua();
    var bisiesto = (h.a % 4 === 0 && h.a % 100 !== 0) || h.a % 400 === 0;
    if (mes === 2 && dia === 29 && !bisiesto) dia = 28;      // quien nació un 29 de febrero lo festeja el 28 en años normales
    return mes === h.m && dia === h.d;
  };
  D.esCumple = function (t) { return !!t && (t.cumpleanos === true || t.cumpleanos === 'true' || D.cumpleHoy(t)); };
  // Confeti decorativo que cae sobre la foto (el CSS lo apaga con «reducir movimiento»).
  D.confeti = function (t) {
    if (!D.esCumple(t)) return '';
    var h = '<span class="confeti" aria-hidden="true">';
    for (var i = 0; i < 14; i++) h += '<i></i>';
    return h + '<b class="confeti-emoji">&#127881;</b></span>';
  };
  // Etiqueta «¡Está de cumpleaños!» (la lee también el lector de pantalla).
  D.insigniaCumple = function (t) {
    if (!D.esCumple(t)) return '';
    return '<span class="cumple-badge"><span aria-hidden="true">&#127874;</span> ' + D.esc(D.t('¡Está de cumpleaños!')) + '</span>';
  };
  D.claseCumple = function (t) { return D.esCumple(t) ? ' cumple' : ''; };
  // Efecto ambiental (naturaleza): lo tiene quien lo tenga encendido en el editor ("ambiente": true en su datos.js). Apagado = no se carga nada.
  D.tieneAmbiente = function (t) { return !!t && (t.ambiente === true || t.ambiente === 'true'); };
  D.claseAmbiente = function (t) { return D.tieneAmbiente(t) ? ' ambiente' : ''; };
  // Brillo verde suave con unas pocas hojitas y luciérnagas dentro de la foto (tarjeta y perfil).
  D.ambienteCard = function (t) {
    if (!D.tieneAmbiente(t)) return '';
    var h = '<span class="amb-fx" aria-hidden="true">', i;
    for (i = 0; i < 4; i++) h += '<i class="hoja"></i>';
    for (i = 0; i < 6; i++) h += '<i class="luz"></i>';
    return h + '</span>';
  };
  // Quien está de cumpleaños va en primer lugar (lista de creadores, menú, inicio). El resto conserva su orden.
  D.cumpleanerosPrimero = function () {
    var a = [], b = [];
    // Creadores ocultos (campo "oculto": true en su datos.js, se activa con el botón 👁 del administrador):
    // salen de la lista, el menú, el inicio y «Únete». Su perfil sigue existiendo por si alguien tiene el enlace directo.
    D.todosTalentos = D.todosTalentos || D.talentos.slice();
    D.todosTalentos.forEach(function (t) { if (D.estaOculto(t)) return; (D.esCumple(t) ? a : b).push(t); });
    D.talentos = a.concat(b);
  };
  D.estaOculto = function (t) { return !!t && (t.oculto === true || t.oculto === 'true'); };

  D.sinFoto = D.raiz + 'assets/img/sin-foto.svg';
  D.rutaFoto = function (t) {
    var foto = t.foto || 'foto.svg';
    if (/^(data:|https?:)/.test(foto)) return foto;
    return D.raiz + 'creadores/' + t.carpeta + '/' + foto;
  };
  // Foto de la PÁGINA del creador. Si tiene una propia (fotoPerfil) se usa esa con su encuadre;
  // si no, se usa la misma de la tarjeta (con el encuadre de la tarjeta) hasta que se cambie.
  D.fotoPagina = function (t) {
    if (!t) return t;
    var propia = String(t.fotoPerfil || '').trim();
    if (!propia && !t.posicionFotoPerfil && !t.fotoPerfilZoom) return t;
    // Sin foto propia pero con encuadre propio: misma foto de la tarjeta, recortada distinto para la página.
    return { carpeta: t.carpeta, foto: propia || t.foto, posicionFoto: t.posicionFotoPerfil || t.posicionFoto, fotoZoom: t.fotoPerfilZoom || t.fotoZoom };
  };
  D.img = function (src, alt, talento, urgente) {
    if (src && !/^([a-z][a-z0-9+.-]*:|\/)/i.test(src)) src = D.raiz + src;
    var posicion = talento && talento.posicionFoto ? D.esc(talento.posicionFoto) : '50% 50%';
    var zoom = talento && talento.fotoZoom ? Number(talento.fotoZoom) : 1;
    var origen = posicion.replace(/%/g, '').trim().split(/\s+/);
    var x = origen[0] || 50, y = origen[1] || 50;
    var estilo = '--zoom:' + zoom + ';--pos-x:' + x + '%;--pos-y:' + y + '%;' +
                 'object-position:' + posicion + ';transform:scale(' + zoom + ');transform-origin:' + posicion;
    return '<img src="' + D.esc(src) + '" alt="' + D.esc(alt || '') + '" style="' + estilo + '" data-origin-x="' + x + '" data-origin-y="' + y + '"' + (urgente ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"') + '>';
  };
  // Si una foto no existe, se muestra la imagen "sin foto".
  document.addEventListener('error', function (e) {
    var im = e.target;
    if (im && im.tagName === 'IMG' && im.getAttribute('src') !== D.sinFoto) { im.src = D.sinFoto; }
  }, true);

  var PAGINAS = ['creadores', 'nosotros', 'contacto'];

  // Devuelve la URL limpia de una página: sin .html, sin index y sin #.
  //   ''  | '/' | '#inicio' | 'index.html'  ->  /
  //   'nosotros/' | 'nosotros.html'          ->  /nosotros
  //   '#creadores'                           ->  /creadores
  D.irA = function (destino) {
    var d = String(destino == null ? '' : destino).trim();
    if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(d)) return d;      // enlace externo
    if (d.charAt(0) === '#') {                                   // antiguos anclas: se convierten en páginas
      d = d.slice(1);
      d = PAGINAS.indexOf(d) >= 0 ? d : '';
    }
    d = d.split('#')[0].split('?')[0].replace(/^\/+/, '')
         .replace(/(^|\/)index\.html$/i, '').replace(/\.html$/i, '').replace(/\/+$/, '');
    return D.raiz + d;
  };
  D.rutaTalento = function (carpeta) {
    return D.raiz + 'creadores/' + encodeURIComponent(carpeta);
  };
  // Carpeta del talento según la URL actual (/creadores/kimera -> "kimera"), o '' si no es una página de talento.
  D.talentoActual = function () {
    var base = new URL(D.raiz).pathname;
    var rel = location.pathname.indexOf(base) === 0 ? location.pathname.slice(base.length) : location.pathname.replace(/^\//, '');
    var partes = rel.replace(/(^|\/)index\.html$/i, '').split('/').filter(Boolean);
    if (partes[0] !== 'creadores' || !partes[1]) return '';
    try { return decodeURIComponent(partes[1]); } catch (_) { return partes[1]; }
  };

  // Quita la "/" final de la barra de direcciones: /creadores/kimera/ -> /creadores/kimera
  // (se llama al terminar de cargar, cuando ya no quedan archivos con ruta relativa por pedir).
  D.limpiarBarra = function () {
    if (/^https?:$/.test(location.protocol) && location.pathname.length > 1 && /\/$/.test(location.pathname)) {
      try { history.replaceState(null, '', location.pathname.replace(/\/+$/, '') + location.search); } catch (_) {}
    }
  };

  // ---------------------------------------------------------------------------
  // MEDIOS: pega cualquier enlace (video, foto, audio, publicación, directo...) y el sitio
  // reconoce de dónde es, lo etiqueta y arma el iframe (o imagen / video / audio) que encaja.
  // También acepta el código <iframe ...> completo pegado tal cual.
  // ---------------------------------------------------------------------------
  D.detectarMedio = function (entrada) {
    var raw = String(entrada == null ? '' : entrada).trim();
    if (!raw) return null;
    var f = raw.match(/<iframe[^>]*?\ssrc\s*=\s*["']([^"']+)["']/i);
    var orientMarco = null; // si pegan el código <iframe>, su ancho/alto dicen si es vertical u horizontal
    if (f) {
      var iw = raw.match(/\swidth\s*=\s*["']?(\d+)(?![\d%])/i), ih = raw.match(/\sheight\s*=\s*["']?(\d+)(?![\d%])/i);
      if (iw && ih && +iw[1] > 0 && +ih[1] > 0 && +iw[1] !== +ih[1]) orientMarco = +ih[1] > +iw[1];
      raw = f[1].replace(/&amp;/g, '&');
    }
    if (/^\/\//.test(raw)) raw = 'https:' + raw;
    if (!/^https?:\/\//i.test(raw)) {
      if (/^[\w-]+(\.[\w-]+)+(\/|$|\?)/.test(raw)) raw = 'https://' + raw; else return null;
    }
    var u; try { u = new URL(raw); } catch (_) { return null; }
    var h = u.hostname.toLowerCase(), p = u.pathname, q = u.searchParams, m;
    var padre = encodeURIComponent(location.hostname || 'localhost');
    function es(re) { return re.test(h); }
    function iframe(plataforma, tipo, src, o) {
      o = o || {};
      // Solo se decide la orientación: vertical (9/16) u horizontal (16/9). El iframe pegado manda sobre el enlace.
      var vertical = orientMarco !== null ? orientMarco : !!o.vertical;
      return { plataforma: plataforma, tipo: tipo, src: src, aspect: vertical ? '9/16' : '16/9', alto: o.alto || 0, vertical: vertical, sinScroll: !o.scroll, url: raw };
    }
    function enlace(plataforma, tipo) { return { plataforma: plataforma, tipo: tipo || 'Enlace', enlace: raw, url: raw }; }

    // Archivos sueltos (foto, video, audio)
    if (/\.(jpe?g|png|gif|webp|avif|svg|bmp)$/i.test(p)) return { plataforma: 'Imagen', tipo: 'Foto', imagen: raw, url: raw };
    if (/\.(mp4|webm|ogv|mov|m4v)$/i.test(p)) return { plataforma: 'Video', tipo: 'Archivo', video: raw, url: raw };
    if (/\.(mp3|wav|ogg|m4a|aac)$/i.test(p)) return { plataforma: 'Audio', tipo: 'Archivo', audio: raw, url: raw };

    // YouTube
    if (es(/(^|\.)youtube(-nocookie)?\.com$/) || h === 'youtu.be') {
      var id = null, lista = q.get('list'), corto = /^\/shorts\//.test(p);
      if (h === 'youtu.be') id = p.split('/')[1];
      else if ((m = p.match(/^\/(?:shorts|embed|live|v)\/([\w-]{6,})/))) id = m[1];
      else id = q.get('v');
      if (id) return iframe('YouTube', corto ? 'Short' : (/^\/live\//.test(p) ? 'Directo' : 'Video'),
        'https://www.youtube.com/embed/' + encodeURIComponent(id) + (lista && !corto ? '?list=' + encodeURIComponent(lista) : ''),
        corto ? { vertical: true } : {});
      if (lista) return iframe('YouTube', 'Lista', 'https://www.youtube.com/embed/videoseries?list=' + encodeURIComponent(lista));
      return enlace('YouTube', 'Canal');
    }
    // Twitch
    if (es(/(^|\.)twitch\.tv$/)) {
      if (h === 'player.twitch.tv') return iframe('Twitch', 'Directo', raw + (/[?&]parent=/.test(raw) ? '' : (raw.indexOf('?') < 0 ? '?' : '&') + 'parent=' + padre));
      if (h === 'clips.twitch.tv' && (m = p.match(/^\/([\w-]+)/))) return iframe('Twitch', 'Clip', 'https://clips.twitch.tv/embed?clip=' + m[1] + '&parent=' + padre + '&autoplay=false');
      if ((m = p.match(/\/clip\/([\w-]+)/))) return iframe('Twitch', 'Clip', 'https://clips.twitch.tv/embed?clip=' + m[1] + '&parent=' + padre + '&autoplay=false');
      if ((m = p.match(/^\/videos\/(\d+)/))) return iframe('Twitch', 'Video', 'https://player.twitch.tv/?video=' + m[1] + '&parent=' + padre + '&autoplay=false');
      if ((m = p.match(/^\/([\w]+)\/?$/)) && !/^(directory|videos|downloads|settings)$/i.test(m[1])) return iframe('Twitch', 'Directo', 'https://player.twitch.tv/?channel=' + m[1] + '&parent=' + padre + '&autoplay=false');
      return enlace('Twitch');
    }
    // Kick
    if (es(/(^|\.)kick\.com$/)) {
      if ((m = p.match(/^\/video\/([\w-]+)/))) return iframe('Kick', 'Video', 'https://player.kick.com/video/' + m[1]);
      if (h === 'player.kick.com') return iframe('Kick', 'Directo', raw);
      if ((m = p.match(/^\/([\w-]+)\/?$/)) && !/^(categories|video|browse)$/i.test(m[1])) return iframe('Kick', 'Directo', 'https://player.kick.com/' + m[1]);
      return enlace('Kick');
    }
    // TikTok
    if (es(/(^|\.)tiktok\.com$/)) {
      if ((m = p.match(/\/(?:video|embed\/v2|player\/v1)\/(\d+)/))) return iframe('TikTok', 'Video', 'https://www.tiktok.com/player/v1/' + m[1] + '?music_info=1&description=1&controls=1&progress_bar=1&play_button=1&volume_control=1&fullscreen_button=1&timestamp=0&rel=0&autoplay=0&loop=0&native_context_menu=0', { vertical: true });
      return enlace('TikTok', /^\/@[\w.]+\/?$/.test(p) ? 'Perfil' : 'Enlace');
    }
    // Instagram
    if (es(/(^|\.)instagram\.com$/)) {
      if ((m = p.match(/^\/(?:[\w.]+\/)?(p|reels?|tv)\/([\w-]+)/))) {
        var reel = m[1] !== 'p';
        return iframe('Instagram', reel ? 'Reel' : 'Publicación', 'https://www.instagram.com/' + (m[1] === 'reels' ? 'reel' : m[1]) + '/' + m[2] + '/embed/',
          reel ? { vertical: true } : { vertical: true });
      }
      return enlace('Instagram', 'Perfil');
    }
    // Facebook
    if (es(/(^|\.)(facebook|fb)\.com$/) || h === 'fb.watch') {
      var enc = encodeURIComponent(raw);
      if (h === 'fb.watch' || /\/(videos?|watch)\b/.test(p) || /^\/reel\//.test(p)) {
        var rl = /^\/reel\//.test(p);
        return iframe('Facebook', rl ? 'Reel' : 'Video', 'https://www.facebook.com/plugins/video.php?href=' + enc + '&show_text=false&autoplay=false', rl ? { vertical: true } : {});
      }
      if (p.split('/').filter(Boolean).length >= 2) return iframe('Facebook', 'Publicación', 'https://www.facebook.com/plugins/post.php?href=' + enc + '&show_text=false&width=500', { vertical: true });
      return enlace('Facebook', 'Página');
    }
    // X / Twitter
    if (es(/(^|\.)(twitter|x)\.com$/)) {
      if ((m = p.match(/\/status(?:es)?\/(\d+)/))) return iframe('X', 'Publicación', 'https://platform.twitter.com/embed/Tweet.html?id=' + m[1] + '&dnt=true', { vertical: true });
      return enlace('X', 'Perfil');
    }
    // Spotify
    if (es(/(^|\.)spotify\.com$/)) {
      if ((m = p.match(/\/(track|album|playlist|episode|show|artist)\/([\w]+)/))) {
        var pequeno = m[1] === 'track' || m[1] === 'episode';
        return iframe('Spotify', { track: 'Canción', album: 'Álbum', playlist: 'Lista', episode: 'Episodio', show: 'Podcast', artist: 'Artista' }[m[1]],
          'https://open.spotify.com/embed/' + m[1] + '/' + m[2], { alto: pequeno ? 152 : 352, scroll: !pequeno });
      }
      return enlace('Spotify');
    }
    // SoundCloud
    if (es(/(^|\.)soundcloud\.com$/)) return iframe('SoundCloud', 'Audio', 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(raw) + '&visual=true', { alto: 300, scroll: true });
    // Vimeo
    if (es(/(^|\.)vimeo\.com$/) && (m = p.match(/\/(?:video\/)?(\d+)/))) return iframe('Vimeo', 'Video', 'https://player.vimeo.com/video/' + m[1]);
    // Dailymotion
    if (es(/(^|\.)dailymotion\.com$/) && (m = p.match(/\/video\/([\w]+)/))) return iframe('Dailymotion', 'Video', 'https://www.dailymotion.com/embed/video/' + m[1]);
    // Google Drive (videos, fotos, PDF)
    if (h === 'drive.google.com' && (m = p.match(/\/file\/d\/([\w-]+)/))) return iframe('Google Drive', 'Archivo', 'https://drive.google.com/file/d/' + m[1] + '/preview', { scroll: true });
    // Cualquier otro sitio: tarjeta con botón (muchos sitios no permiten mostrarse dentro de otra página)
    return enlace(h.replace(/^www\./, ''));
  };


  // Instagram y X avisan a la página cuánto mide su contenido: así el recuadro se ajusta solo y no aparecen barras de desplazamiento.
  if (!D._ajusteMedios) {
    D._ajusteMedios = true;
    window.addEventListener('message', function (e) {
      var alto = 0, d = e.data;
      try {
        if (e.origin === 'https://www.instagram.com') {
          var j = typeof d === 'string' ? JSON.parse(d) : d;
          if (j && j.type === 'MEASURE' && j.details) alto = +j.details.height;
        } else if (e.origin === 'https://platform.twitter.com') {
          var t = typeof d === 'string' ? JSON.parse(d) : d, r = t && t['twttr.embed'];
          if (r && /resize/.test(r.method) && r.params && r.params[0]) alto = +r.params[0].height;
        }
      } catch (_) { return; }
      if (!(alto > 40 && alto < 4000)) return;
      var marcos = document.querySelectorAll('.media-box[data-ajuste="1"] iframe');
      for (var i = 0; i < marcos.length; i++) {
        if (marcos[i].contentWindow === e.source) {
          var caja = marcos[i].parentNode, hueco = caja.parentNode.classList.contains('vc-media') ? caja.parentNode.clientHeight : 0;
          // En el carrusel todas las tarjetas miden lo mismo: si el contenido es más alto que el hueco, se queda del tamaño del hueco y se desplaza dentro.
          var h = hueco && alto > hueco ? hueco : Math.ceil(alto);
          caja.style.aspectRatio = 'auto'; caja.style.height = h + 'px';
          marcos[i].scrolling = hueco && alto > hueco ? 'yes' : 'no';
        }
      }
    });
  }

  // Un enlace de YouTube normal (watch?v=) puede ser un Short (vertical). Se le pregunta a YouTube (oEmbed) y, si es vertical,
  // el recuadro pasa a 9/16 para que el video llene la tarjeta en vez de verse pequeño en un marco horizontal.
  D.corregirYouTube = function (raiz) {
    var cajas = (raiz || document).querySelectorAll('.media-box[data-yt]');
    Array.prototype.forEach.call(cajas, function (caja) {
      var id = caja.getAttribute('data-yt'), clave = 'dmn-yt-' + id, previo = null;
      function aplicar(vertical) {
        caja.removeAttribute('data-yt');
        if (!vertical) return;
        caja.style.aspectRatio = '9/16';
        var tag = caja.closest('.vc, .media-item'), em = tag && tag.querySelector('.vc-red em, .media-tag span');
        if (em && /^video$/i.test(em.textContent.trim())) em.textContent = 'Short';
      }
      try { previo = sessionStorage.getItem(clave); } catch (_) {}
      if (previo) { aplicar(previo === 'v'); return; }
      if (!window.fetch) return;
      fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id))
        .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
        .then(function (j) {
          var v = +j.height > +j.width;
          try { sessionStorage.setItem(clave, v ? 'v' : 'h'); } catch (_) {}
          aplicar(v);
        }).catch(function () {});
    });
  };

  // Formato real de un video de YouTube: 'v' (vertical, Short) o 'h' (horizontal). Pregunta a YouTube (oEmbed) y lo recuerda en la sesión.
  // Si YouTube no responde a tiempo se toma como horizontal (lo normal en un enlace watch?v=). Lo usa el carrusel para no mezclar formatos.
  D.formatoYouTube = function (id) {
    var clave = 'dmn-yt-' + id, previo = null;
    try { previo = sessionStorage.getItem(clave); } catch (_) {}
    if (previo) return Promise.resolve(previo === 'v' ? 'v' : 'h');
    if (!window.fetch) return Promise.resolve('h');
    return new Promise(function (ok) {
      var listo = false, reloj = setTimeout(function () { if (!listo) { listo = true; ok('h'); } }, 3000);
      fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id))
        .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
        .then(function (j) {
          var v = +j.height > +j.width;
          try { sessionStorage.setItem(clave, v ? 'v' : 'h'); } catch (_) {}
          if (!listo) { listo = true; clearTimeout(reloj); ok(v ? 'v' : 'h'); }
        }).catch(function () { if (!listo) { listo = true; clearTimeout(reloj); ok('h'); } });
    });
  };

  // Solo el contenido encajado (iframe, imagen, video, audio o botón), sin etiqueta ni marco.
  D.cuerpoMedio = function (m) {
    var cuerpo;
    if (m.src) {
      var medida = m.alto ? 'height:' + m.alto + 'px' : 'aspect-ratio:' + m.aspect;
      var yt = /^https:\/\/www\.youtube\.com\/embed\/([\w-]+)/.exec(m.src);
      cuerpo = '<div class="media-box" data-ajuste="' + (/instagram|^x$/i.test(m.plataforma) ? '1' : '') + '"' + (yt && !m.vertical ? ' data-yt="' + yt[1] + '"' : '') + ' style="' + medida + '"><iframe src="' + D.esc(m.src) + '" title="' + D.esc(m.plataforma + ' ' + (m.tipo || '')) +
        '"' + (m.sinScroll ? ' scrolling="no"' : '') + ' loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write" allowfullscreen></iframe></div>';
    } else if (m.imagen) {
      cuerpo = '<a class="media-img" href="' + D.esc(m.imagen) + '" target="_blank" rel="noopener"><img src="' + D.esc(m.imagen) + '" alt="" loading="lazy"></a>';
    } else if (m.video) {
      cuerpo = '<div class="media-box" style="aspect-ratio:16/9"><video src="' + D.esc(m.video) + '" controls playsinline preload="metadata"></video></div>';
    } else if (m.audio) {
      cuerpo = '<div class="media-box media-audio"><audio src="' + D.esc(m.audio) + '" controls preload="none"></audio></div>';
    } else {
      cuerpo = '<div class="media-link"><a class="btn dark sm" href="' + D.esc(m.enlace) + '" target="_blank" rel="noopener">' + D.esc(D.t('Abrir en')) + ' ' + D.esc(m.plataforma) + '</a></div>';
    }
    return cuerpo;
  };

  // HTML del bloque (etiqueta con el origen + el contenido encajado).
  D.htmlMedio = function (entrada) {
    var m = D.detectarMedio(entrada);
    if (!m) return '';
    var etiqueta = '<div class="media-tag">' + D.iconoRed(m.plataforma) + '<span>' + D.esc(m.plataforma) + (m.tipo ? ' · ' + D.esc(m.tipo) : '') + '</span></div>';
    var cuerpo = D.cuerpoMedio(m);
    return '<article class="media-item' + (m.vertical ? ' v' : '') + '">' + etiqueta + cuerpo + '</article>';
  };

  // Los cambios locales del editor reemplazan los archivos originales de talentos.
  // Versión de caché: cambia cada 10 minutos (lo mismo que dura la caché de GitHub Pages), así las visitas repetidas no vuelven a descargar todo.
  D.version = function () { return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? Date.now() : Math.floor(Date.now() / 600000); };
  D.cargarTalentos = function () {
    D.talentos = [];
    D.todosTalentos = null;
    // Rápido: un solo archivo con todos los creadores (lo genera el editor al guardar). Si falta o está incompleto, se cargan uno por uno.
    return new Promise(function (listo) {
      var s = document.createElement('script');
      s.src = D.raiz + 'creadores/todos.js?v=' + D.version();
      s.onload = function () { if (D.talentos.length === D.listaTalentos.length) listo(); else { D.talentos = []; D.cargarTalentosUnoAUno().then(listo); } };
      s.onerror = function () { D.talentos = []; D.cargarTalentosUnoAUno().then(listo); };
      document.head.appendChild(s);
    });
  };
  D.cargarTalentosUnoAUno = function () {
    D.talentos = [];
    return D.listaTalentos.reduce(function (p, carpeta) {
      return p.then(function () {
        return new Promise(function (ok) {
          D._actual = carpeta;
          var s = document.createElement('script');
          s.src = D.raiz + 'creadores/' + encodeURIComponent(carpeta) + '/datos.js?v=' + D.version();
          s.onload = ok;
          s.onerror = function () { console.warn('No se encontró creadores/' + carpeta + '/datos.js'); ok(); };
          document.head.appendChild(s);
        });
      });
    }, Promise.resolve());
  };

  // Contenido elegido automáticamente para el carrusel de cada creador (lo genera "Actualizar contenido" en el editor).
  D.auto = {};
  D.autoContenido = function (carpeta, datos) { D.auto[carpeta] = datos; };
  D.cargarAuto = function (carpeta) {
    return new Promise(function (ok) {
      var s = document.createElement('script');
      s.src = D.raiz + 'creadores/' + encodeURIComponent(carpeta) + '/auto.js?v=' + D.version();
      s.onload = function () { ok(D.auto[carpeta] || null); };
      s.onerror = function () { ok(null); };
      document.head.appendChild(s);
    });
  };

  // ---------- Estilo individual de cada texto (color y tamaño) ----------
  // En el editor cada texto puede tener su propio color/tamaño (contenido.<sección>._estilos). Es independiente de «Apariencia».
  D.aplicarEstilos = function (id, raiz) {
    var c = D.contenido && D.contenido[id], st = c && c._estilos;
    if (!st || !raiz) return;
    var mapa = {};
    Object.keys(st).forEach(function (ruta) {
      var v = c; ruta.split('.').forEach(function (p) { v = v == null ? v : v[p]; });
      if (typeof v === 'string' && v.trim()) mapa[v.trim()] = st[ruta];
    });
    function pasada() {
      var w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, null), nodos = [], n;
      while ((n = w.nextNode())) {
        var p = n.parentNode;
        if (!p || /^(SCRIPT|STYLE|TEXTAREA|OPTION|NOSCRIPT)$/.test(p.nodeName)) continue;
        if (mapa[n.nodeValue.trim()]) nodos.push(n);
      }
      nodos.forEach(function (nodo) {
        var e = mapa[nodo.nodeValue.trim()], sp = nodo.parentNode;
        if (!(sp.nodeName === 'SPAN' && sp.classList.contains('dmn-t'))) {
          sp = document.createElement('span'); sp.className = 'dmn-t';
          nodo.parentNode.insertBefore(sp, nodo); sp.appendChild(nodo);
        }
        if (e.color) sp.style.setProperty('color', e.color, 'important');
        if (e.tam && +e.tam !== 1) sp.style.setProperty('font-size', (+e.tam) + 'em', 'important');
        if (e.negrita) sp.style.setProperty('font-weight', '700', 'important');
      });
    }
    pasada();
    var t; new MutationObserver(function () { clearTimeout(t); t = setTimeout(pasada, 60); }).observe(raiz, { childList: true, subtree: true, characterData: true });
  };

  // ---------- Bloques de texto extra (se crean en el editor: Páginas → Textos extra) ----------
  D.bloquesExtra = function () {
    var c = D.contenido && D.contenido.textos;
    if (!c || !Array.isArray(c.bloques) || !c.bloques.length) return;
    var pag = document.querySelector('[data-pagina]'), id = pag && pag.getAttribute('data-pagina');
    var clave = id === 'talentos' ? 'creadores' : id, ultimos = new Map();
    if (!document.getElementById('dmn-bloques-css')) {
      var st = document.createElement('style'); st.id = 'dmn-bloques-css';
      st.textContent = '.dmn-bloque .in{max-width:900px}.dmn-bloque.ancho .in{max-width:1180px}.dmn-bloque.angosto .in{max-width:680px}' +
        '.dmn-bloque h2{font-size:clamp(1.5rem,3.4vw,2.2rem);text-transform:uppercase;letter-spacing:.05em;margin-bottom:1rem}' +
        '.dmn-bloque.sec:not(.dark):not(.white):not(.grey){background:transparent;color:rgba(255,255,255,.82)}.dmn-bloque.sec:not(.dark):not(.white):not(.grey) h2{color:#fff}' +
        '.dmn-bloque.sec.white h2,.dmn-bloque.sec.grey h2{color:var(--head)}.dmn-bloque.sec.dark h2{color:#fff}' +
        '.dmn-bloque p{margin:0 0 1em}.dmn-bloque p:last-child{margin-bottom:0}.dmn-bloque.t-peq{font-size:.9rem}.dmn-bloque.t-gra{font-size:1.2rem}.dmn-bloque.t-eno{font-size:1.45rem;line-height:1.6}' +
        '.dmn-bloque.al-c{text-align:center}.dmn-bloque.al-d{text-align:right}.dmn-bloque.sec{padding-block:3.5rem}';
      document.head.appendChild(st);
    }
    c.bloques.forEach(function (b) {
      if (!b || b.visible === false || b.pagina !== clave) return;
      var titulo = String(b.titulo || '').trim(), texto = String(b.texto || '').trim();
      if (!titulo && !texto) return;
      var fondo = { blanco: ' white', gris: ' grey', oscuro: ' dark' }[b.fondo] || '';
      var sec = document.createElement('section');
      sec.className = 'dmn-bloque sec' + fondo + (b.ancho === 'ancho' ? ' ancho' : b.ancho === 'angosto' ? ' angosto' : '') +
        ' al-' + ({ centro: 'c', derecha: 'd' }[b.alineacion] || 'i') + ' t-' + ({ pequeno: 'peq', grande: 'gra', enorme: 'eno' }[b.tamano] || 'med');
      if (/^#[0-9a-f]{3,8}$/i.test(b.colorFondo || '')) sec.style.setProperty('background', b.colorFondo, 'important');
      var h = '<div class="in">';
      if (titulo) h += '<h2' + (/^#[0-9a-f]{3,8}$/i.test(b.colorTitulo || '') ? ' style="color:' + b.colorTitulo + ' !important"' : '') + '>' + D.esc(titulo) + '</h2>';
      if (texto) {
        var est = /^#[0-9a-f]{3,8}$/i.test(b.colorTexto || '') ? ' style="color:' + b.colorTexto + ' !important"' : '';
        h += texto.split(/\n{2,}/).map(function (p) { return '<p' + est + '>' + D.esc(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
      }
      sec.innerHTML = h + '</div>';
      var ancla = b.despuesDe && b.despuesDe !== 'final' ? document.querySelector('[data-seccion="' + b.despuesDe + '"]') : null;
      if (ancla) {
        var previo = ultimos.get(ancla) || ancla;
        previo.insertAdjacentElement('afterend', sec); ultimos.set(ancla, sec);
      } else {
        var pie = document.querySelector('[data-seccion="pie"]');
        if (pie) pie.parentNode.insertBefore(sec, pie); else document.body.appendChild(sec);
      }
    });
  };
  D.cargarScript = function (ruta) {
    return new Promise(function (ok) {
      var s = document.createElement('script'); s.src = D.raiz + ruta + '?v=' + D.version();
      s.onload = s.onerror = function () { ok(); };
      document.head.appendChild(s);
    });
  };
  // Formulario de creadores (página /unete): se activa o desactiva desde el panel (config/formulario.js).
  // Opción de patrocinadores (formulario /unete, «Trabaja con» de cada perfil): se activa o desactiva en el panel → Resumen.
  D.patrociniosActivos = function () { return !(D.formulario && (D.formulario.patrocinadores === false || D.formulario.patrocinadores === 'false')); };
  D.formularioActivo = function () { return !(D.formulario && (D.formulario.activo === false || D.formulario.activo === 'false')); };
  // ---- Envío de formularios al correo de DMN (sin abrir el programa de correo del visitante).
  // Antes todos los formularios usaban «mailto:», que depende del correo del visitante: si no tiene programa de correo,
  // si el cuerpo era muy largo o si olvidaba adjuntar el archivo, llegaban correos vacíos. Ahora el sitio manda el mensaje
  // directo mediante FormSubmit (gratis, sin registro) y SOLO envía si el contenido está completo.
  // La primera vez, FormSubmit manda un correo de activación a esa dirección: hay que abrirlo y confirmar.
  D.envio = D.envio || { correo: 'contacto@dreamersmedianicaragua.com', servicio: 'https://formsubmit.co/ajax/' };
  var _enviando = false, _ultimo = { clave: '', t: 0 };
  try { var _g = JSON.parse(sessionStorage.getItem('dmn-ultimo-envio') || 'null'); if (_g && _g.clave) _ultimo = _g; } catch (_e) {}   // el anti-reenvío sobrevive a recargar la página
  // opciones: { para, asunto, texto, nombre, responderA, cc, archivos: [{blob, nombre}], minimo }
  // Devuelve una promesa: { ok: true, conArchivos: bool } o { ok: false, motivo: 'vacio' | 'repetido' | 'enviando' | 'red' | 'servicio' }.
  // Envía cada archivo como formulario multipart nativo dentro de un iframe invisible (sin salir de la página).
  // Devuelve una promesa con true si TODOS los archivos se enviaron; false si alguno no pudo (archivo grande, navegador viejo, sin red).
  D.enviarArchivos = function (o) {
    var LIMITE = 9 * 1024 * 1024;       // FormSubmit acepta hasta 10 MB por envío
    function uno(a, i, n) {
      return new Promise(function (listo) {
        var fin = false, fr, f, tm;
        function cerrar(ok) { if (fin) return; fin = true; clearTimeout(tm); setTimeout(function () { try { fr.remove(); f.remove(); } catch (e) {} }, 1500); listo(ok); }
        try {
          if (!a.blob || a.blob.size > LIMITE || typeof DataTransfer === 'undefined' || typeof File === 'undefined') return listo(false);
          var nom = 'dmn-archivo-' + Date.now() + '-' + i;
          fr = document.createElement('iframe'); fr.name = nom; fr.title = ''; fr.setAttribute('aria-hidden', 'true'); fr.tabIndex = -1; fr.style.cssText = 'display:none;width:0;height:0;border:0';
          f = document.createElement('form'); f.method = 'POST'; f.enctype = 'multipart/form-data'; f.target = nom; f.style.display = 'none';
          f.action = 'https://formsubmit.co/' + encodeURIComponent(o.para);
          function h(k, v) { var x = document.createElement('input'); x.type = 'hidden'; x.name = k; x.value = v; f.appendChild(x); }
          h('name', o.nombre || ''); if (o.responderA) h('email', o.responderA);
          h('_subject', 'FOTO/LOGO ' + (i + 1) + ' de ' + n + ' — ' + (o.asunto || 'Solicitud')); h('_captcha', 'false'); h('_template', 'box'); h('_honey', '');
          h('mensaje', 'Archivo adjunto (' + (i + 1) + ' de ' + n + '): ' + a.nombre + '\nPertenece a la solicitud «' + (o.asunto || '') + '» (los datos llegaron en otro correo).');
          var inp = document.createElement('input'); inp.type = 'file'; inp.name = 'attachment';
          var dt = new DataTransfer(); dt.items.add(new File([a.blob], a.nombre, { type: a.blob.type || 'application/octet-stream' })); inp.files = dt.files;
          f.appendChild(inp);
          fr.addEventListener('load', function () {      // el iframe vacío también dispara «load» al crearse: solo cuenta la respuesta real (otra página, de otro origen)
            try { if (fr.contentWindow.location.href === 'about:blank') return; } catch (e) { /* otro origen = ya respondió FormSubmit */ }
            cerrar(true);
          });
          document.body.appendChild(fr); document.body.appendChild(f);
          tm = setTimeout(function () { cerrar(false); }, 45000);
          f.submit();
        } catch (e) { cerrar(false); }
      });
    }
    var lista = o.archivos || [], todos = true;
    return lista.reduce(function (cadena, a, i) { return cadena.then(function () { return uno(a, i, lista.length).then(function (ok) { if (!ok) todos = false; }); }); }, Promise.resolve()).then(function () { return todos; });
  };
  D.enviarCorreo = function (o) {
    var texto = String(o.texto || '').replace(/\r/g, '').trim();
    // Muro contra correos vacíos: sin texto real (o sin correo de destino) no sale ninguna petición.
    if (!o.para || texto.replace(/[\s—\-=:]/g, '').length < (o.minimo || 30)) return Promise.resolve({ ok: false, motivo: 'vacio' });
    if (_enviando) return Promise.resolve({ ok: false, motivo: 'enviando' });
    var clave = (o.asunto || '') + '|' + texto;
    if (clave === _ultimo.clave && Date.now() - _ultimo.t < 120000) return Promise.resolve({ ok: false, motivo: 'repetido' });   // doble clic / reenvío
    _enviando = true;
    var url = D.envio.servicio + encodeURIComponent(o.para);
    function pedir(conArchivos) {
      var ctl = window.AbortController ? new AbortController() : null, tm = setTimeout(function () { if (ctl) ctl.abort(); }, 30000), init;
      if (conArchivos) {
        var fd = new FormData();
        fd.append('name', o.nombre || ''); if (o.responderA) fd.append('email', o.responderA);
        fd.append('_subject', o.asunto || 'Mensaje desde la web'); fd.append('_captcha', 'false'); fd.append('_template', 'box'); fd.append('_honey', '');
        if (o.cc) fd.append('_cc', o.cc);
        fd.append('mensaje', texto);
        o.archivos.forEach(function (a) { fd.append('attachment', a.blob, a.nombre); });
        init = { method: 'POST', headers: { Accept: 'application/json' }, body: fd };
      } else {
        var j = { name: o.nombre || '', _subject: o.asunto || 'Mensaje desde la web', _captcha: 'false', _template: 'box', _honey: '', mensaje: texto };
        if (o.responderA) j.email = o.responderA;
        if (o.cc) j._cc = o.cc;
        init = { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(j) };
      }
      if (ctl) init.signal = ctl.signal;
      return fetch(url, init).then(function (r) { clearTimeout(tm); return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && (j.success === true || j.success === 'true'); }); },
        function () { clearTimeout(tm); throw new Error('red'); });
    }
    var archivos = (o.archivos || []).filter(function (a) { return a && a.blob; });
    // El texto SIEMPRE sale primero por AJAX (así se sabe si llegó). Las fotos/logos van aparte, en un formulario multipart normal
    // (es el único método que FormSubmit documenta para adjuntos; por AJAX no los entrega): un correo «FOTO/LOGO» por archivo.
    var p = pedir(false).then(function (ok) {
      if (!ok) return { ok: false, motivo: 'servicio' };
      if (!archivos.length) return { ok: true, conArchivos: false };
      return D.enviarArchivos({ para: o.para, asunto: o.asunto, nombre: o.nombre, responderA: o.responderA, archivos: archivos }).then(function (todos) { return { ok: true, conArchivos: todos }; });
    });
    return p.catch(function () { return { ok: false, motivo: 'red' }; }).then(function (r) {
      _enviando = false; if (r.ok) { _ultimo = { clave: clave, t: Date.now() }; try { sessionStorage.setItem('dmn-ultimo-envio', JSON.stringify(_ultimo)); } catch (_e) {} } return r;
    });
  };
  D.cargarFormulario = function () {   // sin caché larga: el cambio se nota a los pocos segundos
    return new Promise(function (ok) {
      var s = document.createElement('script'); s.src = D.raiz + 'config/formulario.js?t=' + Math.floor(Date.now() / 30000);
      s.onload = s.onerror = function () { ok(); };
      document.head.appendChild(s);
    });
  };
  // Muestra la misma página que 404.html sin cambiar la dirección (se usa cuando el formulario está desactivado).
  D.mostrar404 = function () {
    document.title = 'Página no encontrada | Dreamers Media Nicaragua';
    var st = document.createElement('style');
    st.textContent = 'body{box-sizing:content-box;margin:0;min-height:100vh;display:grid;place-items:center;text-align:center;background:#070a12;color:#fff;font:16px/1.7 "Noto Sans",system-ui,sans-serif;padding:1rem}' +
      'h1{font:400 clamp(2rem,8vw,4rem)/1.2 "Audiowide","Arial Black",sans-serif;margin:0 0 .5rem;color:#2ea3f2;text-transform:none;letter-spacing:normal}' +
      'p{margin:1em 0;color:#fff;font-size:16px;line-height:1.7}a{display:inline-block;margin-top:1rem;font-family:"Audiowide","Arial Black",sans-serif;color:#fff;text-decoration:none;border:2px solid #fff;border-radius:3px;padding:.4em 1.1em;text-transform:uppercase;font-size:16px}a:hover{background:rgba(255,255,255,.18)}';
    document.head.appendChild(st);
    document.body.className = '';
    document.body.innerHTML = '<main><h1>404</h1><p>No encontramos esta página.</p><a href="' + (D.raiz || './') + '">Ir al inicio</a></main>';
  };
  // Modo oscuro: sigue la preferencia del dispositivo y el visitante puede cambiarlo con el botón del encabezado (se recuerda).
  D.modo = {
    actual: function () { return document.documentElement.getAttribute('data-modo') === 'oscuro' ? 'oscuro' : 'claro'; },
    aplicar: function (m) {
      document.documentElement.setAttribute('data-modo', m);
      document.querySelectorAll('.modo-btn').forEach(function (b) {
        b.setAttribute('aria-pressed', m === 'oscuro' ? 'true' : 'false');
        b.setAttribute('aria-label', D.t(m === 'oscuro' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'));
        b.title = b.getAttribute('aria-label');
      });
    },
    alternar: function () {
      var m = D.modo.actual() === 'oscuro' ? 'claro' : 'oscuro';
      D.modo.aplicar(m);
      try { localStorage.setItem('dmn-modo', m); } catch (e) {}
    }
  };
  (function () {
    var g = null;
    try { g = localStorage.getItem('dmn-modo'); } catch (e) {}
    if (g !== 'oscuro' && g !== 'claro') g = (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? 'oscuro' : 'claro';
    document.documentElement.setAttribute('data-modo', g);
  })();
})();
