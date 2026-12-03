/* EN VIVO: cuando un creador está transmitiendo, su tarjeta lleva marco rojo y abajo un botón «EN VIVO»
   que abre su directo. Lee la lista de quién está en vivo desde el verificador (config/envivo.json → "url")
   cada minuto, sin recargar la página. Ver LEEME-envivo.md. */
(function () {
  'use strict';
  var D = window.Dreamers; if (!D) return;
  if (!document.querySelector('article.card[data-carpeta]')) return;      // páginas sin tarjetas: no hace nada

  var PERMITIDOS = /(^|\.)(twitch\.tv|youtube\.com|youtu\.be|kick\.com|tiktok\.com|facebook\.com|fb\.watch|instagram\.com)$/;
  var cfg = { url: '', intervalo: 60, manual: {} }, vivos = {}, marcado = null;

  function t(s) { return D.t ? D.t(s) : s; }
  function urlSegura(u) {                                                  // solo https y solo las redes de siempre
    try { var x = new URL(u); return x.protocol === 'https:' && PERMITIDOS.test(x.hostname) ? x.href : ''; } catch (e) { return ''; }
  }
  function nombreDe(carpeta) {
    var ts = D.talentos || [], i;
    for (i = 0; i < ts.length; i++) if (ts[i].carpeta === carpeta) return ts[i].nombre || carpeta;
    return carpeta;
  }

  function aplicar() {
    document.querySelectorAll('article.card[data-carpeta]').forEach(function (card) {
      var c = card.getAttribute('data-carpeta'), v = vivos[c], a = card.querySelector(':scope > .vivo-btn');
      if (!v) { if (a) a.remove(); card.classList.remove('en-vivo'); return; }
      if (!a) { a = document.createElement('a'); a.className = 'vivo-btn'; a.innerHTML = '<i aria-hidden="true"></i><span></span>'; card.appendChild(a); }
      if (a.getAttribute('href') !== v.url) {
        a.setAttribute('href', v.url); a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener noreferrer');
        a.querySelector('span').textContent = t('En vivo');
        a.setAttribute('aria-label', t('En vivo') + ': ' + nombreDe(c) + (v.plataforma ? ' · ' + v.plataforma : ''));
      }
      card.classList.add('en-vivo');
    });
  }
  function programar() { if (marcado) return; marcado = requestAnimationFrame(function () { marcado = null; aplicar(); }); }
  // La lista de creadores se vuelve a dibujar al filtrar: se vuelve a marcar sola.
  new MutationObserver(programar).observe(document.body, { childList: true, subtree: true });

  function combinar(remoto) {
    var r = {};
    Object.keys(remoto || {}).forEach(function (c) {
      var x = remoto[c] || {}, u = urlSegura(x.url);
      if (u) r[c] = { url: u, plataforma: String(x.plataforma || '').slice(0, 20) };
    });
    Object.keys(cfg.manual || {}).forEach(function (c) {                   // «en vivo» puesto a mano (respaldo)
      var u = urlSegura(cfg.manual[c]); if (u) r[c] = { url: u, plataforma: '' };
    });
    vivos = r; aplicar();
  }

  async function consultar() {
    if (document.hidden) return;
    var remoto = {};
    if (cfg.url) {
      try {
        var r = await fetch(cfg.url, { cache: 'no-store' }), d = await r.json();
        // Si el verificador dejó de actualizar (más de 15 min), no se muestra nada viejo.
        if (d && d.vivos && typeof d.vivos === 'object' && Date.now() - Number(d.actualizado || 0) < 15 * 60000) remoto = d.vivos;
      } catch (e) { /* sin conexión o verificador caído: se queda lo manual */ }
    }
    combinar(remoto);
  }

  fetch(D.raiz + 'config/envivo.json?v=' + D.version(), { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return {}; }).then(function (c) {
    cfg = Object.assign(cfg, c || {});
    if (!cfg.url && !Object.keys(cfg.manual || {}).length) return;
    consultar();
    setInterval(consultar, Math.max(30, Number(cfg.intervalo) || 60) * 1000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) consultar(); });
  });
})();
