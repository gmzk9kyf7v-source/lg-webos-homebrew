(function () {
  'use strict';
  // Restricted to the intended HTTPS top-level document. No network or privileged APIs.
  if (window.top !== window || location.origin !== 'https://epictvparaiphone.top') { return; }
  if (window.__epicLiteUserScript010) { return; }
  try { Object.defineProperty(window, '__epicLiteUserScript010', { value: true }); } catch (e) {}
  var ua = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.3 Safari/605.1.15';
  var original = navigator.userAgent;
  var standaloneBefore = navigator.standalone;
  var hiddenCount = 0, pending = false, observer = null, panel = null, disposed = false;
  var marked = typeof WeakSet === 'function' ? new WeakSet() : null;
  function assignGetter(obj, prop, val) {
    try { Object.defineProperty(obj, prop, { configurable: true, get: function () { return val; } }); return obj[prop] === val; }
    catch (e) { return false; }
  }
  // HTTP identity is controlled only by appinfo; this fallback can affect JS detection only.
  if (original !== ua) { assignGetter(navigator, 'userAgent', ua); }
  assignGetter(navigator, 'standalone', true);
  // Preserve all other media queries and the native MediaQueryList API.
  var media = window.matchMedia;
  if (typeof media === 'function') {
    try {
      window.matchMedia = function(query) {
        var result = media.call(window, query);
        if (typeof query === 'string' && /^\(\s*display-mode\s*:\s*standalone\s*\)$/i.test(query.trim())) {
          assignGetter(result, 'matches', true);
        }
        return result;
      };
    } catch (e) {}
  }
  function normalized(s) {
    s = String(s || '').toLowerCase();
    try { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    catch (e) { return s; }
  }
  function isInstallNotice(node) {
    var text = normalized(node.textContent);
    return /guardala como app|guardar(?:la)? como app|abrir como app web|anadir a (?:la )?pantalla de inicio|agregar a (?:la )?pantalla de inicio/.test(text);
  }
  function hideInstallNotice() {
    if (disposed) { return; }
    var nodes = document.querySelectorAll('.velo.centro.bloqueo');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (!isInstallNotice(n)) { continue; }
      if (n.style.getPropertyValue('display') !== 'none' || n.style.getPropertyPriority('display') !== 'important') {
        n.style.setProperty('display', 'none', 'important');
      }
      if (marked && !marked.has(n)) { marked.add(n); hiddenCount++; }
    }
  }
  function queue() {
    if (pending || disposed) { return; }
    pending = true;
    var run = function () { pending = false; hideInstallNotice(); };
    if (typeof requestAnimationFrame === 'function') { requestAnimationFrame(run); } else { setTimeout(run, 0); }
  }
  function playingVideo() {
    var list = document.querySelectorAll('video'), best = null, area = 0;
    for (var i = 0; i < list.length; i++) {
      var v = list[i], r = v.getBoundingClientRect();
      if (v.paused || v.ended || !v.videoWidth || !r.width || !r.height) { continue; }
      if (v.closest && v.closest('.velo.centro.bloqueo')) { continue; }
      if (r.width * r.height > area) { best = v; area = r.width * r.height; }
    }
    return best;
  }
  function centerVideo() {
    var v = playingVideo();
    if (!v) { return false; }
    var r = v.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) {
      try { v.scrollIntoView({block:'center', inline:'center'}); }
      catch (e) { v.scrollIntoView(); }
    }
    return true;
  }
  function toggleReport() {
    if (panel && panel.isConnected) { panel.remove(); panel = null; return; }
    panel = null;
    var v = playingVideo(), mediaMode = false;
    try { mediaMode = window.matchMedia('(display-mode: standalone)').matches; } catch (e) {}
    var rect = v ? v.getBoundingClientRect() : null;
    var lines = [
      'EPIC+ TV Lite 0.1.0 · Diagnóstico',
      'Motor antes de inyección: ' + original,
      'Identidad JS actual: ' + navigator.userAgent,
      'Coincide con perfil Mac antes de inyección: ' + (original === ua ? 'sí' : 'no'),
      'HTTP: verificar en Web Inspector; el valor JavaScript no lo demuestra.',
      'Standalone inicial: ' + String(standaloneBefore) + ' · actual: ' + String(navigator.standalone) + ' · media: ' + mediaMode,
      'Ventana: ' + innerWidth + ' × ' + innerHeight + ' · avisos ocultados: ' + hiddenCount,
      v ? 'Vídeo en marcha: ' + v.videoWidth + ' × ' + v.videoHeight + ' · readyState: ' + v.readyState + ' · Y: ' + Math.round(rect.top) : 'Sin vídeo activo detectado.',
      'Pulsa azul otra vez o Volver para cerrar. Amarillo: centrar vídeo activo.'
    ];
    panel = document.createElement('pre');
    panel.setAttribute('role','status');
    panel.style.cssText = 'position:fixed;top:5%;right:5%;bottom:5%;left:5%;z-index:2147483647;overflow:auto;white-space:pre-wrap;overflow-wrap:break-word;margin:0;padding:24px;background:#132e27;color:#fff;font:20px/1.6 monospace;box-sizing:border-box;';
    panel.textContent = lines.join('\n');
    (document.body || document.documentElement).appendChild(panel);
  }
  function key(e) {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) { return; }
    var k = e.keyCode;
    if (k === 406 || (panel && (k === 461 || k === 27))) {
      e.preventDefault(); e.stopImmediatePropagation(); toggleReport();
    } else if (k === 405 && centerVideo()) {
      e.preventDefault(); e.stopImmediatePropagation();
    }
  }
  hideInstallNotice();
  if (typeof MutationObserver === 'function') {
    observer = new MutationObserver(function(records) {
      for (var i = 0; i < records.length; i++) {
        var r = records[i];
        if (r.type !== 'attributes' || r.attributeName !== 'style' ||
            (r.target.matches && r.target.matches('.velo.centro.bloqueo'))) { queue(); return; }
      }
    });
    observer.observe(document, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['class','style']});
  }
  document.addEventListener('DOMContentLoaded', queue);
  document.addEventListener('keydown', key, true);
  window.addEventListener('pagehide', function(e) {
    // BFCache pages may be resumed: don't disable the observer on persisted navigation.
    if (!e.persisted) { disposed = true; if (observer) { observer.disconnect(); } }
  });
}());
