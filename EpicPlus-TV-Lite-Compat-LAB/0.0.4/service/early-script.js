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

/* Epic TV Lite 0.0.4: original, bounded TV adaptation. No remote code download,
 * no stream/credential access, no changes to source, quality, cookies or authorization.
 * CSS transforms the page's already loaded inline styles only on engines missing the feature. */
(function(w,d){
  'use strict';
  if(w.top!==w||location.origin!=='https://epictvparaiphone.top'||w.__epicTV004)return;
  var stat={styles:0,ratios:0,selectorFallback:0,wheel:0,drag:0,ok:0,arrows:0,nativeClicks:0,mediaErrors:0,mediaEvents:0,autoplayDenied:0,autoplayRetry:0,imagesOK:0,imagesError:0,jsErrors:0,netErrors:0,http:{}};
  var recent=[],dead=false,paused=false,MAX=600;
  function bump(k){if(stat[k]<1000000)stat[k]++;}
  function note(s){if(recent.length===12)recent.shift();recent.push(s);}
  function css(k,v){try{return !!(w.CSS&&CSS.supports(k,v));}catch(e){return false;}}
  function selector(s){try{d.querySelector(s);return true;}catch(e){return false;}}
  var cap={ratio:css('aspect-ratio','2 / 1'),inset:css('inset','0px'),dvh:css('height','100dvh'),is:selector(':is(html, body)'),has:selector('html:has(body)')};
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
  var relSel=relations.map(function(r){return r[1];}).filter(function(r,i,a){return a.indexOf(r)===i;}).join(',');
  var watchSel=ratioSel+','+relSel+',style';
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
  var styles=new WeakMap(),sized=new Map(),resizeObs=null,pending=false,styleDirty=true,relDirty=true,ratioDirty=true,changeObs=null,scheduled=0;
  function updateStyles(){var ss=all('style');for(var i=0;i<ss.length&&i<32;i++){var n=ss[i],t=n.textContent;if(!t||t.length>1200000||styles.get(n)===t)continue;
      try{var v=rewrite(t,0);styles.set(n,v);if(v!==t){n.textContent=v;bump('styles');ratioDirty=relDirty=true;}}catch(e){styles.set(n,t);note('CSS no adaptado');}
    }}
  function related(n,expr){if(expr.indexOf('> ')===0){for(var c=n.firstElementChild;c;c=c.nextElementSibling)if(matches(c,expr.slice(2)))return true;return false;}
    if(expr.indexOf('+ ')===0)return matches(n.nextElementSibling,expr.slice(2));try{return !!n.querySelector(expr);}catch(e){return false;}}
  function updateRelations(){Object.keys(relationUsed).forEach(function(idx){var r=relations[idx],attr='data-epic-tv-rel-'+idx,ns=all(r[1]);for(var i=0;i<ns.length&&i<MAX;i++){var n=ns[i],on=related(n,r[0]);if(on!==n.hasAttribute(attr)){if(on)n.setAttribute(attr,'');else n.removeAttribute(attr);ratioDirty=true;}}});}
  function updateRatios(){var nodes=all(ratioSel),changes=[],seen=new Set(),n,r,width,height,old;
    for(var i=0;i<nodes.length&&i<MAX;i++){n=nodes[i];seen.add(n);old=sized.get(n);r=parseFloat(getComputedStyle(n).getPropertyValue('--epic-tv-ratio'));width=n.offsetWidth;
      if(r>0&&width>0){height=Math.round(width/r*100)/100;if(!old||old!==height)changes.push([n,height]);if(!old&&resizeObs)resizeObs.observe(n);sized.set(n,height);}
      else{if(old){changes.push([n,null]);sized.delete(n);if(resizeObs)resizeObs.unobserve(n);}}
    }
    sized.forEach(function(value,node){if(!seen.has(node)){changes.push([node,null]);sized.delete(node);if(resizeObs)resizeObs.unobserve(node);}});
    changes.forEach(function(x){if(x[1]===null)x[0].style.removeProperty('--epic-tv-h');else x[0].style.setProperty('--epic-tv-h',x[1]+'px');});stat.ratios=sized.size;
  }
  function run(){pending=false;if(dead||paused)return;
    if(styleDirty){styleDirty=false;updateStyles();}
    if(relDirty&&!cap.has){relDirty=false;updateRelations();}
    if(ratioDirty&&!cap.ratio){ratioDirty=false;updateRatios();}
  }
  function queue(){if(pending||dead||paused)return;pending=true;scheduled=setTimeout(run,65);}
  function relevant(n){if(n&&n.nodeType===3)n=n.parentElement;if(!n||n.nodeType!==1)return false;
    return matches(n,watchSel)||!!closest(n,relSel)||!!(n.querySelector&&n.querySelector(watchSel));}
  if(!cap.ratio||!cap.is||!cap.has||!cap.dvh||!cap.inset){
    if(!cap.ratio&&typeof ResizeObserver==='function')resizeObs=new ResizeObserver(function(es){for(var i=0;i<es.length;i++){var n=es[i].target,r=parseFloat(getComputedStyle(n).getPropertyValue('--epic-tv-ratio'));if(r>0&&Math.abs((sized.get(n)||0)-n.offsetWidth/r)>0.6){ratioDirty=true;queue();break;}}});
    if(typeof MutationObserver==='function'){changeObs=new MutationObserver(function(records){var hit=false;
      for(var i=0;i<records.length&&!hit;i++){var a=records[i];if(matches(a.target,'style')){styleDirty=true;hit=true;break;}
        if(a.type==='attributes'){if(relevant(a.target)){hit=true;break;}}
        else{for(var j=0;j<a.addedNodes.length;j++){var n=a.addedNodes[j];if(matches(n,'style')||n.nodeType===1&&n.querySelector('style'))styleDirty=true;if(relevant(n))hit=true;}
          if(a.removedNodes.length&&(matches(a.target,relSel)||closest(a.target,relSel)||a.removedNodes.length>0&&Array.prototype.some.call(a.removedNodes,relevant)))hit=true;
        }}
      if(hit){relDirty=ratioDirty=true;queue();}
    });changeObs.observe(d,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden'],characterData:true});}
    d.addEventListener('DOMContentLoaded',function(){styleDirty=relDirty=ratioDirty=true;run();});
    w.addEventListener('resize',function(){ratioDirty=relDirty=true;queue();});queue();
  }
  // Mando: keyboard and wheel fallbacks act only on real interaction and when the page
  // has not consumed it. Native buttons, media controls, forms and authorization are untouched.
  var edit='input,textarea,select,form,[contenteditable="true"],[role="textbox"],[role="slider"],video,audio,iframe';
  var action='button:not([disabled]),a[href],[role="button"],[tabindex]:not([tabindex="-1"])';
  var guarded='.velo.centro.bloqueo,[data-epic-compat-report],dialog[open],[aria-modal="true"]';
  var pointer=null,drag=null,dragClick=0,dragTarget=null,nativePending=null;
  function protectedNode(n){return !!closest(n,edit+','+guarded);}
  function visible(n){if(!n||!n.isConnected||n.disabled||n.getAttribute('aria-disabled')==='true'||closest(n,'[hidden],[inert]'))return false;var s=getComputedStyle(n),r=n.getBoundingClientRect();return s.visibility!=='hidden'&&s.display!=='none'&&s.pointerEvents!=='none'&&r.width>1&&r.height>1;}
  function hit(){if(!pointer||Date.now()-pointer.t>30000)return null;return d.elementFromPoint(pointer.x,pointer.y);}
  function point(e){if(e.isTrusted&&typeof e.clientX==='number'&&typeof e.clientY==='number')pointer={x:e.clientX,y:e.clientY,t:Date.now()};}
  function activeGuard(n){return protectedNode(n)||protectedNode(d.activeElement)||!!d.querySelector('[data-epic-compat-report]');}
  function scrollTarget(n,dx,dy){var root=d.scrollingElement||d.documentElement;
    for(var p=n&&n.nodeType===1?n:n&&n.parentElement;p&&p!==root&&p!==d.body;p=p.parentElement){
      if(protectedNode(p)||getComputedStyle(p).touchAction==='none')return null;var s=getComputedStyle(p);
      if(dy&&/auto|scroll/.test(s.overflowY)&&p.scrollHeight>p.clientHeight+1&&(dy>0?p.scrollTop<p.scrollHeight-p.clientHeight-1:p.scrollTop>0))return p;
      if(dx&&/auto|scroll/.test(s.overflowX)&&p.scrollWidth>p.clientWidth+1&&(dx>0?p.scrollLeft<p.scrollWidth-p.clientWidth-1:p.scrollLeft>0))return p;
    }
    if(!root||/hidden|clip/.test(getComputedStyle(root).overflowY)||d.body&&/hidden|clip/.test(getComputedStyle(d.body).overflowY))return null;
    return dy&&root.scrollHeight>root.clientHeight+1&&(dy>0?root.scrollTop<root.scrollHeight-root.clientHeight-1:root.scrollTop>0)?root:null;
  }
  function moveScroll(n,dx,dy){var t=scrollTarget(n,dx,dy);if(!t)return false;var x=t.scrollLeft,y=t.scrollTop;if(dx)t.scrollLeft=x+dx;if(dy)t.scrollTop=y+dy;return x!==t.scrollLeft||y!==t.scrollTop;}
  function wheel(e){if(!e.isTrusted||e.defaultPrevented||!e.cancelable||activeGuard(e.target)||e.ctrlKey||e.altKey||e.metaKey)return;
    var dx=e.deltaX||0,dy=e.deltaY||0;if(!dy&&!dx&&e.wheelDelta)dy=-e.wheelDelta;
    var unit=e.deltaMode===1?32:e.deltaMode===2?Math.max(innerHeight*0.8,100):1;
    dx=Math.max(-innerWidth,Math.min(innerWidth,dx*unit));dy=Math.max(-innerHeight,Math.min(innerHeight,dy*unit));
    if(moveScroll(e.target,dx,dy)){e.preventDefault();bump('wheel');}
  }
  function down(e){point(e);if(!e.isTrusted||e.defaultPrevented||e.button!==0||e.pointerType&&e.pointerType!=='mouse'||activeGuard(e.target)||closest(e.target,action)||closest(e.target,'.rueda,.pn-car,.pantalla,.rep-barra')||!scrollTarget(e.target,0,1)&&!scrollTarget(e.target,0,-1))return;drag={node:e.target,x:e.clientX,y:e.clientY,last:e.clientY,moved:false};}
  function motion(e){point(e);if(!drag||!e.isTrusted||e.defaultPrevented)return;if(e.buttons===0){drag=null;return;}var dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&(Math.abs(dy)<14||Math.abs(dx)>Math.abs(dy)))return;
    if(moveScroll(drag.node,0,drag.last-e.clientY)){drag.moved=true;drag.last=e.clientY;if(e.cancelable)e.preventDefault();bump('drag');}}
  function up(){if(drag&&drag.moved){dragClick=Date.now();dragTarget=drag.node;}drag=null;}
  function click(e){if(nativePending&&nativePending.node&&(nativePending.node===e.target||nativePending.node.contains(e.target)))nativePending.clicked=true;if(!e.isTrusted)return;bump('nativeClicks');if(dragClick&&Date.now()-dragClick<220&&dragTarget&&(dragTarget===e.target||dragTarget.contains(e.target))){dragClick=0;dragTarget=null;if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();}}
  function nativeControl(n){return matches(n,'button, a[href], input, select, textarea');}
  function focusDirection(from,k){
    var allNodes=all(action),r=from&&visible(from)?from.getBoundingClientRect():null,best=null,score=Infinity,x=r?(r.left+r.right)/2:innerWidth/2,y=r?(r.top+r.bottom)/2:innerHeight/2;
    for(var i=0;i<allNodes.length&&i<350;i++){var n=allNodes[i];if(n===from||!visible(n)||protectedNode(n))continue;var q=n.getBoundingClientRect();if(q.right<0||q.left>innerWidth||q.bottom<0||q.top>innerHeight)continue;var dx=(q.left+q.right)/2-x,dy=(q.top+q.bottom)/2-y,pri=k===37?-dx:k===39?dx:k===38?-dy:dy,side=k===37||k===39?Math.abs(dy):Math.abs(dx);if(pri<4)continue;var value=pri+side*2;if(value<score){score=value;best=n;}}
    if(!best)return false;try{best.focus({preventScroll:true});if(d.activeElement!==best)return false;best.scrollIntoView({block:'nearest',inline:'nearest'});return true;}catch(e){return false;}
  }
  function key(e){if(!e.isTrusted||e.defaultPrevented||!e.cancelable||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||activeGuard(e.target))return;
    var k=e.keyCode||e.which||({Enter:13,ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40}[e.key]||0);if(k!==13&&(k<37||k>40))return;var under=hit(),f=d.activeElement;if(under&&protectedNode(under))return;
    if(k===13){if(e.repeat)return;var n=closest(under,action)||closest(f,action);if(!visible(n)||protectedNode(n))return;
      if(nativeControl(n)&&n===f){nativePending={node:n,clicked:false,t:Date.now()};return;} // prefer browser native click
      if(matches(n,'a[href]')&&n.origin!==location.origin)return;
      e.preventDefault();try{n.click();bump('ok');}catch(err){note('OK no disponible');}return;
    }
    var start=visible(f)&&matches(f,action)?f:closest(under,action),base=under||f||d.body;
    if(focusDirection(start,k)||moveScroll(base,k===37?-Math.round(innerWidth*.36):k===39?Math.round(innerWidth*.36):0,k===38?-Math.round(innerHeight*.40):k===40?Math.round(innerHeight*.40):0)){e.preventDefault();bump('arrows');}
  }
  function keyup(e){if(!nativePending||!(e.keyCode===13||e.key==='Enter'))return;var p=nativePending;nativePending=null;
    if(!e.isTrusted||e.defaultPrevented||activeGuard(p.node)||Date.now()-p.t>1800)return;
    // Some remotes deliver a trusted Enter but no default click. Wait until keyup
    // default actions have finished; observed clicks (native or site-generated) suppress fallback.
    nativePending=p;setTimeout(function(){if(nativePending!==p)return;nativePending=null;if(!p.clicked&&d.activeElement===p.node&&visible(p.node)&&!activeGuard(p.node)){try{p.node.click();bump('ok');}catch(e){note('OK no disponible');}}},0);
  }
  var usePointer=typeof PointerEvent==='function';
  w.addEventListener('wheel',wheel,{passive:false});
  w.addEventListener(usePointer?'pointerdown':'mousedown',down);
  w.addEventListener(usePointer?'pointermove':'mousemove',motion,{passive:false});
  w.addEventListener(usePointer?'pointerup':'mouseup',up);
  if(usePointer)w.addEventListener('pointercancel',function(){drag=null;});
  w.addEventListener('blur',function(){drag=null;pointer=null;nativePending=null;});
  d.addEventListener('click',click,true);w.addEventListener('keydown',key);w.addEventListener('keyup',keyup);
  // Observational counters only; no URLs, bodies, headers, credentials, or persistent logs.
  function httpStatus(s){if(s===0){bump('netErrors');return;}if(s>=400&&s<=599){var k=String(s);if(Object.keys(stat.http).length<20||stat.http[k])stat.http[k]=Math.min(1000000,(stat.http[k]||0)+1);}}
  if(typeof w.fetch==='function')try{var fetch0=w.fetch;w.fetch=function(){var p=fetch0.apply(this,arguments);if(p&&typeof p.then==='function')p.then(function(r){httpStatus(r.status);},function(){bump('netErrors');});return p;};}catch(e){}
  if(w.XMLHttpRequest)try{var send0=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.send=function(){var self=this;function end(){self.removeEventListener('loadend',end);httpStatus(self.status);}self.addEventListener('loadend',end);try{return send0.apply(self,arguments);}catch(e){self.removeEventListener('loadend',end);throw e;}};}catch(e){}
  w.addEventListener('error',function(e){var n=e.target;if(n&&n.tagName==='IMG'){bump('imagesError');}else if(n&&n.tagName==='VIDEO'){bump('mediaErrors');note('vídeo error '+(n.error?n.error.code:'?'));}else if(e instanceof ErrorEvent){bump('jsErrors');note('JS '+errorKind(e.error));}},true);
  w.addEventListener('unhandledrejection',function(e){bump('jsErrors');note('promesa '+errorKind(e.reason));});
  d.addEventListener('load',function(e){if(e.target&&e.target.tagName==='IMG')bump('imagesOK');},true);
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
  ['loadedmetadata','canplay','playing','waiting','stalled','pause','ended'].forEach(function(n){d.addEventListener(n,function(e){var v=e.target;if(!v||v.tagName!=='VIDEO')return;bump('mediaEvents');if(n==='canplay')attempt(v,false);if(n==='stalled'||n==='waiting')note('vídeo '+n);},true);});
  function userPlay(e){if(!e.isTrusted||e.defaultPrevented||protectedNode(e.target)&&!matches(e.target,'video'))return;
    var container=closest(e.target,'.pantalla,.pn-hero');if(!container)return;
    var v=container.querySelector('video[autoplay]');if(v&&(!closest(e.target,action)||e.target===v))attempt(v,true);
  }
  w.addEventListener('click',userPlay);w.addEventListener('keydown',function(e){if(e.keyCode===13)userPlay(e);});
  function snapshot(){var imgs=all('img'),complete=0,broken=0,unloaded=0,vids=all('video'),v=null;
    for(var i=0;i<imgs.length&&i<MAX;i++){if(imgs[i].complete&&imgs[i].naturalWidth>0)complete++;else if(imgs[i].complete&&imgs[i].getAttribute('src'))broken++;else unloaded++;}
    for(var j=0;j<vids.length&&j<30;j++){var t=vids[j];if(!v||(!t.paused&&v.paused)||t.videoWidth>0&&!v.videoWidth)v=t;}
    var media='sin elemento de vídeo';if(v){
      var q=null,b=0;try{q=v.getVideoPlaybackQuality?v.getVideoPlaybackQuality():null;}catch(e){}
      try{for(var k=0;k<v.buffered.length;k++)if(v.buffered.start(k)<=v.currentTime&&v.buffered.end(k)>=v.currentTime){b=v.buffered.end(k)-v.currentTime;break;}}catch(e){}
      var frames=q?String(q.totalVideoFrames)+'/'+String(q.droppedVideoFrames):typeof v.webkitDecodedFrameCount==='number'?v.webkitDecodedFrameCount+'/'+(v.webkitDroppedFrameCount||0):'N/D';
      media='vídeos '+vids.length+' · '+v.videoWidth+'×'+v.videoHeight+' · '+(v.paused?'pausa':'activo')+' · ready/network '+v.readyState+'/'+v.networkState+' · error '+(v.error?v.error.code:'—')+' · búfer '+b.toFixed(1)+'s · frames/desc '+frames+' · play '+(plays.get(v)||'no observado');
    }
    var codecs='N/D',hls='N/D';try{var cv=d.createElement('video');codecs='H264 '+(cv.canPlayType('video/mp4; codecs="avc1.42E01E"')||'no')+' · AAC '+(cv.canPlayType('audio/mp4; codecs="mp4a.40.2"')||'no')+' · MSE AVC '+(w.MediaSource&&MediaSource.isTypeSupported('video/mp4; codecs="avc1.42E01E"')?'sí':'no')+' · MSE AAC '+(w.MediaSource&&MediaSource.isTypeSupported('audio/mp4; codecs="mp4a.40.2"')?'sí':'no');if(w.Hls&&typeof Hls.isSupported==='function')hls=Hls.isSupported()?'sí':'no';}catch(e){}
    return ['TV 0.0.4 · CSS reparadas '+stat.styles+' · proporciones '+stat.ratios+' · selectores JS '+stat.selectorFallback,
      'CSS nativo: ratio '+cap.ratio+' · :is '+cap.is+' · :has '+cap.has+' · inset '+cap.inset+' · dvh '+cap.dvh,
      'Mando: clic '+stat.nativeClicks+' · OK '+stat.ok+' · flechas '+stat.arrows+' · rueda '+stat.wheel+' · arrastre '+stat.drag,
      'Imágenes (máx 600): OK '+complete+' · error '+broken+' · pendientes '+unloaded+' · eventos error '+stat.imagesError,
      'HTTP observado XHR/fetch: '+(Object.keys(stat.http).map(function(k){return k+':'+stat.http[k];}).join(' ')||'sin errores observados')+' · red '+stat.netErrors+' · JS '+stat.jsErrors,
      'Multimedia: '+media,'Códecs: '+codecs+' · HLS.js '+hls,
      'Autoplay bloqueos '+stat.autoplayDenied+' · reintentos por acción '+stat.autoplayRetry+' · errores multimedia '+stat.mediaErrors,
      'Últimos eventos (sin URLs): '+(recent.join(' | ')||'—')];
  }
  Object.defineProperty(w,'__epicTV004',{value:Object.freeze({snapshot:snapshot})});
  w.addEventListener('pagehide',function(e){paused=true;clearTimeout(scheduled);pending=false;drag=null;if(!e.persisted){dead=true;if(changeObs)changeObs.disconnect();if(resizeObs)resizeObs.disconnect();sized.clear();}});
  w.addEventListener('pageshow',function(e){if(e.persisted&&!dead){paused=false;styleDirty=ratioDirty=relDirty=true;queue();}});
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
      'UA al iniciar documento (puede estar ya sustituido): ' + original,
      'Identidad JS actual: ' + navigator.userAgent,
      'Coincide con perfil iPhone antes de inyección: ' + (original === ua ? 'sí' : 'no'),
      'HTTP: verificar en Web Inspector; el valor JavaScript no lo demuestra.',
      'Standalone inicial: ' + String(standaloneBefore) + ' · actual: ' + String(navigator.standalone) + ' · media: ' + mediaMode,
      'Compatibilidad: ' + JSON.stringify(window.__epicCompatLab || {}),
      'Ventana: ' + innerWidth + ' × ' + innerHeight + ' · avisos ocultados: ' + hiddenCount,
      v ? 'Vídeo en marcha: ' + v.videoWidth + ' × ' + v.videoHeight + ' · readyState: ' + v.readyState + ' · Y: ' + Math.round(rect.top) : 'Sin vídeo activo detectado.',
      'Pulsa azul otra vez o Volver para cerrar. Amarillo: centrar vídeo activo.'
    ].concat(capabilitiesForSession());
    try { if(window.__epicTV004)lines=lines.concat([''],window.__epicTV004.snapshot()); } catch(e) { lines.push('Diagnóstico TV no disponible'); }
    panel = document.createElement('pre');
    panel.setAttribute('role','status');
    panel.setAttribute('data-epic-compat-report','true');
    panel.style.cssText = 'position:fixed;top:5%;right:5%;bottom:5%;left:5%;z-index:2147483647;overflow:auto;white-space:pre-wrap;overflow-wrap:break-word;margin:0;padding:24px;background:#132e27;color:#fff;font:20px/1.6 monospace;box-sizing:border-box;';
    panel.textContent = lines.join('\n');
    (document.body || document.documentElement).appendChild(panel);
  }
  function key(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) { return; }
    if(panel&&panel.isConnected&&(e.keyCode===38||e.keyCode===40)){e.preventDefault();e.stopImmediatePropagation();panel.scrollTop+=(e.keyCode===38?-180:180);return;}
    if(e.repeat)return;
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
