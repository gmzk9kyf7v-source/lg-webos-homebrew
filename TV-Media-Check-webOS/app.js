(function () {
  'use strict';
  var reportLines = [];
  var results = {};
  var video = document.createElement('video');
  var playbackLines = [];
  var playbackTimer = null;
  var playbackStream = null;
  var playbackCanvasTimer = null;
  var playbackStartedAt = 0;
  var playbackEvents = ['play','playing','waiting','stalled','error','loadedmetadata','canplay','timeupdate','ended','pause'];
  var playbackVideo = document.getElementById('playback-video');

  function text(value) {
    if (value === undefined || value === null || value === '') return 'No disponible';
    return String(value);
  }
  function addRow(containerId, label, value, state) {
    var container = document.getElementById(containerId);
    var row = document.createElement('div');
    row.className = 'row';
    var key = document.createElement('div');
    key.className = 'key'; key.textContent = label;
    var val = document.createElement('div');
    val.className = 'value' + (state ? ' ' + state : '');
    val.textContent = text(value);
    row.appendChild(key); row.appendChild(val); container.appendChild(row);
  }
  function setReport(key, value) {
    results[key] = value;
    reportLines.push(key + ': ' + text(value));
  }
  function canPlay(mime) {
    try { return video.canPlayType(mime) || 'sin respuesta'; }
    catch (e) { return 'error: ' + e.message; }
  }
  function mseSupport(mime) {
    try {
      if (!window.MediaSource || !window.MediaSource.isTypeSupported) return 'API no disponible';
      return window.MediaSource.isTypeSupported(mime) ? 'Sí' : 'No';
    } catch (e) { return 'error: ' + e.message; }
  }
  function updateReport() {
    document.getElementById('report').value = 'TV MEDIA CHECK 0.2.1\n' + new Date().toISOString() + '\n\n' + reportLines.join('\n');
  }
  function runChecks() {
    reportLines = []; results = {};
    ['browser', 'video', 'mse', 'screen'].forEach(function (id) { document.getElementById(id).innerHTML = ''; });
    document.getElementById('drm-results').innerHTML = '<p class="muted">Pulsa «Comprobar compatibilidad DRM» para consultar los sistemas anunciados por el navegador. No se solicita ninguna licencia ni se reproduce contenido protegido.</p>';
    var ua = navigator.userAgent;
    addRow('browser', 'User-Agent', ua); setReport('User-Agent', ua);
    addRow('browser', 'Plataforma', navigator.platform); setReport('Plataforma', navigator.platform);
    addRow('browser', 'Vendor', navigator.vendor); setReport('Vendor', navigator.vendor);
    addRow('browser', 'Idioma', navigator.language); setReport('Idioma', navigator.language);
    addRow('browser', 'Táctil (maxTouchPoints)', navigator.maxTouchPoints); setReport('maxTouchPoints', navigator.maxTouchPoints);
    addRow('browser', 'User-Agent Client Hints', !!navigator.userAgentData ? 'Disponible' : 'No disponible'); setReport('User-Agent Client Hints', !!navigator.userAgentData ? 'Disponible' : 'No disponible');
    addRow('browser', 'webOS bridge (webOS)', !!window.webOS ? 'Disponible' : 'No detectado'); setReport('webOS bridge', !!window.webOS ? 'Disponible' : 'No detectado');
    [
      ['HLS Apple', 'application/vnd.apple.mpegurl'],
      ['HLS alternativa', 'application/x-mpegURL'],
      ['MP4 H.264 + AAC', 'video/mp4; codecs="avc1.4D401F, mp4a.40.2"'],
      ['MP4 H.264 High + AAC', 'video/mp4; codecs="avc1.640028, mp4a.40.2"'],
      ['MP4 HEVC', 'video/mp4; codecs="hvc1.1.6.L93.B0"'],
      ['WebM VP9 + Opus', 'video/webm; codecs="vp9, opus"']
    ].forEach(function (item) {
      var value = canPlay(item[1]); addRow('video', item[0], value, value === 'probably' || value === 'maybe' ? 'ok' : '');
      setReport('canPlayType ' + item[0], value);
    });
    var mseAvailable = !!window.MediaSource;
    addRow('mse', 'MediaSource API', mseAvailable ? 'Disponible' : 'No disponible', mseAvailable ? 'ok' : 'no'); setReport('MediaSource API', mseAvailable ? 'Disponible' : 'No disponible');
    addRow('mse', 'MediaSource.isTypeSupported', mseAvailable && !!window.MediaSource.isTypeSupported ? 'Disponible' : 'No disponible'); setReport('MediaSource.isTypeSupported', mseAvailable && !!window.MediaSource.isTypeSupported ? 'Disponible' : 'No disponible');
    [
      ['MSE MP4 H.264 + AAC', 'video/mp4; codecs="avc1.4D401F, mp4a.40.2"'],
      ['MSE MP4 H.264 High + AAC', 'video/mp4; codecs="avc1.640028, mp4a.40.2"'],
      ['MSE MP4 HEVC', 'video/mp4; codecs="hvc1.1.6.L93.B0"'],
      ['MSE WebM VP9 + Opus', 'video/webm; codecs="vp9, opus"']
    ].forEach(function (item) {
      var value = mseSupport(item[1]); addRow('mse', item[0], value, value === 'Sí' ? 'ok' : ''); setReport(item[0], value);
    });
    addRow('screen', 'Resolución CSS', window.screen.width + ' × ' + window.screen.height); setReport('Resolución CSS', window.screen.width + ' × ' + window.screen.height);
    addRow('screen', 'Resolución disponible', window.screen.availWidth + ' × ' + window.screen.availHeight); setReport('Resolución disponible', window.screen.availWidth + ' × ' + window.screen.availHeight);
    addRow('screen', 'Relación de píxeles', window.devicePixelRatio); setReport('devicePixelRatio', window.devicePixelRatio);
    addRow('screen', 'MediaCapabilities API', !!(navigator.mediaCapabilities && navigator.mediaCapabilities.decodingInfo) ? 'Disponible' : 'No disponible'); setReport('MediaCapabilities API', !!(navigator.mediaCapabilities && navigator.mediaCapabilities.decodingInfo) ? 'Disponible' : 'No disponible');
    addRow('screen', 'EME API', !!navigator.requestMediaKeySystemAccess ? 'Disponible' : 'No disponible'); setReport('EME API', !!navigator.requestMediaKeySystemAccess ? 'Disponible' : 'No disponible');
    updateReport();
  }
  function checkDrm() {
    var container = document.getElementById('drm-results');
    container.innerHTML = '<p class="muted">Consultando compatibilidad DRM… espera unos segundos.</p>';
    var drmPanel = container.closest ? container.closest('.panel') : container.parentNode;
    if (drmPanel && drmPanel.scrollIntoView) drmPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (!navigator.requestMediaKeySystemAccess) { addRow('drm-results', 'EME', 'API no disponible', 'no'); return; }
    var configs = [{ initDataTypes: ['cenc'], videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.4D401F"' }], audioCapabilities: [{ contentType: 'audio/mp4; codecs="mp4a.40.2"' }] }];
    var systems = ['com.widevine.alpha', 'com.microsoft.playready'];
    var pending = systems.length;
    systems.forEach(function (system) {
      var settled = false;
      var timeout = window.setTimeout(function () { settle('Sin respuesta del navegador (tiempo de espera agotado)', 'no'); }, 8000);
      function settle(message, state) {
        if (settled) return; settled = true; window.clearTimeout(timeout);
        addRow('drm-results', system, message, state); setReport('DRM ' + system, message); finish();
      }
      try {
        navigator.requestMediaKeySystemAccess(system, configs).then(function () { settle('Acceso a capacidades concedido', 'ok'); }).catch(function (error) {
          settle('No disponible para esta configuración (' + (error && error.name ? error.name : 'error') + ')', 'no');
        });
      } catch (error) { settle('Error al consultar (' + (error && error.name ? error.name : 'error') + ')', 'no'); }
    });
    function finish() { pending -= 1; if (pending === 0) updateReport(); }
    var note = document.createElement('p'); note.className = 'muted';
    note.textContent = 'Esta prueba solo negocia disponibilidad de la API de DRM; no solicita licencias, claves ni reproduce contenido protegido.';
    container.appendChild(note);
  }
  function playbackLog(message) {
    var stamp = ((Date.now() - playbackStartedAt) / 1000).toFixed(2) + ' s';
    playbackLines.push(stamp + ' — ' + message);
    var output = document.getElementById('playback-log');
    output.textContent = playbackLines.join('\n');
    output.scrollTop = output.scrollHeight;
    reportLines = reportLines.filter(function (line) { return line.indexOf('Prueba HTML5 local ') !== 0; });
    reportLines.push('Prueba HTML5 local (' + stamp + '): ' + message);
    updateReport();
  }
  function stopPlayback() {
    if (playbackTimer) { window.clearTimeout(playbackTimer); playbackTimer = null; }
    if (playbackCanvasTimer) { window.clearInterval(playbackCanvasTimer); playbackCanvasTimer = null; }
    if (playbackVideo) {
      try { playbackVideo.pause(); } catch (e) {}
      try { playbackVideo.srcObject = null; } catch (e) {}
      playbackVideo.removeAttribute('src'); playbackVideo.load();
    }
    if (playbackStream) {
      try { playbackStream.getTracks().forEach(function (track) { track.stop(); }); } catch (e) {}
      playbackStream = null;
    }
  }
  function startPlaybackTest() {
    stopPlayback();
    playbackLines = []; playbackStartedAt = Date.now();
    document.getElementById('playback-log').textContent = 'Preparando prueba local…';
    var startButton = document.getElementById('playback-start');
    startButton.disabled = true;
    if (!playbackVideo) { playbackLog('ERROR: elemento de vídeo no encontrado.'); startButton.disabled = false; return; }
    if (!window.HTMLCanvasElement || !HTMLCanvasElement.prototype.captureStream) {
      playbackLog('NO DISPONIBLE: este navegador no implementa canvas.captureStream(). No se ha iniciado reproducción.');
      startButton.disabled = false; return;
    }
    try {
      var canvas = document.createElement('canvas');
      canvas.width = 320; canvas.height = 180;
      var ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('No se pudo crear el contexto Canvas 2D');
      var frame = 0;
      function draw() {
        ctx.fillStyle = '#101b2b'; ctx.fillRect(0, 0, 320, 180);
        ctx.fillStyle = '#39b8ff'; ctx.fillRect((frame * 7) % 320, 65, 50, 50);
        ctx.fillStyle = '#ffffff'; ctx.font = '16px Arial'; ctx.fillText('PRUEBA LOCAL ' + frame, 12, 28);
        frame += 1;
      }
      draw();
      playbackStream = canvas.captureStream(10);
      if (!playbackStream || !playbackStream.getVideoTracks || !playbackStream.getVideoTracks().length) {
        throw new Error('captureStream no ha generado una pista de vídeo');
      }
      playbackVideo.muted = true; playbackVideo.playsInline = true; playbackVideo.autoplay = false;
      playbackEvents.forEach(function (eventName) {
        playbackVideo.addEventListener(eventName, function () {
          var detail = eventName;
          if (eventName === 'error') {
            var err = playbackVideo.error;
            detail += ' — MediaError code=' + (err ? err.code : 'desconocido') + (err && err.message ? ', ' + err.message : '');
          } else if (eventName === 'timeupdate') {
            detail += ' — currentTime=' + playbackVideo.currentTime.toFixed(2);
          }
          playbackLog(detail);
        });
      });
      playbackVideo.srcObject = playbackStream;
      playbackCanvasTimer = window.setInterval(draw, 500);
      playbackLog('Fuente sintética Canvas creada; llamando a video.play() por acción manual.');
      var playResult = playbackVideo.play();
      if (playResult && typeof playResult.then === 'function') {
        playResult.then(function () { playbackLog('PROMESA play(): resuelta.'); }).catch(function (error) {
          playbackLog('PROMESA play(): rechazada — ' + (error && error.name ? error.name : 'Error') + (error && error.message ? ': ' + error.message : ''));
          startButton.disabled = false;
        });
      } else {
        playbackLog('video.play() no devolvió una promesa (comportamiento antiguo del navegador).');
      }
      playbackTimer = window.setTimeout(function () {
        playbackLog('Fin de observación automática (12 s). Revisa si aparecen playing/timeupdate y si avanza el tiempo.');
        startButton.disabled = false;
      }, 12000);
    } catch (error) {
      playbackLog('ERROR al preparar la fuente local — ' + (error && error.name ? error.name : 'Error') + ': ' + (error && error.message ? error.message : error));
      stopPlayback(); startButton.disabled = false;
    }
  }
  document.getElementById('refresh').addEventListener('click', runChecks);
  document.getElementById('drm').addEventListener('click', checkDrm);
  document.getElementById('playback-start').addEventListener('click', startPlaybackTest);
  document.getElementById('playback-stop').addEventListener('click', function () {
    stopPlayback(); document.getElementById('playback-start').disabled = false; playbackLog('Prueba detenida manualmente.');
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && event.target && event.target.tagName !== 'BUTTON' && event.target.tagName !== 'TEXTAREA') event.preventDefault();
  });
  runChecks();
}());
