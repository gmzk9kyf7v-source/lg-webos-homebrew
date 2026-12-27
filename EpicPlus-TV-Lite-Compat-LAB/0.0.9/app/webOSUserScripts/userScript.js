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

/* Epic TV Lite 0.0.5: original, bounded TV adaptation. No remote code download,
 * no stream/credential access, no changes to source, quality, cookies or authorization.
 * CSS transforms the page's already loaded inline styles only on engines missing the feature. */
(function(w,d){
  'use strict';
  if(w.top!==w||location.origin!=='https://epictvparaiphone.top'||w.__epicTV004)return;
  var stat={styles:0,ratios:0,selectorFallback:0,wheel:0,drag:0,ok:0,arrows:0,nativeClicks:0,mediaErrors:0,mediaEvents:0,autoplayDenied:0,autoplayRetry:0,imagesOK:0,imagesError:0,jsErrors:0,netErrors:0,http:{},layoutRuns:0,fullRatios:0,ratioReads:0,relationRuns:0,rawKeys:0,rawWheels:0,rawOK:0,rawRelease:0,nativeWheel:0,nativeKeys:0,modeSwitches:0,deferred:0,pruned:0};
  var recent=[],dead=false,paused=false,MAX=600;stat.focusReads=stat.focusLocal=stat.wheelMerged=stat.wheelBatches=stat.geometrySuspends=stat.geometryResumes=stat.mutationBatches=stat.mutationRecords=stat.focusHidden=stat.httpKinds=0;
  function bump(k){if(stat[k]<1000000)stat[k]++;}
  function note(s){if(recent[recent.length-1]===s)return;if(recent.length===12)recent.shift();recent.push(s);}
  function css(k,v){try{return !!(w.CSS&&CSS.supports(k,v));}catch(e){return false;}}
  function selector(s){try{d.querySelector(s);return true;}catch(e){return false;}}
  var cap={ratio:css('aspect-ratio','2 / 1'),inset:css('inset','0px'),dvh:css('height','100dvh'),is:selector(':is(html, body)'),has:selector('html:has(body)'),paint:css('content-visibility','auto')};
  function matches(n,s){try{return !!(n&&n.nodeType===1&&n.matches(s));}catch(e){return false;}}
  function closest(n,s){try{return n&&n.nodeType===1?n.closest(s):null;}catch(e){return null;}}
  function all(s,root){try{return (root||d).querySelectorAll(s);}catch(e){return [];}}
  function errorKind(e){var n=e&&e.name;return ['TypeError','SyntaxError','ReferenceError','NotAllowedError','NotSupportedError','AbortError','NetworkError','InvalidStateError','SecurityError','NotFoundError'].indexOf(n)>=0?n:'otro';}
  // The actual old-engine failure is a single :is() query in catalogue selection.
  // Preserve native exceptions and selector semantics for every other query.
  if(!cap.is){
    try{var qsa=Document.prototype.querySelectorAll;
      Object.defineProperty(Document.prototype,'querySelectorAll',{configurable:true,writable:true,value:function(s){
        if(s===':is(#vista-vivo, #vista-inicio) .tarjeta'){bump('selectorFallback');return qsa.call(this,'#vista-vivo .tarjeta, #vista-inicio .tarjeta');}
        return qsa.apply(this,arguments);
      }});
    }catch(e){note('selector no adaptable');}
  }
  // The relations are small, explicitly scoped to known layout containers of Epic.
  // No authorization dialog, form or challenge is targeted by any relation.
  var relations=[
    ['> .poster:not([hidden])','.pantalla'],['button','.tapa'],['.datos.fuera','.pantalla'],
    ['.reintentar','.tapa'],['#caja:not([hidden])','html'],
    ['> .hoja.paises','.velo'],['> .hoja.filtro','.velo'],['> .hoja.selector-pais','.velo'],
    ['#tira-envivo:not([hidden])','html'],['.bi','.hueco'],['.equipos','.datos'],
    ['+ .equipos','.fila-partido'],['.son','.canal-fila']
  ];
  var relationUsed={},ratioSel='.canal-logo,.tt-img,.pantalla,.pn-hero,.pn-tarjeta,.pn-cover,.rep-cap .foto,.pn-cap .foto,.peli img,.peli-ficha .fondo,.rueda .hueco,.arcade-hoja';
  var relSel=relations.map(function(r){return r[1];}).filter(function(r,i,a){return r!=='html'&&a.indexOf(r)===i;}).join(',');
  var relChildSel=relations.map(function(r){return r[0].replace(/^[>+] /,'').replace(/:not\(\[hidden\]\)/g,'');}).filter(function(r){return r!=='button';}).join(',');
  var relationWatch=relSel+','+relChildSel,watchSel=ratioSel+','+relationWatch;
  // Match old classes as well as new ones: removals of a class must invalidate layout.
  var watchedClasses=new Set((watchSel.match(/\.[a-zA-Z0-9_-]+/g)||[]).map(function(x){return x.slice(1);}));
  // Split balanced CSS tokens: strings, comments, parentheses, brackets and escaped characters.
  function scan(s,fn){var quote='',comment=false,paren=0,bracket=0;
    for(var i=0;i<s.length;i++){var c=s[i],n=s[i+1];
      if(comment){if(c==='*'&&n==='/'){comment=false;i++;}continue;}
      if(quote){if(c==='\\')i++;else if(c===quote)quote='';continue;}
      if(c==='/'&&n==='*'){comment=true;i++;continue;}
      if(c==='\\'){i++;continue;}if(c==='"'||c==="'"){quote=c;continue;}
      if(c==='('){paren++;continue;}if(c===')'){paren--;continue;}
      if(c==='['){bracket++;continue;}if(c===']'){bracket--;continue;}
      if(!paren&&!bracket)fn(c,i);
    }
  }
  function split(s,delimiter){var a=[],p=0;scan(s,function(c,i){if(c===delimiter){a.push(s.slice(p,i));p=i+1;}});a.push(s.slice(p));return a;}
  function expand(sel){var out=split(sel,','),result=[],steps=0;
    while(out.length){if(++steps>150)return null;var part=out.shift(),m=part.match(/:is\(([^()]*)\)/);
      if(!m){if(part.indexOf(':is(')>=0)return null;result.push(part);continue;}
      var options=split(m[1],',');if(options.length>12)return null;
      for(var i=0;i<options.length;i++){var o=options[i].trim();if(!/^[.#a-zA-Z0-9_\-\s]+$/.test(o))return null;out.push(part.slice(0,m.index)+o+part.slice(m.index+m[0].length));}
    }return result.join(',');
  }
  function relationSelector(sel){var out=sel,limit=0;
    while(out.indexOf(':has(')>=0&&++limit<25){
      var p=out.indexOf(':has('),j=p+5,depth=1;for(;j<out.length&&depth;j++){if(out[j]==='(')depth++;else if(out[j]===')')depth--;}
      if(depth)return null;var expr=out.slice(p+5,j-1).trim(),idx=-1;
      for(var k=0;k<relations.length;k++)if(relations[k][0]===expr){idx=k;break;}
      if(idx<0)return null;relationUsed[idx]=true;out=out.slice(0,p)+'[data-epic-tv-rel-'+idx+']'+out.slice(j);
    }return out.indexOf(':has(')>=0?null:out;
  }
  function viewportUnits(v){if(cap.dvh)return v; // quotes and escaped tokens are left alone
    return v.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\([^)]*\)|\/\*[\s\S]*?\*\/)|(-?(?:\d*\.)?\d+)(?:d|s|l)v([hw])\b/gi,function(m,quoted,num,axis){return quoted||num+'v'+axis.toLowerCase();});
  }
  function insetParts(v){var parts=[],p=0;scan(v,function(c,i){if(/\s/.test(c)){if(i>p)parts.push(v.slice(p,i));p=i+1;}});if(p<v.length)parts.push(v.slice(p));return parts.filter(Boolean);}
  function decls(body){var parts=split(body,';'),explicitHeight=false;
    for(var i=0;i<parts.length;i++){if(/^\s*height\s*:\s*(?!auto\s*(?:!important)?\s*$)\S/i.test(parts[i]))explicitHeight=true;}
    return parts.map(function(raw){
      var m=raw.match(/^(\s*(?:\/\*[\s\S]*?\*\/\s*)*)([\w-]+)\s*:\s*([\s\S]*)$/);if(!m)return raw;
      var p=m[2].toLowerCase(),v=viewportUnits(m[3]),original=m[1]+m[2]+':'+v,important=/\s*!important\s*$/i.test(v)?' !important':'',plain=v.replace(/\s*!important\s*$/i,'').trim();
      if(!cap.inset&&p==='inset'){var a=insetParts(plain);if(a.length>=1&&a.length<=4){var sides=[a[0],a[1]||a[0],a[2]||a[0],a[3]||a[1]||a[0]];return m[1]+['top','right','bottom','left'].map(function(n,j){return n+':'+sides[j]+important;}).join(';')+';'+original;}}
      if(!cap.ratio&&p==='aspect-ratio'){
        var r=plain.match(/^(\d+(?:\.\d+)?)\s*(?:\/\s*(\d+(?:\.\d+)?))?$/),num=r?Number(r[1])/Number(r[2]||1):0;
        if(!isFinite(num)||num<=0)num=0;
        return original+';--epic-tv-ratio:'+num+important+(num&&!explicitHeight?';height:var(--epic-tv-h, auto)'+important:'');
      }
      return original;
    }).join(';');
  }
  // Process only inline style text, keeping each original rule in its original cascade order.
  // Unknown complex selectors/at-rules are left untouched; no external style fetching.
  function rewrite(text,depth){
    if(depth>8)return text;var out='',last=0,start=0,level=0,head='';
    scan(text,function(c,i){
      if(c===';'&&level===0){out+=text.slice(last,i+1);last=i+1;}
      if(c==='{'){if(level++===0){start=i;head=text.slice(last,i);}return;}
      if(c==='}'&&level>0&&--level===0){
        var raw=head,clean=raw.replace(/\/\*[\s\S]*?\*\//g,'').trim(),body=text.slice(start+1,i),h=raw;
        if(/^@(media|supports|layer|container|document)\b/i.test(clean))body=rewrite(body,depth+1);
        else if(clean.charAt(0)!=='@'&&clean){
          if(!cap.is&&clean.indexOf(':is(')>=0){var expanded=expand(clean);if(expanded)h=expanded;}
          if(!cap.has&&h.indexOf(':has(')>=0){var translated=relationSelector(h);if(translated)h=translated;else h=raw;}
          body=decls(body);
        }
        out+=h+'{'+body+'}';last=i+1;
      }
    });
    return out+text.slice(last);
  }
  var styles=new WeakMap(),sized=new Map(),resized=new Set(),resizeObs=null,pending=false,styleDirty=true,relDirty=true,ratioDirty=true,changeObs=null,scheduled=0,geometryObserved=false,queuedDelay=0;
  // Single local style; resize is event-driven. Zoom only the virtual rail's own coordinate system.
  var tvThemeCSS="/* Own TV-only styling. No media elements or media configuration are modified. */\n@media (min-width:1000px){\nhtml.tele #barra-tele{box-sizing:border-box!important;width:var(--epic-tv-bar,66.6667vw)!important;max-width:calc(100vw - 64px)!important;padding:calc(12px * var(--epic-tv-scale,1)) calc(18px * var(--epic-tv-scale,1))!important;background:rgba(20,25,36,.94)!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}\nhtml.tele #barra-tele .bt{font-size:calc(22px * var(--epic-tv-scale,1))!important;line-height:1.2!important;min-width:0!important;padding:4px 0!important;gap:4px!important}\nhtml.tele #barra-tele .bt svg{width:calc(46px * var(--epic-tv-scale,1))!important;height:calc(46px * var(--epic-tv-scale,1))!important}\nhtml.tele:not(.grande):not(.con-juego) body{padding-bottom:calc(154px * var(--epic-tv-scale,1) + var(--abajo,0px))!important}\nhtml.tele #vista-inicio > .rueda:not(.abierta),html.tele #pn-cuerpo > .rueda:not(.abierta),html.tele #vista-canales > .rueda:not(.abierta),html.tele #vista-buscar > .rueda:not(.abierta),html.tele #vista-inicio > a.hueco,html.tele #pn-cuerpo > a.hueco,html.tele #vista-canales > a.hueco,html.tele #vista-buscar > a.hueco{display:none!important}\nhtml.tele #tira-envivo > .rueda:not(.abierta),html.tele #tira-envivo > a.hueco,html.tele #vista-vivo > .rueda:not(.abierta),html.tele #vista-vivo > a.hueco{display:none!important}\nhtml.tele .pn-carril:not(.pn-sinfin){padding-top:6px;padding-bottom:6px}\nhtml.tele .pn-carril:not(.pn-sinfin) > .pn-carta,html.tele .pn-carril:not(.pn-sinfin) > .pn-top{width:calc(220px * var(--epic-tv-scale,1))!important;flex:0 0 calc(220px * var(--epic-tv-scale,1))!important;padding:0!important;margin-right:12px!important}\nhtml.tele .pn-carril:not(.pn-sinfin) > .pn-carta .pn-cover,html.tele .pn-carril:not(.pn-sinfin) > .pn-top .pn-cover{width:calc(220px * var(--epic-tv-scale,1))!important;height:calc(330px * var(--epic-tv-scale,1))!important;box-sizing:border-box!important}\nhtml.tele .pn-carril:not(.pn-sinfin) .pn-n,html.tele .pn-rejilla .pn-n,html.tele .peli .n{font-size:calc(18px * var(--epic-tv-scale,1))!important;line-height:1.25!important}\nhtml.tele .pn-carril:not(.pn-sinfin) .pn-a,html.tele .pn-rejilla .pn-a,html.tele .peli .a{font-size:calc(15px * var(--epic-tv-scale,1))!important}\nhtml.tele .pn-carril:not(.pn-sinfin) > .pn-top{display:flex!important;flex-direction:column!important;align-items:flex-start!important;justify-content:flex-start!important}\nhtml.tele .pn-carril:not(.pn-sinfin) > .pn-top .pn-num{width:100%!important;height:calc(70px * var(--epic-tv-scale,1))!important;font-size:calc(72px * var(--epic-tv-scale,1))!important;line-height:.9!important;margin:0 0 6px!important;padding-left:4px!important;align-items:end!important}\nhtml.tele .pn-carril:not(.pn-sinfin) > .pn-top .pn-num .a{-webkit-text-stroke-width:2.5px!important}\nhtml.tele .pn-carril:not(.pn-sinfin) > .pn-top .pn-n{width:100%!important}\nhtml.tele .pn-carril:not(.pn-sinfin) .pn-rayita{width:calc(100% - 24px)!important}\nhtml.tele .pn-rejilla,html.tele .peli-rejilla{grid-template-columns:repeat(auto-fill,minmax(calc(220px * var(--epic-tv-scale,1)),1fr))!important;gap:16px!important;padding-top:6px}\nhtml.tele .pn-rejilla .pn-carta,html.tele .peli-rejilla .peli{width:100%!important;min-width:0!important}\nhtml.tele .pn-rejilla .pn-cover,html.tele .peli-rejilla .peli img{width:100%!important;height:var(--epic-tv-h,auto)!important;aspect-ratio:2/3;--epic-tv-ratio:0.6666667}\nhtml.tele .peli-carril .peli{width:calc(220px * var(--epic-tv-scale,1))!important;margin-right:12px!important}\nhtml.tele .peli-carril .peli img{width:100%!important;height:calc(330px * var(--epic-tv-scale,1))!important;object-fit:cover}\nhtml.tele .pn-cap .foto{width:calc(250px * var(--epic-tv-scale,1))!important}\nhtml.tele #vista-inicio .fila-inicio .canal-ficha,html.tele #vista-canales .fila-inicio .canal-ficha,html.tele #vista-buscar .fila-inicio .canal-ficha{width:calc(300px * var(--epic-tv-scale,1))!important;flex:0 0 calc(300px * var(--epic-tv-scale,1))!important;margin-right:12px!important}\nhtml.tele #vista-inicio .rejilla-canales{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:18px!important}\nhtml.tele #vista-canales .rejilla-canales,html.tele #vista-buscar .rejilla-canales{grid-template-columns:repeat(auto-fill,minmax(calc(420px * var(--epic-tv-scale,1)),1fr))!important;gap:18px!important}\nhtml.tele #heroe-botones .hb,html.tele .hc-botones .hb{height:calc(52px * var(--epic-tv-scale,1))!important;font-size:calc(19px * var(--epic-tv-scale,1))!important;padding:0 calc(27px * var(--epic-tv-scale,1))!important}\nhtml.tele .pn-cbotones button{height:calc(45px * var(--epic-tv-scale,1))!important;font-size:calc(17px * var(--epic-tv-scale,1))!important;padding:0 calc(20px * var(--epic-tv-scale,1))!important}\nhtml.tele .pn-acciones .boton{min-height:calc(46px * var(--epic-tv-scale,1))!important;font-size:calc(17px * var(--epic-tv-scale,1))!important}\nhtml.tele #heroe-botones .hb svg,html.tele .hc-botones .hb svg,html.tele .pn-cbotones button svg{width:calc(23px * var(--epic-tv-scale,1))!important;height:calc(23px * var(--epic-tv-scale,1))!important}\nhtml.tele #bienvenida > *{animation-duration:0.01ms!important;animation-delay:0ms!important}\nhtml.tele #vista-canales .canal-logo,html.tele #vista-buscar .canal-logo,html.tele #vista-inicio .canal-logo{aspect-ratio:2/1;--epic-tv-ratio:2;height:var(--epic-tv-h,auto)!important}\nhtml.tele #vista-canales .canal-nombre,html.tele #vista-inicio .canal-nombre,html.tele #vista-buscar .canal-nombre{font-size:calc(19px * var(--epic-tv-scale,1))!important;line-height:1.25!important}\nhtml.tele #vista-vivo .tarjeta.tt,html.tele #vista-inicio .tarjeta.tt,html.tele #vista-buscar .tarjeta.tt,html.tele #tira-envivo .tarjeta.tt{width:calc(340px * var(--epic-tv-scale,1))!important;flex:0 0 calc(340px * var(--epic-tv-scale,1))!important}\nhtml.tele #vista-vivo .tt-img,html.tele #vista-inicio .tt-img,html.tele #vista-buscar .tt-img,html.tele #tira-envivo .tt-img{width:100%!important;height:calc(176px * var(--epic-tv-scale,1))!important}\nhtml.tele #vista-vivo .tt-nombre,html.tele #vista-inicio .tt-nombre,html.tele #vista-buscar .tt-nombre,html.tele #tira-envivo .tt-nombre{font-size:calc(19px * var(--epic-tv-scale,1))!important;line-height:1.25!important}\nhtml.tele #vista-vivo .tt-estado,html.tele #vista-inicio .tt-estado,html.tele #vista-buscar .tt-estado,html.tele #tira-envivo .tt-estado,html.tele #vista-vivo .tt-realce,html.tele #vista-inicio .tt-realce,html.tele #vista-buscar .tt-realce{font-size:calc(15px * var(--epic-tv-scale,1))!important}\nhtml.tele #vista-vivo .tarjeta:not(.tt) .partido,html.tele #vista-buscar .tarjeta:not(.tt) .partido{font-size:calc(20px * var(--epic-tv-scale,1))!important}\nhtml.tele #vista-vivo .tarjeta:not(.tt),html.tele #vista-buscar .tarjeta:not(.tt){padding:calc(13px * var(--epic-tv-scale,1)) calc(16px * var(--epic-tv-scale,1))!important}\nhtml.tele #vista-perfil .perfil-fila{font-size:calc(19px * var(--epic-tv-scale,1))!important;min-height:calc(62px * var(--epic-tv-scale,1))!important}\nhtml.tele #vista-perfil .titulo-fila{font-size:calc(20px * var(--epic-tv-scale,1))!important}\nhtml.tele #vista-perfil .sub-fila,html.tele #vista-perfil .perfil-seccion{font-size:calc(16px * var(--epic-tv-scale,1))!important}\nhtml.tele #vista-perfil .dibujo-fila{width:calc(28px * var(--epic-tv-scale,1))!important;height:calc(28px * var(--epic-tv-scale,1))!important}\nhtml.tele #consulta{font-size:calc(21px * var(--epic-tv-scale,1))!important}\nhtml.tele .carril-tele,html.tele .peli-carril,html.tele .rejilla-canales{padding-top:6px;padding-bottom:6px}\nhtml.tele[data-epic-virtual=\"yes\"] .pn-sinfin{zoom:var(--epic-tv-virtual-zoom,1);box-sizing:border-box!important;width:100%!important;gap:0!important;padding:6px 18px!important;scroll-padding:0 18px!important;min-height:236px!important}\nhtml.tele[data-epic-virtual=\"yes\"] .pn-sinfin > .pn-carta{width:120px!important;flex:0 0 120px!important;padding:0!important;margin:0 10px 0 0!important}\nhtml.tele[data-epic-virtual=\"yes\"] .pn-sinfin > .pn-carta .pn-cover{width:120px!important;height:180px!important}\nhtml.tele[data-epic-virtual=\"yes\"] .pn-sinfin > .pn-carta .pn-n{font-size:13px!important}\nhtml.tele[data-epic-virtual=\"yes\"] .pn-sinfin > .pn-carta .pn-a{font-size:11px!important}\nhtml.tele[data-epic-virtual=\"yes\"] .pn-sinfin > .pn-hueco{margin:0 10px 0 0!important}\nhtml.tele [data-epic-focus]{outline:3px solid #d6ff4c!important;outline-offset:2px!important}\nhtml.tele [data-epic-focus].pn-carta,html.tele [data-epic-focus].pn-top,html.tele [data-epic-focus].canal-ficha,html.tele [data-epic-focus].tarjeta.tt{outline-offset:1px!important}\nhtml.tele [data-epic-focus].pn-carta .pn-cover,html.tele [data-epic-focus].pn-top .pn-cover,html.tele [data-epic-focus].canal-ficha .canal-logo,html.tele [data-epic-focus].tarjeta.tt .tt-img{outline:2px solid #d6ff4c!important;outline-offset:-2px!important}\n}\n";
  // Only fixed-size static cover paint, not the card, virtual rail or player.
  if(cap.paint&&cap.has&&cap.ratio)tvThemeCSS+='\n@media (min-width:1000px){html.tele .pn-carril:not(.pn-sinfin) > .pn-carta:not(:focus-within) .pn-cover:has(> img):not(:has(video,audio,iframe,canvas,object,embed,button,input,[contenteditable])),html.tele .pn-carril:not(.pn-sinfin) > .pn-top:not(:focus-within) .pn-cover:has(> img):not(:has(video,audio,iframe,canvas,object,embed,button,input,[contenteditable])){content-visibility:auto}}';
  var layoutW=0,layoutH=0,layoutProfile='',themeResize=0,virtualZoom=css('zoom','1.5');
  var resource='auto';function readResource(){var v=w.__epicTVResource009;if(v==='lean'||v==='standard')resource=v;}readResource();
  var profiles=['auto','compact','balanced','large'],profileKey='__epic_own_ui_profile_v008',manualProfile='auto',modelKnown=profiles.indexOf(w.__epicTVProfile008)>0,modelProfile=modelKnown?w.__epicTVProfile008:'balanced';
  try{var savedProfile=localStorage.getItem(profileKey);if(profiles.indexOf(savedProfile)>=0)manualProfile=savedProfile;}catch(e){}
  function currentProfile(){return manualProfile==='auto'?modelProfile:manualProfile;}
  function profileName(p){return {auto:'Automático',compact:'Compacto',balanced:'Equilibrado',large:'Amplio'}[p];}
  function tvSize(){
    var dw=w.innerWidth,dh=w.innerHeight,profile=currentProfile();if(dw===layoutW&&dh===layoutH&&profile===layoutProfile)return false;
    var root=d.documentElement;if(!root)return false;layoutW=dw;layoutH=dh;layoutProfile=profile;
    var factor=profile==='compact'?.92:profile==='large'?1.10:1;
    var scale=Math.round(Math.max(.76,Math.min(2.2,Math.max(.84,Math.min(2,dw/1920,dh/1080))*factor))*1000)/1000;
    root.style.setProperty('--epic-tv-scale',String(scale));
    root.style.setProperty('--epic-tv-bar',profile==='compact'?'62vw':profile==='large'?'72vw':'66.6667vw');
    root.style.setProperty('--epic-tv-virtual-zoom',String(Math.round(scale*220/120*1000)/1000));
    if(virtualZoom)root.setAttribute('data-epic-virtual','yes');return true;
  }
  function refreshProfile(){readResource();var p=w.__epicTVProfile008;if(profiles.indexOf(p)>0){modelKnown=true;modelProfile=p;}if(tvSize()){ratioDirty=relDirty=true;queue();}}
  function changeProfile(){
    manualProfile=profiles[(profiles.indexOf(manualProfile)+1)%profiles.length];
    try{localStorage.setItem(profileKey,manualProfile);}catch(e){}
    if(tvSize()){ratioDirty=relDirty=true;queue();}
  }
  function installTVTheme(){
    if(!d.head||d.getElementById('epic-tv-lite-ui-009'))return;
    try{tvSize();var st=d.createElement('style');st.id='epic-tv-lite-ui-009';st.textContent=tvThemeCSS;
      styles.set(st,tvThemeCSS);d.head.appendChild(st);
    }catch(e){note('UI TV no instalada');}
  }
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',installTVTheme,{once:true});else installTVTheme();
  w.addEventListener('resize',function(){clearTimeout(themeResize);themeResize=setTimeout(function(){if(!dead&&!paused){tvSize();ratioDirty=relDirty=true;queue();}},50);});
  // Playback is an observational state, not permission to change the site player.
  // Only a native fullscreen subtree makes outside catalogue geometry safe to defer.
  // CSS fullscreen / preview: keep compatibility active, with cheaper incremental work.
  var mode='inicio',ready=false,scope=null,deferredLayout=false,mediaActive=null;
  function active(v){return v&&v.tagName==='VIDEO'&&v.isConnected&&!v.paused&&!v.ended&&v.videoWidth>0;}
  function findActive(root){if(active(root))return root;var vs=root.getElementsByTagName?root.getElementsByTagName('video'):[];for(var i=0;i<vs.length&&i<30;i++)if(active(vs[i]))return vs[i];return null;}
  function syncMode(hint){if(dead||paused)return;
    var root=d.fullscreenElement||d.webkitFullscreenElement||null;
    if(root&&!root.isConnected)root=null;
    var v=root?findActive(root):active(hint)?hint:active(mediaActive)?mediaActive:findActive(d);
    var next=v&&root&&root!==d.documentElement&&root!==d.body?root:null;
    var name=!ready?'inicio':v?'reproducción':'navegación';
    if(mode!==name||scope!==next)bump('modeSwitches');
    if(scope&&scope!==next&&deferredLayout){deferredLayout=false;ratioDirty=true;queue();}
    mode=name;scope=next;mediaActive=changeObs?v:null; // no retained video if no mutation observer
  }
  function outside(n){return !!(scope&&n&&n!==scope&&!scope.contains(n)&&!(n.contains&&n.contains(scope)));}
  function deferTree(n,removed){
    // No deferred node queue: only one dirty bit; remove detached references now.
    deferredLayout=true;bump('deferred');
    if(removed){
      function prune(x){if(!x.isConnected&&sized.has(x)){sized.delete(x);resized.delete(x);if(resizeObs)resizeObs.unobserve(x);x.style.removeProperty('--epic-tv-h');bump('pruned');}}
      prune(n);if(n.childElementCount)sized.forEach(function(value,x){if(n.contains(x))prune(x);});
      // Pending detached nodes may not yet be in sized.
      if(n.childElementCount)resized.forEach(function(x){if(!x.isConnected&&n.contains(x))resized.delete(x);});
      else if(!n.isConnected)resized.delete(n);
      stat.ratios=sized.size;
    }
  }
  function updateStyles(){var ss=all('style');for(var i=0;i<ss.length&&i<32;i++){var n=ss[i],t=n.textContent;if(!t||t.length>1200000||styles.get(n)===t)continue;
      try{var v=rewrite(t,0);styles.set(n,v);if(v!==t){n.textContent=v;bump('styles');ratioDirty=relDirty=true;}}catch(e){styles.set(n,t);note('CSS no adaptado');}
    }}
  function related(n,expr){if(expr.indexOf('> ')===0){for(var c=n.firstElementChild;c;c=c.nextElementSibling)if(matches(c,expr.slice(2)))return true;return false;}
    if(expr.indexOf('+ ')===0)return matches(n.nextElementSibling,expr.slice(2));try{return !!n.querySelector(expr);}catch(e){return false;}}
  function updateRelations(){bump('relationRuns');var changes=[];Object.keys(relationUsed).forEach(function(idx){var r=relations[idx],attr='data-epic-tv-rel-'+idx,ns=all(r[1]);for(var i=0;i<ns.length&&i<MAX;i++){var n=ns[i],on=related(n,r[0]);if(on!==n.hasAttribute(attr))changes.push([n,attr,on]);}});if(changes.length){ratioDirty=true;changes.forEach(function(c){if(c[2])c[0].setAttribute(c[1],'');else c[0].removeAttribute(c[1]);});}}
  function updateRatios(full){var nodes=full?all(ratioSel):Array.from(resized),changes=[],seen=full?new Set():null,n,r,width,height,old;
    if(full){if(!scope)deferredLayout=false;bump('fullRatios');for(var j=0;j<nodes.length&&j<MAX;j++)seen.add(nodes[j]);sized.forEach(function(value,node){if(!node.isConnected||!seen.has(node)){changes.push([node,null]);sized.delete(node);if(resizeObs)resizeObs.unobserve(node);}});}resized.clear();
    for(var i=0;i<nodes.length&&i<MAX;i++){n=nodes[i];if(seen)seen.add(n);old=sized.get(n);if(!n.isConnected||!matches(n,ratioSel)){if(old){changes.push([n,null]);sized.delete(n);if(resizeObs)resizeObs.unobserve(n);}continue;}
      bump('ratioReads');r=parseFloat(getComputedStyle(n).getPropertyValue('--epic-tv-ratio'));width=n.offsetWidth;
      if(r>0){if(!old&&sized.size>=MAX){if(!full){ratioDirty=true;queue();}continue;}height=width>0?Math.round(width/r*100)/100:null;if(!old||old.h!==height){changes.push([n,height]);}if(!old&&resizeObs&&geometryObserved)resizeObs.observe(n);sized.set(n,{h:height,w:width});}
      else if(old){changes.push([n,null]);sized.delete(n);if(resizeObs)resizeObs.unobserve(n);}
    }
    changes.forEach(function(x){if(x[1]===null)x[0].style.removeProperty('--epic-tv-h');else x[0].style.setProperty('--epic-tv-h',x[1]+'px');});stat.ratios=sized.size;
  }
  function run(){pending=false;if(dead||paused||d.hidden)return;bump('layoutRuns');
    if(styleDirty){styleDirty=false;updateStyles();}
    if(relDirty){relDirty=false;if(!cap.has)updateRelations();}
    if(ratioDirty||resized.size){var full=ratioDirty;ratioDirty=false;if(!cap.ratio)updateRatios(full);}
  }
  function queue(){if(dead||paused||d.hidden)return;var delay=resource==='lean'&&!styleDirty&&!relDirty&&!ratioDirty&&mode==='navegación'?125:100;if(pending){if(queuedDelay<=delay)return;clearTimeout(scheduled);}pending=true;queuedDelay=delay;scheduled=setTimeout(run,delay);}
  function elementMatchesOrHas(n,sel){return !!(n&&n.nodeType===1&&(matches(n,sel)||(n.childElementCount&&n.querySelector&&n.querySelector(sel))));}
  // Small ratio-only mutations do not require reading every card again.
  // Removed subtrees may no longer match an ancestor-dependent selector.
  function enqueueRatioTree(n,removed){
    if(cap.ratio)return false;var found=false,nodes=n.childElementCount?all(ratioSel,n):[];
    if(nodes.length>MAX){ratioDirty=true;return true;}
    function add(x){if(resized.size>=MAX&&!resized.has(x)){ratioDirty=true;return;}resized.add(x);found=true;}
    if(matches(n,ratioSel)||sized.has(n))add(n);
    for(var i=0;i<nodes.length;i++)add(nodes[i]);
    if(removed&&n.childElementCount)sized.forEach(function(value,x){if(n.contains(x))add(x);});
    return found||ratioDirty;
  }
  var relationClasses=new Set((relationWatch.match(/\.[a-zA-Z0-9_-]+/g)||[]).map(function(x){return x.slice(1);}));
  function relationClassChanged(a){if(a.attributeName!=='class')return false;
    var old=(a.oldValue||'').split(/\s+/),now=(a.target.getAttribute('class')||'').split(/\s+/);
    return old.some(function(c){return relationClasses.has(c)&&now.indexOf(c)<0;})||now.some(function(c){return relationClasses.has(c)&&old.indexOf(c)<0;});
  }
  function enqueueAncestors(n){var found=false;for(var p=n&&n.parentElement;p&&p!==d.body&&p!==d.documentElement;p=p.parentElement){if(matches(p,ratioSel)||sized.has(p)){if(resized.size<MAX)resized.add(p);else ratioDirty=true;found=true;}}return found;}
  function trackMutations(records){if(!geometryObserved||dead||paused||d.hidden)return;bump('mutationBatches');stat.mutationRecords=Math.min(1000000,stat.mutationRecords+records.length);var hit=false,examined=0;if(visualFocus&&!visualFocus.isConnected){visualFocus=null;markRing(null);}if(readingVideo&&!readingVideo.isConnected){videoEvidence(readingVideo,'retirado');resetSample();}if(scope&&!scope.isConnected||mediaActive&&!mediaActive.isConnected){if(mediaActive&&!mediaActive.isConnected)videoEvidence(mediaActive,'retirado');syncMode();}
    // Text/timer/score updates do not alter our selector relations or ratio geometry.
    // No closest('html') and no document-wide query on an unrelated text change.
    for(var i=0;i<records.length;i++){var a=records[i],t=a.target;
      if(i>=1000){styleDirty=relDirty=ratioDirty=true;hit=true;break;}
      if(a.type==='characterData'&&!matches(t.parentElement,'style'))continue;
      if(matches(t,'style')||a.type==='characterData'&&matches(t.parentElement,'style')){var st=matches(t,'style')?t:t.parentElement;if(styles.get(st)!==st.textContent){styleDirty=true;hit=true;}continue;}
      if(a.type==='characterData')continue;
      if(a.type==='attributes'){
        if(a.oldValue===t.getAttribute(a.attributeName))continue;
        if(t===d.documentElement||t===d.body||a.attributeName==='id'&&(['caja','tira-envivo'].indexOf(a.oldValue)>=0||matches(t,'#caja,#tira-envivo'))){relDirty=ratioDirty=true;hit=true;continue;}
        // Class/hidden changes in a card can affect its dimensions but need not rescan the entire catalogue.
        // A relation change still uses the original full pass: selector dependencies must not be missed.
        var relationChange=relationClassChanged(a)||a.attributeName==='hidden'&&(elementMatchesOrHas(t,relationWatch)||closest(t,relSel)||matches(t,'#caja,#tira-envivo'))||a.attributeName==='id'&&elementMatchesOrHas(t,relationWatch);
        if(relationChange){relDirty=ratioDirty=true;hit=true;continue;}
        if(!cap.ratio&&(elementMatchesOrHas(t,ratioSel)||sized.has(t)||a.attributeName==='class'&&a.oldValue&&a.oldValue.split(/\s+/).some(function(c){return watchedClasses.has(c);}))){if(scope&&outside(t)){deferredLayout=true;bump('deferred');}else if(enqueueRatioTree(t,true))hit=true;}
        if(!cap.ratio&&enqueueAncestors(t))hit=true;
      }else{
        var lists=[a.addedNodes,a.removedNodes];
        if((examined+=a.addedNodes.length+a.removedNodes.length)>1500){styleDirty=relDirty=ratioDirty=true;hit=true;break;}
        for(var l=0;l<2;l++)for(var j=0;j<lists[l].length;j++){var n=lists[l][j];if(n.nodeType!==1)continue;
          if(elementMatchesOrHas(n,'style')){styleDirty=true;hit=true;}
          if(elementMatchesOrHas(n,relationWatch)||closest(t,relSel)||closest(t,'.tapa')&&elementMatchesOrHas(n,'button')){relDirty=ratioDirty=true;hit=true;}
          else if(scope&&outside(t)&&outside(n)){
            // Only ratio-only tree changes are deferred; style/relations, input and
            // all work inside the player stay live. Unknown/global changes stay safe.
            if(!cap.ratio&&(elementMatchesOrHas(n,ratioSel)||sized.has(n)||l===1&&n.childElementCount))deferTree(n,l===1);
          }else if(enqueueRatioTree(n,l===1))hit=true;
        }
      }
    }if(hit)queue();
  }
  function suspendGeometry(){
    clearTimeout(scheduled);pending=false;resized.clear();
    if(!geometryObserved)return;geometryObserved=false;bump('geometrySuspends');
    if(changeObs)changeObs.disconnect();if(resizeObs)resizeObs.disconnect();
  }
  function resumeGeometry(){
    if(geometryObserved||dead||paused||d.hidden||!changeObs&&!resizeObs)return;
    geometryObserved=true;bump('geometryResumes');
    if(changeObs)changeObs.observe(d,{childList:true,subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['class','hidden','id'],characterData:true});
    if(resizeObs)sized.forEach(function(value,n){if(n.isConnected)resizeObs.observe(n);});
    if(visualFocus&&!visualFocus.isConnected){visualFocus=null;markRing(null);}
    styleDirty=relDirty=ratioDirty=true;
  }
  if(!cap.ratio||!cap.is||!cap.has||!cap.dvh||!cap.inset){
    if(!cap.ratio&&typeof ResizeObserver==='function')resizeObs=new ResizeObserver(function(es){if(!geometryObserved||dead||paused||d.hidden||ratioDirty)return;for(var i=0;i<es.length;i++){var n=es[i].target,old=sized.get(n);if(old&&outside(n)){deferredLayout=true;bump('deferred');continue;}if(old&&!resized.has(n)&&resized.size<MAX&&n.offsetWidth!==old.w)resized.add(n);}if(resized.size)queue();});
    if(typeof MutationObserver==='function')changeObs=new MutationObserver(trackMutations);
    resumeGeometry();
    d.addEventListener('DOMContentLoaded',function(){styleDirty=relDirty=ratioDirty=true;clearTimeout(scheduled);run();});
    d.addEventListener('visibilitychange',function(){if(d.hidden)suspendGeometry();else{resumeGeometry();syncMode();styleDirty=ratioDirty=relDirty=true;queue();}});queue();
  }
  d.addEventListener('DOMContentLoaded',function(){ready=true;syncMode();});
  if(d.readyState!=='loading'){ready=true;syncMode();}
  ['fullscreenchange','webkitfullscreenchange'].forEach(function(k){d.addEventListener(k,function(){syncMode();});});
  ['playing','pause','ended','emptied','loadedmetadata'].forEach(function(k){d.addEventListener(k,function(e){if(e.target&&e.target.tagName==='VIDEO')syncMode(e.target);},true);});
  // Observe trusted input in capture, before page listeners can stop propagation.
  // Respect preventDefault, native actions and protected forms/players. Fallback only
  // after dispatch when no native/site action was observed. Never synthesize authorization.
  var edit='input,textarea,select,form,[contenteditable="true"],[role="textbox"],[role="slider"],iframe';
  var mediaControl='video,audio,.rep-barra';
  var action='button:not([disabled]),a[href],[role="button"],[tabindex]:not([tabindex="-1"]),.canal-ficha,.tarjeta,.peli,[onclick]';
  var guarded='.velo.centro.bloqueo,[data-epic-compat-report],dialog[open],[aria-modal="true"]:not(.pn-ficha)';
  var pointer=null,drag=null,dragClick=0,dragTarget=null,dragTimer=0,clickSerial=0,keyPending=null,keyTimer=0,wheelPending=null,wheelTimer=0,lastArrow=0,arrowTimer=0,lastWheelAt=0,lastWheelType='',visualFocus=null,ring=null,keysMode=false;
  function protectedNode(n){return !!closest(n,edit+','+mediaControl+','+guarded);}
  function authGuard(n){return !!closest(n,edit+','+guarded)||!!d.querySelector('[data-epic-compat-report]');}
  function visible(n,r){if(!n||!n.isConnected||n.disabled||n.getAttribute('aria-disabled')==='true'||closest(n,'[hidden],[inert]'))return false;var s=getComputedStyle(n);r=r||n.getBoundingClientRect();return s.visibility!=='hidden'&&s.display!=='none'&&s.pointerEvents!=='none'&&r.width>1&&r.height>1;}
  function hit(){if(!pointer||Date.now()-pointer.t>30000)return null;return d.elementFromPoint(pointer.x,pointer.y);}
  function markRing(n){if(ring===n)return;if(ring)ring.removeAttribute('data-epic-focus');ring=n||null;if(ring)ring.setAttribute('data-epic-focus','');}
  function point(e){if(e.isTrusted&&typeof e.clientX==='number'&&typeof e.clientY==='number'){if(pointer&&(Math.abs(pointer.x-e.clientX)+Math.abs(pointer.y-e.clientY)>4)){visualFocus=null;keysMode=false;markRing(null);}pointer={x:e.clientX,y:e.clientY,t:Date.now()};}}
  function activeGuard(n){return protectedNode(n)||authGuard(d.activeElement);}
  function scrollTarget(n,dx,dy){var root=d.scrollingElement||d.documentElement;
    for(var p=n&&n.nodeType===1?n:n&&n.parentElement;p&&p!==root&&p!==d.body;p=p.parentElement){
      if(protectedNode(p))return null;var s=getComputedStyle(p);if(s.touchAction==='none')return null;
      if(dy&&/auto|scroll/.test(s.overflowY)&&p.scrollHeight>p.clientHeight+1&&(dy>0?p.scrollTop<p.scrollHeight-p.clientHeight-1:p.scrollTop>0))return p;
      if(dx&&/auto|scroll/.test(s.overflowX)&&p.scrollWidth>p.clientWidth+1&&(dx>0?p.scrollLeft<p.scrollWidth-p.clientWidth-1:p.scrollLeft>0))return p;
    }
    if(!root)return null;var rs=getComputedStyle(root),bs=d.body&&getComputedStyle(d.body);
    if(dy&&!/hidden|clip/.test(rs.overflowY)&&!(bs&&/hidden|clip/.test(bs.overflowY))&&root.scrollHeight>root.clientHeight+1&&(dy>0?root.scrollTop<root.scrollHeight-root.clientHeight-1:root.scrollTop>0))return root;
    if(dx&&!/hidden|clip/.test(rs.overflowX)&&!(bs&&/hidden|clip/.test(bs.overflowX))&&root.scrollWidth>root.clientWidth+1&&(dx>0?root.scrollLeft<root.scrollWidth-root.clientWidth-1:root.scrollLeft>0))return root;
    return null;
  }
  function moveElement(t,dx,dy){if(!t||!t.isConnected)return false;var x=t.scrollLeft,y=t.scrollTop;if(dx)t.scrollLeft=x+dx;if(dy)t.scrollTop=y+dy;return x!==t.scrollLeft||y!==t.scrollTop;}
  function moveScroll(n,dx,dy){return moveElement(scrollTarget(n,dx,dy),dx,dy);}
  function wheel(e){if(!e.isTrusted)return;var now=Date.now();if(e.type!==lastWheelType&&now-lastWheelAt<24)return;lastWheelAt=now;lastWheelType=e.type;bump('rawWheels');point(e);keysMode=false;markRing(null);if(dead||paused||d.hidden||e.defaultPrevented||activeGuard(e.target)||e.ctrlKey||e.altKey||e.metaKey)return;
    var dx=e.deltaX||0,dy=e.deltaY||0;if(!dy&&!dx&&e.wheelDelta)dy=-e.wheelDelta;
    var unit=e.deltaMode===1?32:e.deltaMode===2?Math.max(innerHeight*0.8,100):1;
    dx=Math.max(-innerWidth,Math.min(innerWidth,dx*unit));dy=Math.max(-innerHeight,Math.min(innerHeight,dy*unit));
    if(!dx&&!dy)return;
    // Keep at most 12 wheel events from one target; wait for native scroll to settle.
    // If any native movement is observed, do not add fallback movement.
    var p=wheelPending,t=p&&e.target===p.target&&p.node.isConnected?p.node:scrollTarget(e.target,dx,dy);if(!t)return;
    if(p){if(p.node===t&&p.items.length<12){p.items.push([e,dx,dy]);bump('wheelMerged');}return;}
    p={node:t,target:e.target,x:t.scrollLeft,y:t.scrollTop,items:[[e,dx,dy]]};wheelPending=p;
    wheelTimer=setTimeout(function(){wheelPending=null;if(dead||paused||d.hidden||authGuard(d.activeElement)||!p.node.isConnected)return;
      if(p.node.scrollLeft!==p.x||p.node.scrollTop!==p.y){bump('nativeWheel');return;}
      var sx=0,sy=0;for(var i=0;i<p.items.length;i++){var item=p.items[i];if(!item[0].defaultPrevented){sx+=item[1];sy+=item[2];}}
      if(moveElement(p.node,Math.max(-innerWidth,Math.min(innerWidth,sx)),Math.max(-innerHeight,Math.min(innerHeight,sy)))){bump('wheel');bump('wheelBatches');}
    },60);
  }
  function down(e){point(e);visualFocus=null;keysMode=false;markRing(null);if(!e.isTrusted||e.defaultPrevented||e.button!==0||e.pointerType&&e.pointerType!=='mouse'||activeGuard(e.target)||closest(e.target,action)||closest(e.target,'.rueda,.pn-car,.pantalla,.rep-barra')||!scrollTarget(e.target,0,1)&&!scrollTarget(e.target,0,-1))return;drag={node:e.target,x:e.clientX,y:e.clientY,last:e.clientY,moved:false};}
  function motion(e){point(e);if(!drag||!e.isTrusted||e.defaultPrevented)return;if(e.buttons===0){drag=null;return;}var dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&(Math.abs(dy)<14||Math.abs(dx)>Math.abs(dy)))return;
    if(moveScroll(drag.node,0,drag.last-e.clientY)){drag.moved=true;drag.last=e.clientY;if(e.cancelable)e.preventDefault();bump('drag');}}
  function up(){if(drag&&drag.moved){dragClick=Date.now();dragTarget=drag.node;clearTimeout(dragTimer);dragTimer=setTimeout(function(){dragClick=0;dragTarget=null;},250);}drag=null;}
  function click(e){clickSerial=(clickSerial+1)%1000000;if(!e.isTrusted)return;bump('nativeClicks');if(dragClick&&Date.now()-dragClick<220&&dragTarget&&(dragTarget===e.target||dragTarget.contains(e.target))){dragClick=0;dragTarget=null;if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();}}
  function nativeControl(n){return matches(n,'button, a[href], input, select, textarea');}
  function actionable(n){var a=closest(n,action);if(!a||!visible(a)||protectedNode(a))return null;if(matches(a,'a[href]')&&a.origin!==location.origin)return null;return a;}
  function focusOn(best){if(!best)return false;try{if(!nativeControl(best)&&!best.hasAttribute('tabindex'))best.setAttribute('tabindex','-1');best.focus({preventScroll:true});if(d.activeElement!==best)return false;visualFocus=best;keysMode=true;markRing(best);best.scrollIntoView({block:'nearest',inline:'nearest',behavior:'auto'});return true;}catch(e){return false;}}
  function topDialog(){var list=all('.velo,[aria-modal="true"],dialog[open]');for(var i=list.length-1;i>=0;i--){var n=list[i];if(visible(n))return n;}return null;}
  function focusDirection(from,k,detail){

    // Horizontal rails: take the next real item, including one just outside the viewport.
    var row=from&&closest(from,'.pn-carril,.peli-carril,.carril-tele,.fila-inicio .carril,.canal-lista');
    if(row&&(k===37||k===39)){var sib=from;while(sib.parentElement&&sib.parentElement!==row)sib=sib.parentElement;
      if(sib.parentElement===row){for(var n=k===37?sib.previousElementSibling:sib.nextElementSibling,i=0;n&&i<12;n=k===37?n.previousElementSibling:n.nextElementSibling,i++){var candidate=actionable(n)||actionable(n.querySelector(action));if(candidate&&focusOn(candidate)){bump('focusLocal');return true;}}}
    }
    // Grid siblings use the explicit CSS grid coordinates; fallback to geometry at boundaries or unusual markup.
    var tile=from&&closest(from,'.canal-ficha,.pn-carta,.peli'),grid=tile&&tile.parentElement;
    if(!detail&&grid&&matches(grid,'.rejilla-canales,.pn-rejilla,.peli-rejilla')&&tile===from){
      var template=getComputedStyle(grid).gridTemplateColumns.split(/\s+/),cols=template.length,items=grid.children,pos=Array.prototype.indexOf.call(items,tile);
      if(cols>1&&cols<=12&&template.every(function(x){return /^\d+(?:\.\d+)?px$/.test(x);})&&pos>=0){
        var target=k===37&&pos%cols>0?pos-1:k===39&&pos%cols<cols-1?pos+1:k===38?pos-cols:k===40?pos+cols:-1;
        if(target>=0&&target<items.length&&matches(items[target],'.canal-ficha,.pn-carta,.peli')&&!items[target].hidden){
          var next=actionable(items[target]);if(next&&focusOn(next)){bump('focusLocal');return true;}
        }
      }
    }
    // A single geometry read per candidate; avoid style reads for offscreen or worse-scoring nodes.
    // Scope to active catalogue / known movie detail, plus bottom navigation. No persistent DOM cache.
    var current=detail||from&&closest(from,'.pn-ficha'),view=current||from&&closest(from,'#vista-inicio,#vista-vivo,#vista-canales,#vista-pelis,#vista-buscar,#vista-perfil')||(!from||closest(from,'#barra-tele,#cabecera,#pastillas')?d.querySelector('#vista-inicio:not([hidden]),#vista-vivo:not([hidden]),#vista-canales:not([hidden]),#vista-pelis:not([hidden]),#vista-buscar:not([hidden]),#vista-perfil:not([hidden])'):null);
    var allNodes=view?Array.from(all(action,view)).concat(current?[]:Array.from(all('#barra-tele .bt, #cabecera button, #pastillas button'))):all(action);
    var zoomCache=new Map(),rectCache=new Map();
    function hiddenBranch(n){return !!closest(n,'[hidden],[inert]');}
    function bounds(n){if(rectCache.has(n))return rectCache.get(n);var r=n.getBoundingClientRect();bump('focusReads');var rail=closest(n,'.pn-sinfin'),z=1;if(rail){if(!zoomCache.has(rail))zoomCache.set(rail,parseFloat(getComputedStyle(rail).zoom)||1);z=zoomCache.get(rail);}var q=z===1?r:{left:r.left*z,right:r.right*z,top:r.top*z,bottom:r.bottom*z,width:r.width*z,height:r.height*z};rectCache.set(n,q);return q;}
    var r=from?bounds(from):null;if(r&&!visible(from,r))r=null;var best=null,score=Infinity,x=r?(r.left+r.right)/2:innerWidth/2,y=r?(r.top+r.bottom)/2:innerHeight/2;
    // Bounded geometry, but prefer a window around the current item for long catalogues.
    var pos=Array.prototype.indexOf.call(allNodes,from),first=Math.max(0,pos-200),last=Math.min(allNodes.length,Math.max(first+400,pos+200));
    for(var i=first;i<last;i++){var n=allNodes[i];if(n===from||n.disabled)continue;if(hiddenBranch(n)){bump('focusHidden');continue;}var q=bounds(n);if(q.width<=1||q.height<=1||q.right<0||q.left>innerWidth||q.bottom<0||q.top>innerHeight)continue;var dx=(q.left+q.right)/2-x,dy=(q.top+q.bottom)/2-y,pri=k===37?-dx:k===39?dx:k===38?-dy:dy,side=k===37||k===39?Math.abs(dy):Math.abs(dx);if(pri<4)continue;var value=pri+side*2;if(value<score&&visible(n,q)&&!protectedNode(n)&&(!matches(n,'a[href]')||n.origin===location.origin)){score=value;best=n;}}
    // Bottom navigation remains reachable even with a long list.
    if(view&&!current){var ns=all('#barra-tele .bt');for(var i=0;i<ns.length;i++){var n=ns[i];if(n===from||hiddenBranch(n))continue;var q=bounds(n);if(!visible(n,q))continue;var dx=(q.left+q.right)/2-x,dy=(q.top+q.bottom)/2-y,pri=k===37?-dx:k===39?dx:k===38?-dy:dy,side=k===37||k===39?Math.abs(dy):Math.abs(dx);if(pri>=4&&pri+side*2<score){score=pri+side*2;best=n;}}}
    if(!best&&detail){var inside=all(action,detail);for(var j=0;j<inside.length&&j<50;j++){var n=actionable(inside[j]);if(n){best=n;break;}}}
    return focusOn(best);
  }
  function keyCode(e){return e.keyCode||e.which||({Enter:13,Accept:13,Select:13,OK:13,ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40,Left:37,Up:38,Right:39,Down:40}[e.key]||0);}
  function key(e){if(!e.isTrusted)return;var k=keyCode(e);if(k!==13&&(k<37||k>40))return;bump('rawKeys');if(k===13)bump('rawOK');
    if(dead||paused||d.hidden||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||authGuard(e.target)||authGuard(d.activeElement))return;
    var dialog=topDialog(),detail=dialog&&(matches(dialog,'.pn-ficha')?dialog:dialog.querySelector('.pn-ficha'));
    if(dialog&&!detail){if(!dialog.contains(d.activeElement)){e.preventDefault();e.stopImmediatePropagation();}return;}
    var under=hit(),f=d.activeElement;if(detail&&under&&!detail.contains(under))under=null;if(detail&&!detail.contains(f)&&k===13){e.preventDefault();e.stopImmediatePropagation();return;}
    var pick=actionable(under),focus=detail&&!detail.contains(f)?null:actionable(f);
    // A background video may retain focus while the pointer is over a card. Actual
    // controls with no independent target remain native. Direction keys may exit a preview.
    if(under&&protectedNode(under)&&!visualFocus)return;
    if(matches(f,'video[controls],audio[controls]')&&!pick&&!visualFocus)return;
    if(k===13){if(e.repeat||keyPending)return;var n=visualFocus===f&&focus?focus:pick||focus;if(!n||detail&&!detail.contains(n))return;
      keyPending={node:n,focus:f,serial:clickSerial,down:e,t:Date.now()};clearTimeout(keyTimer);
      // Paired keyup is normal; release stale state when a remote omits keyup.
      keyTimer=setTimeout(function(){keyPending=null;},1700);return;
    }
    if(Date.now()-lastArrow<65)return;lastArrow=Date.now();
    keysMode=true;var start=focus||pick,base=(under&&!protectedNode(under)?under:null)||start||detail||d.body;
    var dx=k===37?-Math.round(innerWidth*.36):k===39?Math.round(innerWidth*.36):0,dy=k===38?-Math.round(innerHeight*.40):k===40?Math.round(innerHeight*.40):0;
    var st=scrollTarget(base,dx,dy),x=st&&st.scrollLeft,y=st&&st.scrollTop,rt=d.scrollingElement,rx=rt&&rt.scrollLeft,ry=rt&&rt.scrollTop,serial=clickSerial;
    clearTimeout(arrowTimer);arrowTimer=setTimeout(function(){if(dead||paused||d.hidden||e.defaultPrevented||authGuard(d.activeElement))return;
      if(d.activeElement!==f||clickSerial!==serial){bump('nativeKeys');var n=actionable(d.activeElement);if(n){visualFocus=n;markRing(n);}return;}
      if(st&&(st.scrollLeft!==x||st.scrollTop!==y)||rt&&(rt.scrollLeft!==rx||rt.scrollTop!==ry)){
        // Arrow keys may scroll a rail natively without moving its focus. Move selection once,
        // never perform a second explicit scroll fallback after native movement.
        if((start||detail)&&focusDirection(start,k,detail)){bump('arrows');return;}
        bump('nativeKeys');var n=actionable(d.activeElement);if(n){visualFocus=n;markRing(n);}return;
      }
      if(focusDirection(start,k,detail)||moveScroll(base,dx,dy))bump('arrows');
    },35);
  }
  function keyup(e){if(!e.isTrusted)return;var k=keyCode(e);if(k===13||k>=37&&k<=40)bump('rawRelease');if(!keyPending||k!==13)return;var p=keyPending;keyPending=null;clearTimeout(keyTimer);
    if(!e.isTrusted||e.defaultPrevented||p.down.defaultPrevented)return;
    keyTimer=setTimeout(function(){if(dead||paused||d.hidden||p.down.defaultPrevented||e.defaultPrevented||clickSerial!==p.serial||Date.now()-p.t>1800||authGuard(d.activeElement)||!actionable(p.node))return;
      // If the site moved focus to a different element, it handled the event.
      if(d.activeElement!==p.focus&&d.activeElement!==p.node)return;var dialog=topDialog();if(dialog&&!dialog.contains(p.node))return;
      try{p.node.click();bump('ok');}catch(err){note('OK no disponible');}
    },35);
  }
  function clearInput(){keysMode=false;markRing(null);drag=null;pointer=null;keyPending=null;wheelPending=null;visualFocus=null;dragTarget=null;dragClick=0;clearTimeout(keyTimer);clearTimeout(wheelTimer);clearTimeout(dragTimer);clearTimeout(arrowTimer);}
  var usePointer=typeof PointerEvent==='function';
  w.addEventListener('wheel',wheel,{capture:true,passive:true});w.addEventListener('mousewheel',wheel,{capture:true,passive:true});
  w.addEventListener(usePointer?'pointerdown':'mousedown',down,true);
  w.addEventListener(usePointer?'pointermove':'mousemove',motion,{capture:true,passive:false});
  w.addEventListener(usePointer?'pointerup':'mouseup',up,true);
  if(usePointer)w.addEventListener('pointercancel',function(){drag=null;},true);
  w.addEventListener('blur',clearInput);d.addEventListener('visibilitychange',function(){if(d.hidden)clearInput();});
  d.addEventListener('focusin',function(e){if(keysMode){var n=actionable(e.target);markRing(n);if(n)visualFocus=n;}});
  w.addEventListener('click',click,true);w.addEventListener('keydown',key,true);w.addEventListener('keyup',keyup,true);
  // Observational counters only; no URLs, bodies, headers, credentials, or persistent logs.
  function httpStatus(s){if(s===0){bump('netErrors');return;}if(s>=400&&s<=599){var k=String(s);if(!stat.http[k]&&stat.httpKinds<20){stat.http[k]=0;stat.httpKinds++;}if(Object.prototype.hasOwnProperty.call(stat.http,k))stat.http[k]=Math.min(1000000,stat.http[k]+1);}}
  function fetchOK(r){httpStatus(r.status);}function fetchFail(){bump('netErrors');}
  if(typeof w.fetch==='function')try{var fetch0=w.fetch;w.fetch=function(){var p=fetch0.apply(this,arguments);if(p&&typeof p.then==='function')p.then(fetchOK,fetchFail);return p;};}catch(e){}
  function xhrEnd(){this.removeEventListener('loadend',xhrEnd);httpStatus(this.status);}
  if(w.XMLHttpRequest)try{var send0=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.send=function(){var self=this;self.addEventListener('loadend',xhrEnd);try{return send0.apply(self,arguments);}catch(e){self.removeEventListener('loadend',xhrEnd);throw e;}};}catch(e){}
  w.addEventListener('error',function(e){var n=e.target;if(n&&n.tagName==='IMG'){bump('imagesError');}else if(n&&n.tagName==='VIDEO'){bump('mediaErrors');note('vídeo error '+(n.error?n.error.code:'?'));}else if(e instanceof ErrorEvent){bump('jsErrors');note('JS '+errorKind(e.error));}},true);
  w.addEventListener('unhandledrejection',function(e){bump('jsErrors');note('promesa '+errorKind(e.reason));});
  d.addEventListener('load',function(e){if(e.target&&e.target.tagName==='IMG')bump('imagesOK');},true);
  var videoTrail=[],lastVideoState=null,lastGoodVideo=null,frameNoAdvance=0,presentationNoAdvance=0,playbackState='sin muestra';
  function videoEvidence(v,name){
    if(!v||v.tagName!=='VIDEO')return;
    try{var q=v.getVideoPlaybackQuality?v.getVideoPlaybackQuality():null,buf=0,tm=v.currentTime;
      for(var i=0;i<v.buffered.length&&i<20;i++)if(v.buffered.start(i)<=tm&&v.buffered.end(i)>=tm){buf=v.buffered.end(i)-tm;break;}
      var value={event:name,at:Math.round((Date.now()-(started||Date.now()))/1000),time:isFinite(tm)?tm.toFixed(1):'N/D',dim:v.videoWidth+'×'+v.videoHeight,ready:v.readyState,network:v.networkState,paused:v.paused,muted:v.muted,frames:q&&q.totalVideoFrames!==undefined?q.totalVideoFrames:typeof v.webkitDecodedFrameCount==='number'?v.webkitDecodedFrameCount:null,drops:q&&q.droppedVideoFrames!==undefined?q.droppedVideoFrames:typeof v.webkitDroppedFrameCount==='number'?v.webkitDroppedFrameCount:null,qualityCounter:!!(q&&Number.isFinite(q.totalVideoFrames)&&Number.isFinite(q.droppedVideoFrames)),buffer:buf.toFixed(1),err:v.error?v.error.code:0,connected:v.isConnected};
      lastVideoState=value;if(v.isConnected&&v.videoWidth&&v.readyState>=2&&!v.paused)lastGoodVideo=value;
      if(name!=='muestra'){videoTrail.push(value);if(videoTrail.length>8)videoTrail.shift();}return value;
    }catch(e){}
  }
  function evidenceText(v){return v?('+'+v.at+'s '+v.event+' t='+v.time+'s '+v.dim+' ready/red '+v.ready+'/'+v.network+' frames/desc '+(v.frames===null?'N/D':v.frames)+'/'+(v.drops===null?'N/D':v.drops)+' búfer '+v.buffer+'s error '+v.err+' '+(v.connected?'conectado':'retirado')):'sin datos';}
  var plays=new WeakMap(),attempts=new WeakSet(),retried=new WeakSet();
  if(w.HTMLMediaElement&&typeof HTMLMediaElement.prototype.play==='function')try{
    var play0=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){var v=this,p;try{p=play0.apply(v,arguments);}catch(e){note('play '+errorKind(e));throw e;}
      if(v.tagName==='VIDEO'){plays.set(v,'pendiente');if(p&&typeof p.then==='function')p.then(function(){plays.set(v,'ok');},function(e){var n=errorKind(e);plays.set(v,n);if(n==='NotAllowedError')bump('autoplayDenied');note('play '+n);});}
      return p;};
  }catch(e){}
  function intended(v){return v&&v.tagName==='VIDEO'&&v.autoplay&&v.muted&&!v.ended&&v.paused&&v.readyState>=2&&(visible(v)||v.offsetWidth>0&&visible(closest(v,'.pantalla,.pn-hero')))&&!protectedNode(v.parentElement);}
  function attempt(v,user){if(!intended(v))return;
    if(user){if(plays.get(v)!=='NotAllowedError'||retried.has(v))return;retried.add(v);bump('autoplayRetry');}
    else{if(plays.has(v)||attempts.has(v))return;attempts.add(v);}
    try{var p=v.play();if(p&&p.catch)p.catch(function(){});}catch(e){note('play '+errorKind(e));}}
  ['loadstart','loadedmetadata','canplay','playing','waiting','stalled','pause','ended','emptied','resize','error'].forEach(function(n){d.addEventListener(n,function(e){var v=e.target;if(!v||v.tagName!=='VIDEO')return;bump('mediaEvents');videoEvidence(v,n);if(n==='canplay')attempt(v,false);if(n==='stalled'||n==='waiting')note('vídeo '+n);},true);});
  function userPlay(e){if(!e.isTrusted||e.defaultPrevented||protectedNode(e.target)&&!matches(e.target,'video'))return;
    var container=closest(e.target,'.pantalla,.pn-hero');if(!container)return;
    var v=container.querySelector('video[autoplay]');if(v&&(!closest(e.target,action)||e.target===v))attempt(v,true);
  }
  w.addEventListener('click',userPlay);w.addEventListener('keydown',function(e){if(e.keyCode===13)userPlay(e);});
  // One bounded, local origin record: no content identifiers, URLs, credentials or
  // device identifiers. A missing pagehide is an observation, not a crash diagnosis.
  var journalKey='__epic_own_stability_v005',started=Date.now(),journalTimer=0,journalOK=false,previous=null;
  var samples=0,stalls=0,lowProgress=0,heapMiB=null,heapPeak=null,lastReading=null,readingVideo=null;
  function bounded(v){return typeof v==='number'&&isFinite(v)?Math.max(0,Math.min(1000000,Math.round(v))):0;}
  function heapValue(){try{var m=w.performance&&w.performance.memory;if(m&&Number.isFinite(m.usedJSHeapSize)&&m.usedJSHeapSize>0)return Math.round(m.usedJSHeapSize/1048576);}catch(e){}return null;}
  function readJournal(){try{var raw=localStorage.getItem(journalKey);if(!raw||raw.length>512)return null;var r=JSON.parse(raw);if(!r||!Number.isFinite(r.start)||!Number.isFinite(r.last)||r.last<r.start||r.last>Date.now()+60000||['inicio','activo','oculto','pagehide'].indexOf(r.state)<0)return null;return {start:r.start,last:r.last,state:r.state,errors:bounded(r.errors),work:bounded(r.work),samples:bounded(r.samples),stalls:bounded(r.stalls),heap:typeof r.heap==='number'?bounded(r.heap):null};}catch(e){return null;}}
  previous=readJournal();
  function writeJournal(state){try{localStorage.setItem(journalKey,JSON.stringify({start:started,last:Date.now(),state:state,errors:stat.mediaErrors,work:stat.fullRatios,samples:samples,stalls:stalls,heap:heapPeak}));journalOK=true;}catch(e){journalOK=false;}}
  function resetSample(){readingVideo=null;lastReading=null;lowProgress=0;}
  // Observe only. One small sample each minute, independently of storage support.
  // No replay, no reconnection, no buffer eviction, no changes to quality or source.
  function samplePlayback(){
    samples=bounded(samples+1);heapMiB=heapValue();if(heapMiB!==null)heapPeak=heapPeak===null?heapMiB:Math.max(heapMiB,heapPeak);
    var videos=d.getElementsByTagName('video'),v=null;
    for(var i=0;i<videos.length&&i<30;i++){var n=videos[i];if(!n.paused&&!n.ended&&!n.seeking&&n.videoWidth&&n.playbackRate>0){v=n;break;}}
    if(!v){playbackState=videos.length?'sin vídeo activo':'sin vídeo en DOM';resetSample();return;}
    var evidence=videoEvidence(v,'muestra'),at=Date.now(),time=v.currentTime,frames=evidence&&Number.isFinite(evidence.frames)&&evidence.frames>0?evidence.frames:null,drops=evidence&&evidence.qualityCounter&&Number.isFinite(evidence.drops)&&evidence.drops>=0&&evidence.drops<=frames?evidence.drops:null;
    playbackState=v.readyState<3?'datos insuficientes':frames===null?'contador no disponible':'muestra activa';
    // Frame counters can reset after a seek or stream change. Do not infer a stall then.
    if(readingVideo===v&&lastReading&&at-lastReading.at>=45000&&time>=lastReading.time&&
       (frames===null||lastReading.frames===null||frames>=lastReading.frames)){
      if(time-lastReading.time>=1&&frames!==null&&lastReading.frames!==null&&frames===lastReading.frames){frameNoAdvance=bounded(frameNoAdvance+1);note('avance de reloj sin avance de frames');}
      if(time-lastReading.time>=1&&frames!==null&&lastReading.frames!==null&&drops!==null&&lastReading.drops!==null&&drops>=lastReading.drops&&frames>lastReading.frames&&frames-lastReading.frames===drops-lastReading.drops){presentationNoAdvance=bounded(presentationNoAdvance+1);playbackState='sólo descartes en intervalo';}
      var slow=time-lastReading.time<0.25&&(frames===null||lastReading.frames===null||frames===lastReading.frames);
      if(slow){playbackState=v.readyState<3||evidence&&Number(evidence.buffer)<0.5?'reloj lento y pocos datos':'reloj lento con datos';lowProgress++;if(lowProgress===2){stalls=bounded(stalls+1);note('vídeo sin avance en dos muestras');}}
      else lowProgress=0;
    }else lowProgress=0;
    readingVideo=v;lastReading={at:at,time:time,frames:frames,drops:drops};
  }
  ['seeking','seeked','emptied','loadstart','ended','pause'].forEach(function(kind){d.addEventListener(kind,function(e){if(e.target===readingVideo)resetSample();},true);});
  function heartbeat(){clearTimeout(journalTimer);if(!dead&&!paused&&!d.hidden)journalTimer=setTimeout(function(){samplePlayback();if(journalOK)writeJournal('activo');heartbeat();},60000);}
  writeJournal('inicio');heartbeat();
  d.addEventListener('visibilitychange',function(){resetSample();if(d.hidden){clearTimeout(journalTimer);writeJournal('oculto');}else if(!dead&&!paused){writeJournal('activo');heartbeat();}});
  function journalSummary(){var dur=Math.max(0,Math.round((Date.now()-started)/1000));return 'Sesión actual '+dur+'s · registro '+(journalOK?'local':'no disponible')+' · anterior '+(previous?previous.state+' tras '+Math.round((previous.last-previous.start)/1000)+'s, errores vídeo '+previous.errors+', lotes ratio '+previous.work+', muestras '+previous.samples+', sin avance '+previous.stalls+', pico JS '+(previous.heap===null?'N/D':previous.heap+' MiB'):'sin datos')+' (no identifica causa de reinicio)';}
  function sampleSummary(){return 'Observación pasiva: muestras '+samples+' · sin avance '+stalls+' · montón JS actual/pico '+(heapMiB===null?'N/D':heapMiB+'/'+heapPeak+' MiB')+' (no es RAM total ni memoria del decodificador)';}
  function snapshot(){if(!changeObs)syncMode();var imgs=all('img'),complete=0,broken=0,unloaded=0,vids=all('video'),v=null;
    for(var i=0;i<imgs.length&&i<MAX;i++){if(imgs[i].complete&&imgs[i].naturalWidth>0)complete++;else if(imgs[i].complete&&imgs[i].getAttribute('src'))broken++;else unloaded++;}
    for(var j=0;j<vids.length&&j<30;j++){var t=vids[j];if(!v||(!t.paused&&v.paused)||t.videoWidth>0&&!v.videoWidth)v=t;}
    var media='sin elemento de vídeo',displayInfo='sin elemento';if(v){
      try{var r=v.getBoundingClientRect(),st=getComputedStyle(v);displayInfo=Math.round(r.width)+'×'+Math.round(r.height)+' @ '+Math.round(r.left)+','+Math.round(r.top)+' · '+st.display+'/'+st.visibility+' · opacidad '+st.opacity+' · audioTracks '+(v.audioTracks?v.audioTracks.length:'N/D');}catch(e){}
      var q=null,b=0;try{q=v.getVideoPlaybackQuality?v.getVideoPlaybackQuality():null;}catch(e){}
      try{for(var k=0;k<v.buffered.length;k++)if(v.buffered.start(k)<=v.currentTime&&v.buffered.end(k)>=v.currentTime){b=v.buffered.end(k)-v.currentTime;break;}}catch(e){}
      var frames=q?String(q.totalVideoFrames)+'/'+String(q.droppedVideoFrames):typeof v.webkitDecodedFrameCount==='number'?v.webkitDecodedFrameCount+'/'+(v.webkitDroppedFrameCount||0):'N/D';
      media='vídeos '+vids.length+' · '+v.videoWidth+'×'+v.videoHeight+' · '+(v.paused?'pausa':'activo')+' · ready/network '+v.readyState+'/'+v.networkState+' · error '+(v.error?v.error.code:'—')+' · búfer '+b.toFixed(1)+'s · frames/desc '+frames+' · play '+(plays.get(v)||'no observado');
    }
    var codecs='N/D',hls='N/D';try{var cv=d.createElement('video');codecs='H264 '+(cv.canPlayType('video/mp4; codecs="avc1.42E01E"')||'no')+' · AAC '+(cv.canPlayType('audio/mp4; codecs="mp4a.40.2"')||'no')+' · MSE AVC '+(w.MediaSource&&MediaSource.isTypeSupported('video/mp4; codecs="avc1.42E01E"')?'sí':'no')+' · MSE AAC '+(w.MediaSource&&MediaSource.isTypeSupported('audio/mp4; codecs="mp4a.40.2"')?'sí':'no');if(w.Hls&&typeof Hls.isSupported==='function')hls=Hls.isSupported()?'sí':'no';}catch(e){}
    return ['TV 0.0.9 · CSS reparadas '+stat.styles+' · proporciones '+stat.ratios+' · selectores JS '+stat.selectorFallback, 'Perfil TV: '+profileName(manualProfile)+' / '+profileName(currentProfile())+(modelKnown?' · estimación modelo':' · resolución/preferencia'),
      'CSS nativo: ratio '+cap.ratio+' · :is '+cap.is+' · :has '+cap.has+' · inset '+cap.inset+' · dvh '+cap.dvh,
      'Mando: clic '+stat.nativeClicks+' · OK '+stat.ok+' · flechas '+stat.arrows+' · rueda '+stat.wheel+' · arrastre '+stat.drag,
      'Entrada real: teclas '+stat.rawKeys+' · al soltar '+stat.rawRelease+' · OK '+stat.rawOK+' · ruedas '+stat.rawWheels+' · rueda nativa '+stat.nativeWheel+' · teclas nativas '+stat.nativeKeys,
      'Carga de adaptación: lotes '+stat.layoutRuns+' · ratios completos '+stat.fullRatios+' · lecturas '+stat.ratioReads+' · relaciones '+stat.relationRuns, 'Modo: '+mode+' · ámbito de pantalla completa '+(scope?'sí':'no')+' · cambios '+stat.modeSwitches+' · tareas diferidas '+stat.deferred+' · referencias liberadas '+stat.pruned, 'Interfaz TV 0.0.9: '+(d.getElementById('epic-tv-lite-ui-009')?'CSS local instalado':'CSS local ausente')+' · viewport '+layoutW+'×'+layoutH+' · virtual '+(virtualZoom?'escala local':'original')+' · foco '+(ring?'sí':'no')+' · rueda agrupada '+stat.wheelMerged+' · lotes rueda '+stat.wheelBatches+' · foco local '+stat.focusLocal+' · lecturas foco '+stat.focusReads, journalSummary(),sampleSummary(),'Recursos: '+resource+' (orientativo) · observador geometría '+(geometryObserved?'activo':'inactivo')+' · pausas/reanudaciones '+stat.geometrySuspends+'/'+stat.geometryResumes+' · mutaciones lotes/registros '+stat.mutationBatches+'/'+stat.mutationRecords+' · foco oculto omitido '+stat.focusHidden+' · pintura diferida '+(cap.paint&&cap.has&&cap.ratio?'CSS disponible':'no aplicada'),'Muestra vídeo: '+playbackState+' · intervalos sólo descartes '+presentationNoAdvance+' (estimación, no prueba de imagen visible)',
      'Imágenes (máx 600): OK '+complete+' · error '+broken+' · pendientes '+unloaded+' · eventos error '+stat.imagesError,
      'HTTP observado XHR/fetch: '+(Object.keys(stat.http).map(function(k){return k+':'+stat.http[k];}).join(' ')||'sin errores observados')+' · red '+stat.netErrors+' · JS '+stat.jsErrors,
      'Multimedia: '+media,'Vídeo en DOM: '+displayInfo+' · audio elementos '+all('audio').length+' · reloj sin frames '+frameNoAdvance,'Último vídeo: '+evidenceText(lastVideoState),'Último vídeo con datos: '+evidenceText(lastGoodVideo),'Cronología vídeo: '+(videoTrail.map(evidenceText).join(' | ')||'sin datos'),'Códecs: '+codecs+' · HLS.js '+hls,
      'Autoplay bloqueos '+stat.autoplayDenied+' · reintentos por acción '+stat.autoplayRetry+' · errores multimedia '+stat.mediaErrors,
      'Últimos eventos (sin URLs): '+(recent.join(' | ')||'—')];
  }
  Object.defineProperty(w,'__epicTV004',{value:Object.freeze({snapshot:snapshot,cycleProfile:changeProfile,refreshProfile:refreshProfile})});
  w.addEventListener('pagehide',function(e){paused=true;clearTimeout(themeResize);suspendGeometry();clearInput();clearTimeout(journalTimer);resetSample();writeJournal('pagehide');if(!e.persisted){dead=true;scope=null;mediaActive=null;if(changeObs)changeObs.disconnect();if(resizeObs)resizeObs.disconnect();sized.clear();}});
  w.addEventListener('pageshow',function(e){if(e.persisted&&!dead){paused=false;resumeGeometry();tvSize();syncMode();styleDirty=ratioDirty=relDirty=true;queue();writeJournal('activo');heartbeat();}});
}(window,document));


(function () {
  'use strict';
  // Restricted to the intended HTTPS top-level document. No network or privileged APIs.
  if (window.top !== window || location.origin !== 'https://epictvparaiphone.top') { return; }
  if (window.__epicLiteUserScript011) { return; }
  try { Object.defineProperty(window, '__epicLiteUserScript011', { value: true }); } catch (e) {}
  var ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
  var original = navigator.userAgent;
  var standaloneBefore = navigator.standalone;
  var hiddenCount = 0, pending = false, observer = null, modalStyles = null, panel = null, disposed = false, noticeTimer = 0;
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
    if(modalStyles){modalStyles.disconnect();for(i=0;i<nodes.length&&i<32;i++)modalStyles.observe(nodes[i],{attributes:true,attributeFilter:['style']});}
    for (i = 0; i < nodes.length && i < 32; i++) {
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
    noticeTimer=setTimeout(run,50);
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
      'UA al iniciar documento (puede estar ya sustituido): ' + original,
      'Identidad JS actual: ' + navigator.userAgent,
      'Coincide con perfil iPhone antes de inyección: ' + (original === ua ? 'sí' : 'no'),
      'HTTP: verificar en Web Inspector; el valor JavaScript no lo demuestra.',
      'Standalone inicial: ' + String(standaloneBefore) + ' · actual: ' + String(navigator.standalone) + ' · media: ' + mediaMode,
      'Compatibilidad: ' + JSON.stringify(window.__epicCompatLab || {}),
      'Ventana: ' + innerWidth + ' × ' + innerHeight + ' · avisos ocultados: ' + hiddenCount,
      v ? 'Vídeo en marcha: ' + v.videoWidth + ' × ' + v.videoHeight + ' · readyState: ' + v.readyState + ' · Y: ' + Math.round(rect.top) : 'Sin vídeo activo detectado.',
      'Azul/Volver: cerrar. Amarillo: centrar vídeo. Verde en diagnóstico: tamaño de interfaz.', 'Atrás: '+backCount+' · salidas confirmadas '+exitCount+' · '+backAction
    ].concat(capabilitiesForSession());
    try { if(window.__epicTV004)lines=lines.concat([''],window.__epicTV004.snapshot()); } catch(e) { lines.push('Diagnóstico TV no disponible'); }
    panel = document.createElement('pre');
    panel.setAttribute('role','status');
    panel.setAttribute('data-epic-compat-report','true');
    panel.style.cssText = 'position:fixed;top:5%;right:5%;bottom:5%;left:5%;z-index:2147483647;overflow:auto;white-space:pre-wrap;overflow-wrap:break-word;margin:0;padding:24px;background:#132e27;color:#fff;font:20px/1.6 monospace;box-sizing:border-box;';
    panel.textContent = lines.join('\n');
    (document.body || document.documentElement).appendChild(panel);
  }
  // A real Back event owns one short exit confirmation; no synthetic history entries or navigation reload.
  var exitNotice=null,exitTimer=0,exitAt=0,lastBack=0,backCount=0,exitCount=0,backAction='—',tabTrail=[],currentTab=null,backNav=false;
  function cancelExit(){clearTimeout(exitTimer);exitAt=0;if(exitNotice){exitNotice.remove();exitNotice=null;}}
  function shown(n){if(!n||!n.isConnected||n.disabled||n.closest('[hidden]'))return false;var r=n.getBoundingClientRect(),st=getComputedStyle(n);return r.width>1&&r.height>1&&st.display!=='none'&&st.visibility!=='hidden'&&st.pointerEvents!=='none';}
  function pickVisible(root,sel){var ns=root.querySelectorAll(sel);for(var i=ns.length-1;i>=0;i--)if(shown(ns[i]))return ns[i];return null;}
  function activeTab(){var n=document.querySelector('#barra-tele .bt.on[data-ir],.pestana.on[data-tab]');return n&&(n.getAttribute('data-ir')||n.getAttribute('data-tab'));}
  function trackTab(){var n=activeTab();if(n&&n!==currentTab){if(currentTab&&!backNav){tabTrail.push(currentTab);if(tabTrail.length>20)tabTrail.shift();}currentTab=n;}backNav=false;}
  function back(){
    backCount++;trackTab();
    // Prefer the site's own close/back controls; never click authentication or confirmation buttons.
    var modals=document.querySelectorAll('.velo,dialog[open],[aria-modal="true"]'),modal=null;
    for(var i=modals.length-1;i>=0;i--)if(shown(modals[i])){modal=modals[i].closest('.velo')||modals[i];break;}
    if(modal){cancelExit();if(isAuthDialog(modal)){backAction='diálogo protegido';return;}
      var close=pickVisible(modal,'.pn-atras,.cc-atras,.volver-caja,button.cerrar,button[aria-label="Cerrar"],button[aria-label="Volver"]');
      if(close){close.click();backAction='cerrar vista';return;}
      backAction='diálogo nativo';return;
    }
    var close=pickVisible(document,document.documentElement.classList.contains('grande')?'.volver-caja,.cc-atras,.pn-volver':'.pn-volver');
    if(close){cancelExit();close.click();backAction='volver dentro de web';return;}
    if(document.fullscreenElement||document.webkitFullscreenElement){cancelExit();try{var leave=document.exitFullscreen||document.webkitExitFullscreen;if(leave)leave.call(document);}catch(e){}backAction='salir pantalla completa';return;}
    if(document.documentElement.classList.contains('grande')){cancelExit();backAction='pantalla completa del sitio';return;}
    if(tabTrail.length){var tab=tabTrail.pop(),n=Array.from(document.querySelectorAll('#barra-tele .bt[data-ir],.pestana[data-tab]')).filter(function(b){return (b.getAttribute('data-ir')||b.getAttribute('data-tab'))===tab&&shown(b);})[0];if(n){cancelExit();backNav=true;n.click();trackTab();backAction='sección anterior';return;}}
    var now=Date.now();if(exitAt&&now-exitAt<=3000){cancelExit();exitCount++;backAction='salida confirmada';try{window.close();}catch(e){}return;}
    cancelExit();exitAt=now;backAction='aviso salida';exitNotice=document.createElement('div');exitNotice.setAttribute('role','status');exitNotice.setAttribute('data-epic-exit-notice','true');exitNotice.style.cssText='position:fixed;left:50%;bottom:18%;transform:translateX(-50%);z-index:2147483646;padding:14px 26px;background:#141a24;color:#fff;border:1px solid #acb6c8;border-radius:12px;font:600 22px sans-serif;max-width:80%;text-align:center;pointer-events:none;';exitNotice.textContent='Pulsa Atrás de nuevo para salir';(document.body||document.documentElement).appendChild(exitNotice);exitTimer=setTimeout(cancelExit,3000);
  }
  document.addEventListener('click',function(e){if(e.isTrusted)cancelExit();if(e.target.closest&&e.target.closest('#barra-tele .bt,.pestana,.dp'))setTimeout(trackTab,0);},true);
  document.addEventListener('DOMContentLoaded',trackTab);
  document.addEventListener('visibilitychange',function(){if(document.hidden)cancelExit();});
  function key(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) { return; }
    if(panel&&panel.isConnected&&e.isTrusted&&e.keyCode===404&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();if(window.__epicTV004&&window.__epicTV004.cycleProfile){window.__epicTV004.cycleProfile();toggleReport();toggleReport();}return;}
    if(panel&&panel.isConnected&&(e.keyCode===38||e.keyCode===40)){e.preventDefault();e.stopImmediatePropagation();panel.scrollTop+=(e.keyCode===38?-180:180);return;}
    var k = e.keyCode;
    if(k!==461&&k!==27)cancelExit();
    if(e.repeat){if(k===461&&e.isTrusted){e.preventDefault();e.stopImmediatePropagation();}return;}
    if(k===461&&e.isTrusted){
      if(panel&&panel.isConnected){e.preventDefault();e.stopImmediatePropagation();cancelExit();toggleReport();return;}
      // Let the virtual keyboard handle its own Back; never exit from a focused input.
      if(document.activeElement&&document.activeElement.closest&&document.activeElement.closest(protectedFields)){cancelExit();e.preventDefault();e.stopImmediatePropagation();try{document.activeElement.blur();}catch(err){}return;}
      e.preventDefault();e.stopImmediatePropagation();
      var now=Date.now();if(now-lastBack<250)return;lastBack=now;back();return;
    }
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
    modalStyles = new MutationObserver(function(records){for(var i=0;i<records.length;i++){if(relevant(records[i])){queue();return;}}});
    observer = new MutationObserver(function(records) {
      for (var i = 0; i < records.length; i++) {
        if (relevant(records[i])) { queue(); return; }
      }
    });
    observer.observe(document, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['class','type','role','autocomplete','contenteditable']});
  }
  document.addEventListener('DOMContentLoaded', queue);queue();
  document.addEventListener('keydown', key, true);
  window.addEventListener('pagehide', function(e) {
    // BFCache pages may be resumed: don't disable the observer on persisted navigation.
    cancelExit();if (!e.persisted) { disposed = true; clearTimeout(noticeTimer);if (observer) { observer.disconnect(); }if(modalStyles)modalStyles.disconnect();hidden.length=0; }
  });
}());
