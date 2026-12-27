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
