/* Epic Lite compatibility prototype. Own code; no network, no player changes. */
(function (global) {
  'use strict';
  if (global.top !== global || global.location.origin !== 'https://epictvparaiphone.top') return;
  if (Object.prototype.hasOwnProperty.call(global, '__epicCompatLab')) return;
  var status = {};
  var nodeType = Object.getOwnPropertyDescriptor(Node.prototype, 'nodeType').get;
  function typeOfNode(value) { try { return nodeType.call(value); } catch (e) { return 0; } }
  function hierarchy() { return new DOMException('Invalid child hierarchy', 'HierarchyRequestError'); }
  function hostParent(node) { return node.parentNode || (node.nodeType === 11 && node.host) || null; }
  function validate(parent, child) {
    var pt = nodeType.call(parent), ct = nodeType.call(child), cur = parent;
    if (pt !== 1 && pt !== 9 && pt !== 11) throw new TypeError('Illegal invocation');
    while (cur) { if (cur === child) throw hierarchy(); cur = hostParent(cur); }
    if ([1, 3, 4, 7, 8, 10, 11].indexOf(ct) < 0) throw hierarchy();
    if (pt !== 9 && ct === 10) throw hierarchy();
    if (pt === 9) {
      if (ct === 3 || ct === 4) throw hierarchy();
      if (ct === 11) {
        var elements = 0;
        for (var n = child.firstChild; n; n = n.nextSibling) {
          if (n.nodeType === 1) elements++;
          if (n.nodeType === 3 || n.nodeType === 4 || elements > 1) throw hierarchy();
        }
      }
    }
  }
  function replaceChildren() {
    var pt = nodeType.call(this);
    if (pt !== 1 && pt !== 9 && pt !== 11) throw new TypeError('Illegal invocation');
    var doc = pt === 9 ? this : this.ownerDocument;
    var child = arguments.length === 1 && typeOfNode(arguments[0]) ? arguments[0] : doc.createDocumentFragment();
    if (child !== arguments[0] || arguments.length !== 1) {
      // Native append performs WebIDL conversion and preserves order, node identity and duplicate semantics.
      DocumentFragment.prototype.append.apply(child, arguments);
    }
    validate(this, child);
    while (this.firstChild) Node.prototype.removeChild.call(this, this.firstChild);
    Node.prototype.appendChild.call(this, child);
  }
  function defineMissing(obj, name, fn, label, enumerable) {
    if (typeof obj[name] === 'function') { status[label] = 'native'; return; }
    try {
      Object.defineProperty(obj, name, {value:fn, writable:true, configurable:true, enumerable:!!enumerable});
      status[label] = typeof obj[name] === 'function' ? 'polyfill' : 'failed';
    } catch (e) { status[label] = 'failed'; }
  }
  // DOM ParentNode members. Keep native implementations and do not patch unrelated APIs.
  if (typeof DocumentFragment.prototype.append === 'function') {
    defineMissing(Element.prototype, 'replaceChildren', replaceChildren, 'Element.replaceChildren', true);
    defineMissing(Document.prototype, 'replaceChildren', replaceChildren, 'Document.replaceChildren', true);
    defineMissing(DocumentFragment.prototype, 'replaceChildren', replaceChildren, 'DocumentFragment.replaceChildren', true);
  }
  function AggregateError(errors, message) {
    var target = new.target || AggregateError;
    var error = Reflect.construct(Error, arguments.length > 1 && message !== undefined ? [message] : [], target);
    var list = [];
    for (var item of errors) list.push(item);
    Object.defineProperty(error, 'errors', {value:list, configurable:true, writable:true});
    return error;
  }
  AggregateError.prototype = Object.create(Error.prototype, {
    constructor:{value:AggregateError,writable:true,configurable:true},
    name:{value:'AggregateError',writable:true,configurable:true},
    message:{value:'',writable:true,configurable:true}
  });
  Object.setPrototypeOf(AggregateError, Error);
  defineMissing(global, 'AggregateError', AggregateError, 'AggregateError', false);
  function any(iterable) {
    var C = this;
    return new C(function(resolve, reject) {
      var remaining = 1, index = 0, reasons = [];
      var promiseResolve = C.resolve;
      if (typeof promiseResolve !== 'function') throw new TypeError('Promise.resolve is not callable');
      function onRejected(i) {
        var already = false;
        return function (reason) {
          if (already) return;
          already = true;
          reasons[i] = reason;
          if (--remaining === 0) reject(new global.AggregateError(reasons, 'All promises were rejected'));
        };
      }
      for (var value of iterable) {
        var i = index++;
        reasons.push(undefined);
        remaining++;
        promiseResolve.call(C, value).then(resolve, onRejected(i));
      }
      if (--remaining === 0) reject(new global.AggregateError(reasons, 'All promises were rejected'));
    });
  }
  defineMissing(Promise, 'any', any, 'Promise.any', false);
  // Never simulate decoder frames: this site already has a fallback for requestVideoFrameCallback.
  status.requestVideoFrameCallback = typeof HTMLVideoElement.prototype.requestVideoFrameCallback === 'function' ? 'native' : 'absent';
  Object.freeze(status);
  Object.defineProperty(global, '__epicCompatLab', {value:status,configurable:false});
}(window));

(function () {
  'use strict';
  // Restricted to the intended HTTPS top-level document. No network or privileged APIs.
  if (window.top !== window || location.origin !== 'https://epictvparaiphone.top') { return; }
  if (window.__epicLiteUserScript011) { return; }
  try { Object.defineProperty(window, '__epicLiteUserScript011', { value: true }); } catch (e) {}
  var ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
  var original = navigator.userAgent;
  var standaloneBefore = navigator.standalone;
  var hiddenCount = 0, pending = false, observer = null, panel = null, disposed = false;
  var marked = typeof WeakSet === 'function' ? new WeakSet() : null;
  var selector = '.velo.centro.bloqueo', hidden = [];
  function assignGetter(obj, prop, val) {
    try { Object.defineProperty(obj, prop, { configurable: true, get: function () { return val; } }); return obj[prop] === val; }
    catch (e) { return false; }
  }
  // HTTP identity is set by the owning inspector session; this fallback affects JS detection only.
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
    try { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' '); }
    catch (e) { return s.replace(/\s+/g, ' '); }
  }
  // An installation tutorial is cosmetic. Never hide a login, verification,
  // authorization, challenge or access-denial dialog, even if it mentions installing.
  var protectedFields = 'form,input:not([type="hidden"]),textarea,select,[contenteditable="true"],iframe,[autocomplete="one-time-code"],[autocomplete="current-password"]';
  function isAuthDialog(node) {
    if (!node) { return false; }
    if (node.matches && node.matches(protectedFields)) { return true; }
    if (node.querySelector && node.querySelector(protectedFields)) { return true; }
    var text = normalized(node.textContent);
    return /iniciar sesion|inicio de sesion|sesion caducada|sesion expirada|contrasena|password|sign in|log in|login|autenticacion|autenticar|verificacion|verifica tu|verificar tu|codigo de acceso|codigo de seguridad|codigo de verificacion|codigo temporal|captcha|acceso denegado|no autorizado|autorizar acceso|autoriza el acceso|autorizacion requerida|comprueba tu identidad|confirma tu identidad|access denied|unauthorized|verify your identity/.test(text);
  }
  function isInstallNotice(node) {
    if (isAuthDialog(node)) { return false; }
    var text = normalized(node.textContent);
    return /guardala como app|guardar(?:la)? como app|abrir como app web|anadir a (?:la )?pantalla de inicio|agregar a (?:la )?pantalla de inicio/.test(text);
  }
  // Only test an ephemeral, randomly named key when the user explicitly opens
  // diagnostics. Never enumerate storage, read cookies, save tokens or clear data.
  function probeStorage(name) {
    var store, key, written = false;
    try {
      var random = new Uint8Array(16);
      globalCrypto().getRandomValues(random);
      key = '__epic_own_diag_' + Array.from(random).map(function(x){return ('0'+x.toString(16)).slice(-2);}).join('');
      store = window[name];
      if (!store || store.getItem(key) !== null) { return 'no comprobado'; }
      store.setItem(key, 'test'); written = true;
      return store.getItem(key) === 'test' ? 'lectura/escritura correcta' : 'lectura no confirmada';
    } catch (e) { return 'no disponible o bloqueado'; }
    finally { if (written) { try { store.removeItem(key); } catch (ignored) {} } }
  }
  function globalCrypto() { return window.crypto; }
  function capabilitiesForSession() {
    var idb = false, sw = false, cookies = 'desconocido', secure = false;
    try { idb = typeof window.indexedDB === 'object'; } catch (e) {}
    try { sw = typeof navigator.serviceWorker === 'object'; } catch (e) {}
    try { cookies = typeof navigator.cookieEnabled === 'boolean' ? (navigator.cookieEnabled ? 'habilitadas' : 'deshabilitadas') : 'desconocido'; } catch (e) {}
    try { secure = window.isSecureContext === true; } catch (e) {}
    return [
      'Contexto HTTPS seguro: ' + (secure ? 'sí' : 'no'),
      'Cookies según el navegador: ' + cookies + ' (no prueba una sesión ni su persistencia)',
      'Almacenamiento local: ' + probeStorage('localStorage'),
      'Almacenamiento de pestaña: ' + probeStorage('sessionStorage'),
      'IndexedDB: ' + (idb ? 'API presente' : 'no disponible') + ' · Service Worker: ' + (sw ? 'API presente' : 'no disponible'),
      'La autorización corresponde al sitio. Inicia sesión normalmente si se solicita; no se copian cookies ni credenciales.'
    ];
  }
  function forced(node) {
    return node.style.getPropertyValue('display') === 'none' &&
      node.style.getPropertyPriority('display') === 'important';
  }
  function tracked(node) {
    for (var i = 0; i < hidden.length; i++) {
      if (hidden[i].node === node) { return hidden[i]; }
    }
    return null;
  }
  function restore(record) {
    // Restore only the value that we own; do not overwrite a newer page change.
    var n = record.node;
    if (!forced(n)) { return; }
    if (record.value) { n.style.setProperty('display', record.value, record.priority); }
    else { n.style.removeProperty('display'); }
  }
  function hideInstallNotice() {
    if (disposed) { return; }
    var nodes = document.querySelectorAll(selector), matches = [], i, n, record;
    for (i = 0; i < nodes.length; i++) {
      if (isInstallNotice(nodes[i])) { matches.push(nodes[i]); }
    }
    // A site may recycle a modal for a different dialog or remove it from the DOM.
    for (i = hidden.length - 1; i >= 0; i--) {
      if (matches.indexOf(hidden[i].node) < 0) { restore(hidden[i]); hidden.splice(i, 1); }
    }
    for (i = 0; i < matches.length; i++) {
      n = matches[i]; record = tracked(n);
      // A notice already hidden by its own page is not ours to restore.
      if (forced(n)) { continue; }
      if (!record) {
        record = {node:n, value:'', priority:''}; hidden.push(record);
      }
      record.value = n.style.getPropertyValue('display');
      record.priority = n.style.getPropertyPriority('display');
      n.style.setProperty('display', 'none', 'important');
      if (marked && !marked.has(n)) { marked.add(n); hiddenCount++; }
    }
  }
  function related(node, searchChildren) {
    if (!node) { return false; }
    var el = node.nodeType === 1 ? node : node.parentElement;
    if (!el) { return false; }
    if (tracked(el) || (el.closest && el.closest(selector))) { return true; }
    if (searchChildren) {
      if (el.querySelector && el.querySelector(selector)) { return true; }
      for (var i = 0; i < hidden.length; i++) {
        if (el.contains && el.contains(hidden[i].node)) { return true; }
      }
    }
    return false;
  }
  function relevant(record) {
    var t = record.target;
    if (record.type === 'attributes' && record.attributeName === 'style') {
      return !!t && (tracked(t) || (t.matches && t.matches(selector))) && !forced(t);
    }
    if (related(t, false)) { return true; }
    if (record.type === 'childList') {
      var lists = [record.addedNodes, record.removedNodes];
      for (var i = 0; i < lists.length; i++) {
        for (var j = 0; lists[i] && j < lists[i].length; j++) {
          if (related(lists[i][j], true)) { return true; }
        }
      }
    }
    return false;
  }
  function queue() {
    if (pending || disposed) { return; }
    pending = true;
    var run = function () { pending = false; hideInstallNotice(); };
    // Only relevant DOM events trigger a scan, not unrelated playback/UI updates.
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
      catch (e) { try { v.scrollIntoView(); } catch (ignored) { return false; } }
      return true;
    }
    return false;
  }
  function toggleReport() {
    if (panel && panel.isConnected) { panel.remove(); panel = null; return; }
    panel = null;
    var v = playingVideo(), mediaMode = false;
    try { mediaMode = window.matchMedia('(display-mode: standalone)').matches; } catch (e) {}
    var rect = v ? v.getBoundingClientRect() : null;
    var lines = [
      'EPIC+ TV Lite Compat Lab · Diagnóstico',
      'Motor antes de inyección: ' + original,
      'Identidad JS actual: ' + navigator.userAgent,
      'Coincide con perfil iPhone antes de inyección: ' + (original === ua ? 'sí' : 'no'),
      'HTTP: verificar en Web Inspector; el valor JavaScript no lo demuestra.',
      'Standalone inicial: ' + String(standaloneBefore) + ' · actual: ' + String(navigator.standalone) + ' · media: ' + mediaMode,
      'Compatibilidad: ' + JSON.stringify(window.__epicCompatLab || {}),
      'Ventana: ' + innerWidth + ' × ' + innerHeight + ' · avisos ocultados: ' + hiddenCount,
      v ? 'Vídeo en marcha: ' + v.videoWidth + ' × ' + v.videoHeight + ' · readyState: ' + v.readyState + ' · Y: ' + Math.round(rect.top) : 'Sin vídeo activo detectado.',
      'Pulsa azul otra vez o Volver para cerrar. Amarillo: centrar vídeo activo.'
    ].concat(capabilitiesForSession());
    panel = document.createElement('pre');
    panel.setAttribute('role','status');
    panel.setAttribute('data-epic-compat-report','true');
    panel.style.cssText = 'position:fixed;top:5%;right:5%;bottom:5%;left:5%;z-index:2147483647;overflow:auto;white-space:pre-wrap;overflow-wrap:break-word;margin:0;padding:24px;background:#132e27;color:#fff;font:20px/1.6 monospace;box-sizing:border-box;';
    panel.textContent = lines.join('\n');
    (document.body || document.documentElement).appendChild(panel);
  }
  function key(e) {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) { return; }
    var k = e.keyCode;
    if (!(panel && panel.isConnected) && (k === 406 || k === 405)) {
      var focus = document.activeElement;
      if (focus && focus.closest && focus.closest(protectedFields)) { return; }
      // A focused button inside an authentication modal must remain under site control.
      var dialog = focus && focus.closest && focus.closest(selector);
      if (dialog && isAuthDialog(dialog)) { return; }
    }
    if (k === 406 || (panel && panel.isConnected && (k === 461 || k === 27))) {
      e.preventDefault(); e.stopImmediatePropagation(); toggleReport();
    } else if (k === 405 && centerVideo()) {
      e.preventDefault(); e.stopImmediatePropagation();
    }
  }
  hideInstallNotice();
  if (typeof MutationObserver === 'function') {
    observer = new MutationObserver(function(records) {
      for (var i = 0; i < records.length; i++) {
        if (relevant(records[i])) { queue(); return; }
      }
    });
    observer.observe(document, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['class','style','type','role','autocomplete','contenteditable']});
  }
  document.addEventListener('DOMContentLoaded', queue);
  document.addEventListener('keydown', key, true);
  window.addEventListener('pagehide', function(e) {
    // BFCache pages may be resumed: don't disable the observer on persisted navigation.
    if (!e.persisted) { disposed = true; if (observer) { observer.disconnect(); } }
  });
}());
