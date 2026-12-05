/* Anuncios de Google AdSense: se colocan donde lo indica el panel (admin → Anuncios, guardado en config/anuncios.js).
   - Solo aparecen en la página de inicio. En cualquier otra página (creadores, perfiles, nosotros, contacto, /unete, 404) no se carga nada de publicidad.
   - En tu computadora (localhost) NO se carga AdSense: cada espacio sale como una caja de prueba con su nombre.
     Con ?anuncios=mapa se ven también los apagados. Así puedes ver dónde quedará cada uno sin riesgo de clics propios. */
(function () {
  'use strict';
  var D = window.Dreamers;
  if (!D) return;
  var PAGINAS = { inicio: 1 };
  var ALTO = { auto: 120, horizontal: 90, rectangulo: 250, articulo: 160 };
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.protocol === 'file:';
  var verTodo = local && /[?&]anuncios=mapa(&|$)/.test(location.search);
  var pag = document.querySelector('[data-pagina]'), pagina = pag && pag.getAttribute('data-pagina');
  if (!pagina || !PAGINAS[pagina]) return;

  function cargarConfig() {
    return new Promise(function (ok) {
      var s = document.createElement('script');
      s.src = D.raiz + 'config/anuncios.js?t=' + Math.floor(Date.now() / 30000);   // el cambio se nota a los pocos segundos
      s.onload = s.onerror = function () { ok(); };
      document.head.appendChild(s);
    });
  }
  function estilos() {
    if (document.getElementById('dmn-anuncios-css')) return;
    var st = document.createElement('style'); st.id = 'dmn-anuncios-css';
    st.textContent = '.dmn-anuncio.sec{padding-block:1.4rem;text-align:center;clear:both}' +          /* usa el fondo gris del sitio: sigue el modo oscuro y los temas */
      '.dmn-anuncio-et{display:block;color:var(--text);font:500 .68rem/1 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;opacity:.7;margin-bottom:.5rem}' +
      '.dmn-anuncio ins.adsbygoogle{display:block;min-width:0}' +
      '.dmn-anuncio:has(ins.adsbygoogle[data-ad-status="unfilled"]){display:none}' +
      '.dmn-anuncio-prueba{color:var(--head);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.25rem;border:2px dashed rgba(46,163,242,.7);border-radius:10px;background:rgba(46,163,242,.08);font:600 .85rem/1.3 system-ui,sans-serif;padding:.8rem}' +
      '.dmn-anuncio-prueba small{font-weight:400;opacity:.75}.dmn-anuncio-prueba.apagado{border-color:rgba(160,160,160,.7);background:rgba(160,160,160,.08)}';
    document.head.appendChild(st);
  }
  function cargarAdsense(cliente) {
    if (document.querySelector('script[data-dmn-adsense]')) return;
    var s = document.createElement('script');
    s.async = true; s.crossOrigin = 'anonymous'; s.setAttribute('data-dmn-adsense', '1');
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(cliente);
    document.head.appendChild(s);
  }
  function unidad(e, cliente) {
    var ins = document.createElement('ins');
    ins.className = 'adsbygoogle'; ins.style.display = 'block';
    ins.setAttribute('data-ad-client', cliente); ins.setAttribute('data-ad-slot', e.slot);
    if (e.formato === 'articulo') { ins.setAttribute('data-ad-layout', 'in-article'); ins.setAttribute('data-ad-format', 'fluid'); }
    else if (e.formato === 'horizontal') { ins.setAttribute('data-ad-format', 'horizontal'); ins.setAttribute('data-full-width-responsive', 'true'); }
    else if (e.formato === 'rectangulo') { ins.setAttribute('data-ad-format', 'rectangle'); ins.setAttribute('data-full-width-responsive', 'true'); }
    else { ins.setAttribute('data-ad-format', 'auto'); ins.setAttribute('data-full-width-responsive', 'true'); }
    return ins;
  }
  function iniciar() {
    var cfg = D.anuncios || {}, cliente = String(cfg.cliente || '');
    var valido = /^ca-pub-\d{8,20}$/.test(cliente);
    var lista = (Array.isArray(cfg.espacios) ? cfg.espacios : []).filter(function (e) { return e && e.pagina === pagina; });
    var general = cfg.activo === true;
    if (!local && (!general || !valido)) return;
    var ultimos = new Map(), puestos = 0;
    estilos();
    lista.forEach(function (e) {
      var enciende = general && e.activo !== false;
      if (local ? !(enciende || verTodo) : !enciende) return;
      if (!local && !/^\d{6,20}$/.test(String(e.slot || ''))) return;       // sin ID de bloque no hay nada que pedirle a Google
      var ancla = document.querySelector('[data-seccion="' + e.despuesDe + '"]');
      if (!ancla) return;
      var caja = document.createElement('aside');
      caja.className = 'dmn-anuncio sec grey'; caja.setAttribute('data-espacio', e.id || '');
      caja.innerHTML = '<div class="in"><small class="dmn-anuncio-et">' + D.esc(D.t('Publicidad')) + '</small></div>';
      var dentro = caja.firstChild;
      if (local) {
        var estado = !general ? 'anuncios apagados en general' : e.activo === false ? 'apagado' : !/^\d{6,20}$/.test(String(e.slot || '')) ? 'falta el ID del bloque' : 'activo';
        var p = document.createElement('div');
        p.className = 'dmn-anuncio-prueba' + (estado === 'activo' ? '' : ' apagado');
        p.style.minHeight = (ALTO[e.formato] || 120) + 'px';
        p.innerHTML = '<span>' + D.esc(e.nombre || 'Anuncio') + '</span><small>Prueba local · ' + D.esc(estado) + '</small>';
        dentro.appendChild(p);
      } else {
        dentro.appendChild(unidad(e, cliente));
      }
      var previo = ultimos.get(ancla) || ancla;
      previo.insertAdjacentElement('afterend', caja); ultimos.set(ancla, caja);
      puestos++;
      if (!local) { try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (err) {} }
    });
    if (!local && (puestos || cfg.automaticos === true)) cargarAdsense(cliente);
  }
  cargarConfig().then(iniciar);
})();
