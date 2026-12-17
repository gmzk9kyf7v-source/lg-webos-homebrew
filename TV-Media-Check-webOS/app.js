(function () {
  'use strict';

  var reportLines = [];
  var results = {};
  var video = document.createElement('video');

  function text(value) {
    if (value === undefined || value === null || value === '') return 'No disponible';
    return String(value);
  }

  function addRow(containerId, label, value, state) {
    var container = document.getElementById(containerId);
    var row = document.createElement('div');
    row.className = 'row';
    var key = document.createElement('div');
    key.className = 'key';
    key.textContent = label;
    var val = document.createElement('div');
    val.className = 'value' + (state ? ' ' + state : '');
    val.textContent = text(value);
    row.appendChild(key);
    row.appendChild(val);
    container.appendChild(row);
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

  function runChecks() {
    reportLines = [];
    results = {};
    ['browser', 'video', 'mse', 'screen'].forEach(function (id) {
      document.getElementById(id).innerHTML = '';
    });
    document.getElementById('drm-results').innerHTML = '<p class="muted">Pulsa «Comprobar compatibilidad DRM» para consultar los sistemas anunciados por el navegador. No se solicita ninguna licencia ni se reproduce contenido protegido.</p>';

    var ua = navigator.userAgent;
    addRow('browser', 'User-Agent', ua);
    setReport('User-Agent', ua);
    addRow('browser', 'Plataforma', navigator.platform);
    setReport('Plataforma', navigator.platform);
    addRow('browser', 'Vendor', navigator.vendor);
    setReport('Vendor', navigator.vendor);
    addRow('browser', 'Idioma', navigator.language);
    setReport('Idioma', navigator.language);
    addRow('browser', 'Táctil (maxTouchPoints)', navigator.maxTouchPoints);
    setReport('maxTouchPoints', navigator.maxTouchPoints);
    addRow('browser', 'User-Agent Client Hints', !!navigator.userAgentData ? 'Disponible' : 'No disponible');
    setReport('User-Agent Client Hints', !!navigator.userAgentData ? 'Disponible' : 'No disponible');
    addRow('browser', 'webOS bridge (webOS)', !!window.webOS ? 'Disponible' : 'No detectado');
    setReport('webOS bridge', !!window.webOS ? 'Disponible' : 'No detectado');

    var videoTypes = [
      ['HLS Apple', 'application/vnd.apple.mpegurl'],
      ['HLS alternativa', 'application/x-mpegURL'],
      ['MP4 H.264 + AAC', 'video/mp4; codecs="avc1.4D401F, mp4a.40.2"'],
      ['MP4 H.264 High + AAC', 'video/mp4; codecs="avc1.640028, mp4a.40.2"'],
      ['MP4 HEVC', 'video/mp4; codecs="hvc1.1.6.L93.B0"'],
      ['WebM VP9 + Opus', 'video/webm; codecs="vp9, opus"']
    ];
    videoTypes.forEach(function (item) {
      var value = canPlay(item[1]);
      addRow('video', item[0], value, value === 'probably' || value === 'maybe' ? 'ok' : '');
      setReport('canPlayType ' + item[0], value);
    });

    var mseAvailable = !!window.MediaSource;
    addRow('mse', 'MediaSource API', mseAvailable ? 'Disponible' : 'No disponible', mseAvailable ? 'ok' : 'no');
    setReport('MediaSource API', mseAvailable ? 'Disponible' : 'No disponible');
    addRow('mse', 'MediaSource.isTypeSupported', mseAvailable && !!window.MediaSource.isTypeSupported ? 'Disponible' : 'No disponible');
    setReport('MediaSource.isTypeSupported', mseAvailable && !!window.MediaSource.isTypeSupported ? 'Disponible' : 'No disponible');
    [
      ['MSE MP4 H.264 + AAC', 'video/mp4; codecs="avc1.4D401F, mp4a.40.2"'],
      ['MSE MP4 H.264 High + AAC', 'video/mp4; codecs="avc1.640028, mp4a.40.2"'],
      ['MSE MP4 HEVC', 'video/mp4; codecs="hvc1.1.6.L93.B0"'],
      ['MSE WebM VP9 + Opus', 'video/webm; codecs="vp9, opus"']
    ].forEach(function (item) {
      var value = mseSupport(item[1]);
      addRow('mse', item[0], value, value === 'Sí' ? 'ok' : '');
      setReport(item[0], value);
    });

    addRow('screen', 'Resolución CSS', window.screen.width + ' × ' + window.screen.height);
    setReport('Resolución CSS', window.screen.width + ' × ' + window.screen.height);
    addRow('screen', 'Resolución disponible', window.screen.availWidth + ' × ' + window.screen.availHeight);
    setReport('Resolución disponible', window.screen.availWidth + ' × ' + window.screen.availHeight);
    addRow('screen', 'Relación de píxeles', window.devicePixelRatio);
    setReport('devicePixelRatio', window.devicePixelRatio);
    addRow('screen', 'MediaCapabilities API', !!(navigator.mediaCapabilities && navigator.mediaCapabilities.decodingInfo) ? 'Disponible' : 'No disponible');
    setReport('MediaCapabilities API', !!(navigator.mediaCapabilities && navigator.mediaCapabilities.decodingInfo) ? 'Disponible' : 'No disponible');
    addRow('screen', 'EME API', !!navigator.requestMediaKeySystemAccess ? 'Disponible' : 'No disponible');
    setReport('EME API', !!navigator.requestMediaKeySystemAccess ? 'Disponible' : 'No disponible');

    document.getElementById('report').value = 'TV MEDIA CHECK 0.1.0\n' + new Date().toISOString() + '\n\n' + reportLines.join('\n');
  }

  function checkDrm() {
    var container = document.getElementById('drm-results');
    container.innerHTML = '<p class="muted">Consultando compatibilidad DRM… espera unos segundos.</p>';
    var drmPanel = container.closest ? container.closest('.panel') : container.parentNode;
    if (drmPanel && drmPanel.scrollIntoView) drmPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (!navigator.requestMediaKeySystemAccess) {
      addRow('drm-results', 'EME', 'API no disponible', 'no');
      return;
    }
    var configs = [{
      initDataTypes: ['cenc'],
      videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.4D401F"' }],
      audioCapabilities: [{ contentType: 'audio/mp4; codecs="mp4a.40.2"' }]
    }];
    var systems = ['com.widevine.alpha', 'com.microsoft.playready'];
    var pending = systems.length;
    systems.forEach(function (system) {
      var settled = false;
      var timeout = window.setTimeout(function () {
        settle('Sin respuesta del navegador (tiempo de espera agotado)', 'no');
      }, 8000);
      function settle(message, state) {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeout);
        addRow('drm-results', system, message, state);
        setReport('DRM ' + system, message);
        finish();
      }
      try {
        navigator.requestMediaKeySystemAccess(system, configs).then(function () {
          settle('Acceso a capacidades concedido', 'ok');
        }).catch(function (error) {
          settle('No disponible para esta configuración (' + (error && error.name ? error.name : 'error') + ')', 'no');
        });
      } catch (error) {
        settle('Error al consultar (' + (error && error.name ? error.name : 'error') + ')', 'no');
      }
    });
    function finish() {
      pending -= 1;
      if (pending === 0) {
        document.getElementById('report').value = 'TV MEDIA CHECK 0.1.0\n' + new Date().toISOString() + '\n\n' + reportLines.join('\n');
      }
    }
    var note = document.createElement('p');
    note.className = 'muted';
    note.textContent = 'Esta prueba solo negocia disponibilidad de la API de DRM; no solicita licencias, claves ni reproduce contenido protegido.';
    container.appendChild(note);
  }

  document.getElementById('refresh').addEventListener('click', runChecks);
  document.getElementById('drm').addEventListener('click', checkDrm);
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && event.target && event.target.tagName !== 'BUTTON' && event.target.tagName !== 'TEXTAREA') {
      event.preventDefault();
    }
  });
  runChecks();
}());
