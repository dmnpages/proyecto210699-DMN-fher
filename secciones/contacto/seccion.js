(function () {
  var D = window.Dreamers;
  D.registrar('contacto', function (el) {
    var c = D.contenido.contacto, e = c.etiquetas;
    el.innerHTML = '<div class="sec contact"><div class="in"><h2 class="t">' + D.esc(c.titulo) + '</h2>' +
      (c.aviso ? (D.formularioActivo()
        ? '<aside class="aviso" role="note"><h3>' + D.esc(c.aviso.titulo) + '</h3><p>' + D.esc(c.aviso.texto) + '</p><a class="btn" href="' + D.esc(D.irA(c.aviso.destino)) + '">' + D.esc(c.aviso.boton) + '</a></aside>'
        // Formulario desactivado: solo se dice que este espacio es para empresas; no se invita a los creadores ni se enlaza nada.
        : '<aside class="aviso" role="note"><h3>' + D.esc(c.aviso.titulo) + '</h3><p>' + D.esc(c.aviso.textoCerrado || 'Este espacio de contacto es solo para empresas y patrocinadores.') + '</p></aside>') : '') +
      '<form id="form" novalidate>' +
      '<label for="nombre">' + D.esc(e.nombre) + '<input id="nombre" required autocomplete="name"></label>' +
      '<label for="correo">' + D.esc(e.correo) + '<input id="correo" type="email" required autocomplete="email"></label>' +
      '<label for="tel">' + D.esc(e.telefono) + '<input id="tel" type="tel" autocomplete="tel"></label>' +
      '<label for="empresa">' + D.esc(e.empresa) + '<input id="empresa" autocomplete="organization"></label>' +
      '<label class="full" for="mensaje">' + D.esc(e.mensaje) + '<textarea id="mensaje" required></textarea></label>' +
      '<div class="trampa" aria-hidden="true"><label>Web <input id="web" tabindex="-1" autocomplete="off"></label></div>' +
      '<button class="btn" type="submit">' + D.esc(c.boton) + '</button><p id="status" role="status"></p></form></div></div>';

    var form = el.querySelector('#form'), st = el.querySelector('#status');
    function v(id) { return el.querySelector('#' + id).value.trim(); }
    var boton = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (v('web')) return;                // trampa para robots: un humano nunca ve este campo
      var ok = v('nombre').length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('correo')) && v('mensaje').length >= 5;
      if (!ok) { st.textContent = c.mensajeError; return; }
      if (!c.correoDestino) { st.textContent = c.mensajeDemo; return; }
      var eo = ((D.contenidoOriginal || {}).contacto || c).etiquetas;   // el correo llega en español aunque el visitante use otro idioma
      var asunto = 'Contacto desde la web: ' + v('nombre');
      var cuerpo = eo.nombre + ': ' + v('nombre') + '\n' + eo.correo + ': ' + v('correo') + '\n' + eo.telefono + ': ' + (v('tel') || '—') +
        '\n' + eo.empresa + ': ' + (v('empresa') || '—') + '\n\n' + eo.mensaje + ':\n' + v('mensaje');
      boton.disabled = true; st.textContent = c.mensajeEnviando || 'Enviando…';
      D.enviarCorreo({ para: c.correoDestino, asunto: asunto, texto: cuerpo, nombre: v('nombre'), responderA: v('correo') }).then(function (r) {
        boton.disabled = false;
        if (r.ok) { st.textContent = c.mensajeEnviado || 'Mensaje enviado. ¡Gracias por escribirnos!'; form.reset(); return; }
        if (r.motivo === 'repetido') { st.textContent = c.mensajeEnviado || 'Mensaje enviado. ¡Gracias por escribirnos!'; return; }
        if (r.motivo === 'enviando') return;
        // Si el servicio de envío falla, se abre el correo del visitante como respaldo para no perder el mensaje.
        st.textContent = c.mensajeCorreo;
        location.href = 'mailto:' + c.correoDestino + '?subject=' + encodeURIComponent(asunto) + '&body=' + encodeURIComponent(cuerpo);
      });
    });
  });
})();
