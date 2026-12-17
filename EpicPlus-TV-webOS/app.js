(function () {
  'use strict';

  var PORTAL_URL = 'https://epictvparaiphone.top/iphone/';
  var player = document.getElementById('player');
  var urlInput = document.getElementById('media-url');
  var message = document.getElementById('message');
  var emptyVideo = document.getElementById('empty-video');
  var playerState = document.getElementById('player-state');

  function setMessage(text, kind) {
    message.textContent = text;
    message.className = 'message' + (kind ? ' ' + kind : '');
  }

  function setState(text) {
    playerState.textContent = text;
  }

  function updateCapabilities() {
    var probe = document.createElement('video');
    document.getElementById('browser-name').textContent =
      /webOS|Web0S/i.test(navigator.userAgent) ? 'webOS WebAppManager' : navigator.userAgent;
    var hls = probe.canPlayType('application/vnd.apple.mpegurl') ||
      probe.canPlayType('application/x-mpegURL');
    document.getElementById('hls-support').textContent =
      hls === 'probably' ? 'Sí (probably)' : hls === 'maybe' ? 'Posible (maybe)' : 'No anunciado';
    document.getElementById('mse-support').textContent =
      window.MediaSource && window.MediaSource.isTypeSupported ? 'Disponible' : 'No disponible';
    document.getElementById('eme-support').textContent =
      navigator.requestMediaKeySystemAccess ? 'API disponible' : 'No disponible';
  }

  function validateMediaUrl(value) {
    var parsed;
    try {
      parsed = new URL(value);
    } catch (error) {
      throw new Error('La URL no tiene un formato válido.');
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('Solo se permiten direcciones HTTP o HTTPS.');
    }
    return parsed.href;
  }

  function loadMedia() {
    var source;
    try {
      source = validateMediaUrl(urlInput.value.trim());
    } catch (error) {
      setMessage(error.message, 'error');
      return;
    }

    try {
      player.pause();
      player.removeAttribute('src');
      player.load();
      player.src = source;
      player.load();
      emptyVideo.classList.add('hidden');
      setState('Cargando fuente…');
      setMessage('Se ha entregado la URL al reproductor HTML5 de webOS. La compatibilidad real depende del formato, códec, servidor y autorización del contenido.');
      var playResult = player.play();
      if (playResult && typeof playResult.catch === 'function') {
        playResult.catch(function (error) {
          setState('Reproducción no iniciada');
          setMessage('webOS no ha iniciado la fuente automáticamente (' +
            (error && error.name ? error.name : 'error') +
            '). Comprueba el formato y pulsa Play en los controles del vídeo.', 'error');
        });
      }
    } catch (error) {
      setState('Error al cargar');
      setMessage('No se pudo entregar la fuente al elemento de vídeo: ' + error.message, 'error');
    }
  }

  document.getElementById('load-url').addEventListener('click', loadMedia);
  document.getElementById('focus-url').addEventListener('click', function () {
    urlInput.focus();
    setMessage('Escribe una URL directa de vídeo con el teclado en pantalla del televisor.');
  });

  document.getElementById('open-portal').addEventListener('click', function () {
    setMessage('Abriendo el portal con el User-Agent normal de webOS. Esta IPK no simula Safari de iPhone; el portal puede rechazar el navegador del televisor.');
    var opened = window.open(PORTAL_URL, '_blank');
    if (!opened) {
      setMessage('El gestor de ventanas de webOS no permitió abrir otra pestaña. Abre el portal desde el navegador del televisor. El User-Agent de esta IPK no se puede cambiar aquí.', 'error');
    }
  });

  player.addEventListener('loadstart', function () { setState('Cargando…'); });
  player.addEventListener('loadedmetadata', function () {
    setState('Fuente reconocida');
    setMessage('Metadatos recibidos. Duración: ' + (isFinite(player.duration) ? Math.round(player.duration) + ' s' : 'no disponible'), 'ok');
  });
  player.addEventListener('canplay', function () { setState('Preparado para reproducir'); });
  player.addEventListener('playing', function () { setState('Reproduciendo'); setMessage('El motor multimedia de webOS está reproduciendo esta fuente.', 'ok'); });
  player.addEventListener('waiting', function () { setState('Esperando datos…'); });
  player.addEventListener('stalled', function () { setState('Flujo detenido'); });
  player.addEventListener('pause', function () {
    if (player.currentTime > 0 && !player.ended) setState('En pausa');
  });
  player.addEventListener('ended', function () { setState('Finalizado'); });
  player.addEventListener('error', function () {
    var err = player.error;
    var names = { 1: 'reproducción cancelada', 2: 'error de red', 3: 'error de decodificación', 4: 'fuente o formato no compatible' };
    setState('Error de reproducción');
    setMessage('El navegador ha informado: ' + (err && names[err.code] ? names[err.code] : 'error multimedia') +
      (err && err.code ? ' (MediaError ' + err.code + ')' : '') +
      '. Este reproductor no resuelve enlaces indirectos ni obtiene licencias DRM.', 'error');
  });

  document.addEventListener('keydown', function (event) {
    var tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea') return;
    if (event.key === ' ' || event.keyCode === 179) {
      event.preventDefault();
      if (player.paused) player.play(); else player.pause();
    } else if (event.key === 'ArrowLeft' && player.duration) {
      player.currentTime = Math.max(0, player.currentTime - 10);
    } else if (event.key === 'ArrowRight' && player.duration) {
      player.currentTime = Math.min(player.duration, player.currentTime + 10);
    }
  });

  updateCapabilities();
  setMessage('Aplicación iniciada. No se ha cargado contenido ni se ha iniciado sesión.');
}());
