(function () {
  'use strict';
  var url = 'https://epictvparaiphone.top/iphone/';
  var targetUA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.3 Safari/605.1.15';
  var open = document.getElementById('open'), diag = document.getElementById('diag');
  var report = document.getElementById('report'), status = document.getElementById('status');
  var timer = null, leaving = false, manual = false;
  function cancel() {
    if (timer !== null) { clearTimeout(timer); timer = null; }
  }
  function launch() {
    cancel();
    if (leaving || document.hidden) { return; }
    leaving = true;
    status.textContent = 'Abriendo EPIC+ TV…';
    try { window.location.replace(url); }
    catch (e) { leaving = false; status.textContent = 'No se pudo abrir. Pulsa Abrir ahora para reintentar.'; }
  }
  function show() {
    manual = true;
    cancel();
    var ua = navigator.userAgent;
    report.hidden = false;
    report.textContent = 'User-Agent del motor (antes de visitar la web):\n' + ua +
      '\nCoincide con Safari de Mac: ' + (ua === targetUA ? 'sí' : 'no') +
      '\nPlataforma: ' + navigator.platform +
      '\nInterfaz: ' + innerWidth + ' × ' + innerHeight +
      '\nEl User-Agent HTTP se comprueba por separado en Web Inspector.' +
      '\nEn la página, botón azul: informe; botón amarillo: centrar vídeo.';
    status.textContent = 'Diagnóstico local. Pulsa Abrir ahora cuando quieras.';
  }
  function schedule() {
    cancel();
    if (!manual && !leaving && !document.hidden) { timer = setTimeout(launch, 3000); }
  }
  open.addEventListener('click', launch);
  diag.addEventListener('click', show);
  document.addEventListener('keydown', function(e) {
    var k = e.keyCode;
    if (k === 406 || k === 403) { e.preventDefault(); show(); diag.focus(); }
    else if (k === 37 || k === 39) {
      e.preventDefault(); manual = true; cancel();
      status.textContent = 'Pulsa Abrir ahora o Diagnóstico.';
      (document.activeElement === open ? diag : open).focus();
    }
  });
  document.addEventListener('visibilitychange', function() { if (document.hidden) { cancel(); } else { schedule(); } });
  window.addEventListener('pagehide', cancel);
  open.focus();
  schedule();
}());
