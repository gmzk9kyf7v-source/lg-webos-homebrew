/* Local capability checks only. Fixed strings; no evaluation of remote source. */
(function (global) {
  'use strict';
  function syntax(expression, expected) {
    try { return Function('return ('+expression+');')() === expected ? 'yes' : 'unexpected'; }
    catch (e) { return e && e.name === 'SyntaxError' ? 'no' : 'unknown'; }
  }
  function probe() {
    return {
      nullish: syntax('null ?? 123',123),
      optional: syntax('({a: 1})?.a',1),
      replaceChildren: typeof Element.prototype.replaceChildren === 'function',
      promiseAny: typeof Promise.any === 'function',
      aggregateError: typeof global.AggregateError === 'function',
      frameCallback: typeof HTMLVideoElement.prototype.requestVideoFrameCallback === 'function',
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      viewport: [innerWidth,innerHeight]
    };
  }
  Object.defineProperty(global,'__epicCompatProbe',{value:probe});
}(window));
