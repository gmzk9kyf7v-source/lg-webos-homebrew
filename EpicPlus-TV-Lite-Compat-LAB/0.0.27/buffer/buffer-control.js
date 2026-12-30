/* Epic Buffer Control R5 — bounded engine evidence, reference-compatible HLS policy.
   No SourceBuffer commands, network, player resets, or ABR changes. */
(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory;
  else if(root.top===root&&root.location.origin==="https://epictvparaiphone.top"&&!root.__epicBufferControl){
    try{factory(root,true);}catch(_){}
  }
})(typeof window==="object"?window:this,function(w,install,testProof){
  "use strict";
  var d=w.document,KEY="__epic_own_buffer_v001",KINDS=["live","film","series"],
      MODES=["off","observe","auto","manual"],FLOORS={live:90,film:240,series:180},
      FACTORY={live:{behind:180,future:30,period:30,mib:192},film:{behind:600,future:30,period:60,mib:384},series:{behind:480,future:30,period:60,mib:320}},
      mapping=new WeakMap(),rateMemory=new WeakMap(),unrestored=new WeakMap(),restoreFailures=0,restoreWarning=false,patched=null,early=null,active=null,sharedOwner=null,timer=0,uiTimer=0,stopped=false,ui=null,
      saved=true,settings=load(),history=[],head=0,last=null,lastPolicy="sin vídeo",lastEvent="sin limpieza constatada",
      count=0,rollbacks=0,interruptionCount=0,briefWaits=0,retired=0,lastWrite=0,blocked=new WeakSet(),historyVersion=0,sharedTicks=0,localTicks=0,
      selectedProfile="live",msRecords=new WeakMap(),urlRecords=new Map(),mediaHooks=[],mseSerial=0,lateProbe=null,clock=function(){return w.performance.now();};
  function clone(x){return JSON.parse(JSON.stringify(x));}
  function whole(x,lo,hi){return typeof x==="number"&&isFinite(x)&&Math.floor(x)===x&&x>=lo&&x<=hi;}
  function validProfile(x,k){return x&&whole(x.behind,FLOORS[k],1800)&&whole(x.future,30,90)&&whole(x.period,20,120)&&whole(x.mib,128,768);}
  function blank(){return {schema:1,mode:"auto",profiles:clone(FACTORY),stable:clone(FACTORY),learned:clone(FACTORY),fallback:{live:false,film:false,series:false},confirmed:{live:false,film:false,series:false},incident:null};}
  function load(){
    var p=blank();
    try{
      var raw=w.localStorage.getItem(KEY);if(!raw)return p;
      if(raw.length>4096)throw Error("oversized calibration");
      var x=JSON.parse(raw);if(!x||x.schema!==1||MODES.indexOf(x.mode)<0)throw Error("unknown schema");
      p.mode=x.mode;
      KINDS.forEach(function(k){["profiles","stable","learned"].forEach(function(f){
        if(!x[f]||!validProfile(x[f][k],k)){p.mode="observe";saved=false;return;}
        var v=x[f][k];p[f][k]={behind:v.behind,future:v.future,period:v.period,mib:v.mib};
      });if(x.fallback&&x.fallback[k]===true)p.fallback[k]=true;
      if(x.confirmed&&x.confirmed[k]===true&&x.stable&&validProfile(x.stable[k],k))p.confirmed[k]=true;});
      var i=x.incident;if(i&&KINDS.indexOf(i.kind)>=0&&typeof i.reason==="string"&&/^(waiting|stalled|error|avance o reserva insuficiente|rangos no disponibles|configuración no disponible)$/.test(i.reason)&&whole(i.at,0,4102444800000))p.incident={kind:i.kind,reason:i.reason,at:i.at};
    }catch(_){saved=false; p.mode="observe";}
    return p;
  }
  function persist(){
    try{w.localStorage.setItem(KEY,JSON.stringify(settings));saved=true;}catch(_){saved=false;restore("almacenamiento no disponible: política retirada");}
  }
  function stableProfile(k){return settings.confirmed[k]?settings.stable[k]:FACTORY[k];}
  function finite(x){return typeof x==="number"&&isFinite(x);}
  function ranges(v){
    var t=v.currentTime,b=v.buffered,behind=0,ahead=0,first=null,futureTotal=0;
    if(!finite(t)||!b||b.length>32)return null;
    for(var i=0;i<b.length;i++){var a=b.start(i),z=b.end(i);if(!finite(a)||!finite(z)||a<0||z<a)return null;if(first===null)first=a;behind+=Math.max(0,Math.min(z,t)-a);futureTotal+=Math.max(0,z-Math.max(a,t));if(a<=t&&t<=z)ahead=z-t;}
    var q;try{q=v.getVideoPlaybackQuality&&v.getVideoPlaybackQuality();}catch(_){}
    var frames=q&&q.totalVideoFrames||v.webkitDecodedFrameCount, drops=q&&q.totalVideoFrames>0?q.droppedVideoFrames:v.webkitDroppedFrameCount;
    return {time:t,behind:behind,ahead:ahead,otherFuture:Math.max(0,futureTotal-ahead),first:first,end:b.length?b.end(b.length-1):null,ranges:b.length,frames:finite(frames)&&frames>0?frames:null,drops:finite(frames)&&frames>0&&finite(drops)?drops:null};
  }
  function getTarget(){
    // Only the foreground full-screen adaptation, not unrelated previews or hidden videos.
    var a=w.__epicTV004;if(!a||typeof a.bufferTarget!=="function")return null;
    var x=a.bufferTarget();return x&&x.video&&KINDS.indexOf(x.kind)>=0?x:null;
  }
  // Compatibility fingerprints of the relevant methods of the locally audited
  // upstream 1.5.20 build. Not a cryptographic attestation of the whole library.
  // Another build is observation-only unless these methods AND ownership match.
  var REF_H={attachMedia:"89:2138319420:2584743824",detachMedia:"88:1197326616:2118269650",loadSource:"339:94222594:194420760",trigger:"428:1614326990:1187781736"},
      REF_B={trimBuffers:"524:1617525929:4291604835",flushBackBuffer:"510:663458270:1193824878",onBufferFlushing:"393:599777205:1017245125",removeExecutor:"474:3860013572:1350279274",getSourceBufferTypes:"49:802503177:652308897",createSourceBuffers:"1135:3107462217:2602300253",onMediaAttaching:"892:3492945391:160451039"},
      REF_Q={append:"84:3938278412:873840860",shiftAndExecuteNext:"55:3198789835:2495703707",executeNext:"259:940734821:392477995"};
  function signature(fn){if(typeof fn!=="function")return "";var t=Function.prototype.toString.call(fn),a=2166136261,b=5381;for(var i=0;i<t.length;i++){a=Math.imul(a^t.charCodeAt(i),16777619);b=Math.imul(b,33)^t.charCodeAt(i);}return t.length+":"+(a>>>0)+":"+(b>>>0);}
  function originalMethod(obj,key){var f=obj&&obj[key];if(patched&&key==="attachMedia"&&f===patched.fn)return patched.desc.value;if(lateProbe&&key==="trigger"&&f===lateProbe.fn)return lateProbe.desc.value;return f;}
  function checkMethods(obj,ref,checks){if(!obj)return false;var ks=Object.keys(ref);for(var i=0;i<ks.length;i++){var k=ks[i],f=originalMethod(obj,k);if(signature(f)!==ref[k])return false;checks.push({o:obj,k:k,f:f});}return true;}
  function proof(h){try{
    // Test injection is only available to CommonJS callers, never the page bootstrap.
    if(typeof testProof==="function"&&testProof(h))return {mock:true,checks:[]};
    if(!h||!h.constructor||h.constructor.version!=="1.5.20")return null;
    var b=h.bufferController,q=b&&b.operationQueue,checks=[];
    if(!b||b.hls!==h||!checkMethods(h,REF_H,checks)||!checkMethods(b,REF_B,checks)||!checkMethods(q,REF_Q,checks))return null;
    return {b:b,q:q,checks:checks};
  }catch(_){return null;}}
  function authentic(entry,v){try{
    var p=entry&&entry.proof,h=entry&&entry.h;if(!p||h.media!==v)return false;if(p.mock)return true;
    var b=p.b;if(h.bufferController!==b||b.operationQueue!==p.q||b.hls!==h||b.media!==v||!b.mediaSource||b.mediaSource.readyState!=="open"||!b._objectUrl||v.currentSrc!==b._objectUrl)return false;
    for(var i=0;i<p.checks.length;i++){var c=p.checks[i];if(originalMethod(c.o,c.k)!==c.f)return false;}
    // All SourceBuffers must be the same ones owned by the verified HLS controller.
    var sb=b.mediaSource.sourceBuffers,tracks=b.sourceBuffer,keys=tracks&&Object.keys(tracks);if(!sb||!keys||!keys.length||keys.length!==sb.length)return false;
    for(var j=0;j<sb.length;j++){var found=false;for(var k=0;k<keys.length;k++)if(tracks[keys[k]]===sb[j])found=true;if(!found)return false;}
    return true;
  }catch(_){return false;}}
  function remember(h,v){if(!v||v.tagName!=="VIDEO"||h.media!==v)return;var old=mapping.get(v);if(old&&old.h===h&&old.src===v.currentSrc)return;mapping.set(v,{h:h,proof:proof(h),src:v.currentSrc});}
  function binding(v){var entry=mapping.get(v);return entry&&entry.h.media===v?entry:null;}
  function sourceKind(v){try{if(v.srcObject)return "objeto multimedia";var src=v.currentSrc||"";if(/^blob:/i.test(src))return "blob";if(/^https?:/i.test(src))return /\.m3u8(?:[?#]|$)/i.test(src)?"HLS directo":"HTTP directo";return src?"otra fuente":"sin fuente";}catch(_){return "desconocida";}}
  function engineEvidence(v,entry,info){
    var src=sourceKind(v),rec=urlRecords.get(v.currentSrc),native="",version=null;
    try{native=v.canPlayType&&v.canPlayType("application/vnd.apple.mpegurl")||"";version=w.Hls&&typeof w.Hls.version==="string"?w.Hls.version.slice(0,32):null;}catch(_){}
    var name=info?"HLS.js 1.5.20 verificado":entry?entry.proof?"HLS identificado; propiedad/nivel pendiente":"HLS identificado; compilación no verificada":rec?"MSE identificado; gestor no vinculado":src==="HLS directo"&&native?"HLS nativo probable":src==="HTTP directo"&&native?"reproducción directa; HLS nativo posible":src==="blob"?"blob sin asociación MSE":version?"HLS disponible; instancia no identificada":"motor no identificado";
    if(info&&info.entry.proof.mock)name="HLS.js 1.5.20 verificado (modelo)";
    return {name:name,source:src,native:!!native,hls:version,mse:!!rec||!!(info&&!info.entry.proof.mock),tracks:info&&!info.entry.proof.mock?info.entry.proof.b.mediaSource.sourceBuffers.length:rec?rec.tracks:null,mseState:info&&!info.entry.proof.mock?"open":rec?rec.state:null,verified:!!info,attached:!!entry,build:entry?(entry.proof?"métodos de referencia":"no verificada"):"N/D"};
  }
  // Metadata only: bounded URL association, no strong reference to MediaSource,
  // no segment/append hooks, no source URL emitted or persisted. Calls stay native.
  function wrapMedia(obj,key,after){try{var desc=obj&&Object.getOwnPropertyDescriptor(obj,key);if(!desc||!desc.writable||typeof desc.value!=="function")return;var original=desc.value,fn=function(){var r=original.apply(this,arguments);try{after(this,arguments,r);}catch(_){}return r;};Object.defineProperty(obj,key,Object.assign({},desc,{value:fn}));mediaHooks.push({obj:obj,key:key,desc:desc,fn:fn});}catch(_){}}
  function record(ms){var r=msRecords.get(ms);if(!r){r={id:++mseSerial,tracks:0,state:ms.readyState};msRecords.set(ms,r);if(ms.addEventListener){ms.addEventListener("sourceopen",function(){r.state="open";});ms.addEventListener("sourceended",function(){r.state="ended";});ms.addEventListener("sourceclose",function(){r.state="closed";r.tracks=0;});}}return r;}
  function watchMedia(){if(mediaHooks.length||!w.MediaSource||!w.URL)return;var proto=w.MediaSource.prototype;
    wrapMedia(w.URL,"createObjectURL",function(_,args,url){if(!proto.isPrototypeOf(args[0])||typeof url!=="string")return;var r=record(args[0]);urlRecords.set(url,r);while(urlRecords.size>24)urlRecords.delete(urlRecords.keys().next().value);});
    // Revocation does not detach an already attached MSE. Keep its bounded metadata.
    wrapMedia(proto,"addSourceBuffer",function(ms){record(ms).tracks=ms.sourceBuffers.length;});
    wrapMedia(proto,"removeSourceBuffer",function(ms){record(ms).tracks=ms.sourceBuffers.length;});
  }
  function unwatchMedia(){mediaHooks.forEach(function(e){try{if(e.obj[e.key]===e.fn)Object.defineProperty(e.obj,e.key,e.desc);}catch(_){}});mediaHooks=[];urlRecords.clear();msRecords=new WeakMap();}
  // Late local Hls instance: temporarily observe the reference trigger only,
  // at most 20 seconds per source, and retire on first verified association.
  function releaseProbe(){if(!lateProbe)return;var e=lateProbe;lateProbe=null;try{if(e.proto.trigger===e.fn)Object.defineProperty(e.proto,"trigger",e.desc);}catch(_){}}
  function tryLate(a){if(a.entry||a.probed||sourceKind(a.v)!=="blob"||!patched)return;a.probed=true;var proto=patched.proto,desc=Object.getOwnPropertyDescriptor(proto,"trigger");if(!desc||!desc.writable||signature(desc.value)!==REF_H.trigger)return;var original=desc.value,until=clock()+20000,v=a.v;
    function wrapped(event){var r=original.apply(this,arguments);try{if(clock()>until||active!==a){releaseProbe();return r;}if(this.media===v&&/^(hlsFragChanged|hlsLevelLoaded|hlsMediaAttached|hlsFragBuffered)$/.test(event)){remember(this,v);var e=binding(v);if(e&&authentic(e,v))releaseProbe();}}catch(_){}return r;}
    try{Object.defineProperty(proto,"trigger",Object.assign({},desc,{value:wrapped}));lateProbe={proto:proto,desc:desc,fn:wrapped,until:until};}catch(_){}
  }
  function hlsInfo(v,k){
    var entry=binding(v),h=entry&&entry.h;
    if(!h||!h.config||!authentic(entry,v))return null;
    var levels=h.levels,level=levels&&levels[h.currentLevel],detail=level&&level.details;
    if(!detail||typeof detail.live!=="boolean"||detail.live!==(k==="live"))return null;
    var dur=detail.levelTargetDuration||detail.targetduration;
    if(!finite(dur)||dur<=0||dur>60)return null;
    var c=h.config,key=k==="live"&&c.liveBackBufferLength!=null?"liveBackBufferLength":"backBufferLength";
    var a=Object.getOwnPropertyDescriptor(c,key),b=Object.getOwnPropertyDescriptor(c,"maxBufferLength");
    if(!a||!a.writable||!("value" in a)||!(a.value===Infinity||finite(a.value)&&a.value>=0)||!b||!b.writable||!("value" in b)||!finite(b.value)||b.value<=0)return null;
    var rate=level.bitrate,peak=0,loading=levels[h.loadLevel];
    [level,levels[h.loadLevel],levels[h.nextLoadLevel]].forEach(function(l){if(l)[l.bitrate,l.realBitrate,l.maxBitrate].forEach(function(n){if(finite(n)&&n>0)peak=Math.max(peak,n);});});
    return {entry:entry,h:h,c:c,key:key,target:dur,bitrate:finite(rate)&&rate>0?rate:null,loadingRate:loading&&finite(loading.maxBitrate)&&loading.maxBitrate>0?loading.maxBitrate:loading&&finite(loading.bitrate)&&loading.bitrate>0?loading.bitrate:finite(level.maxBitrate)&&level.maxBitrate>0?level.maxBitrate:rate,peak:peak||null};
  }
  // Keep the conservative bitrate envelope on the weak video/source lifetime,
  // not the shorter active policy lifetime. Pause, seek, visibility and modes do
  // not prove eviction. Old bytes can remain even when ABR drops to a low level.
  function account(a,s,info){
    var memo=rateMemory.get(a.v);
    if(!memo||memo.src!==a.src){memo={src:a.src,peak:0,until:null};rateMemory.set(a.v,memo);}
    if(info&&info.bitrate&&info.peak){
      if(!memo.peak||info.peak>=memo.peak||finite(s.first)&&finite(memo.until)&&s.first>=memo.until){memo.peak=info.peak;memo.until=s.end;}
      else if(!finite(memo.until))memo.until=s.end;
    }
    return memo.peak||null;
  }
  // HLS.js 1.5.20 removes old ranges only for finite positive values.
  // Zero means no native back-buffer eviction, not a zero-second reserve.
  function rearLimit(value){return value===0?Infinity:value;}
  function bytesEstimate(s,rate){return rate?Math.ceil((s.behind+s.ahead+s.otherFuture)*rate/8/1048576):null;}
  function nativeFuture(info,original,future){
    var size=info.c.maxBufferSize,cap=info.c.maxMaxBufferLength;
    var rate=info.loadingRate;var target=finite(rate)&&rate>0&&finite(size)&&size>0?Math.max(future,8*size/rate):future;
    return finite(cap)&&cap>0?Math.min(cap,target):target;
  }
  function plan(p,s,info,original,peak){
    var floor=Math.max(FLOORS[active.kind],Math.ceil(info.target*8)),margin=Math.ceil(info.target*2),
        rate=peak?peak/8/1048576:null,estimate=bytesEstimate(s,peak),
        baseFuture=Math.max(nativeFuture(info,original,original.future),s.ahead)+s.otherFuture,
        requested=Math.max(p.behind,floor);
    if(rate!==null)requested=Math.max(floor,Math.min(requested,Math.floor(p.mib/rate-baseFuture-margin)));
    var rear=Math.min(rearLimit(original.rear),requested);
    if(active.applied)rear=Math.min(rearLimit(original.rear),Math.max(floor,Math.min(active.applied.rear,rear)));
    // A site using finite front flushing may use maxBufferLength to choose future
    // ranges for eviction. Preserve that parameter exactly in that case.
    var cap=info.c.maxMaxBufferLength,future=original.future,front=info.c.frontBufferFlushThreshold,
        frontSensitive=finite(front)&&front>0;
    if(settings.mode==="manual"&&!frontSensitive&&rate!==null&&estimate<=p.mib&&finite(cap)&&cap>=original.future){
      var affordable=Math.floor(p.mib/rate-rear-margin-s.otherFuture);
      if(Math.max(s.ahead,nativeFuture(info,original,original.future))<=affordable)future=Math.max(original.future,Math.min(cap,p.future,affordable));
    }
    if(active.applied)future=Math.min(active.applied.future,future);
    var effective=nativeFuture(info,original,future);
    var projected=rate===null?null:Math.ceil((rear+Math.max(s.ahead,effective)+s.otherFuture+margin)*rate);
    return {rear:rear,future:future,reserve:floor,estimate:estimate,projection:projected,margin:margin,budget:p.mib,limited:projected!==null&&projected>p.mib,effective:effective,frontSensitive:frontSensitive};
  }
  // Restore owned values independently; never overwrite a site-owned change.
  // A locked property cannot be restored by force. Retain its exact ownership
  // in a WeakMap, report it and retry only if the same config becomes writable.
  function restoreFields(config,fields){
    var pending=[];
    fields.forEach(function(f){try{
      if(config[f.key]!==f.applied||f.original===f.applied)return;
      config[f.key]=f.original;
      if(config[f.key]===f.applied)pending.push(f);
    }catch(_){pending.push(f);}});
    if(pending.length)unrestored.set(config,pending);else unrestored.delete(config);
    return pending.length===0;
  }
  function restore(reason){
    var a=active;if(!a||!a.applied)return true;
    var ok=restoreFields(a.config,[{key:a.key,applied:a.applied.rear,original:a.original.rear},{key:"maxBufferLength",applied:a.applied.future,original:a.original.future}]);
    if(!ok){restoreFailures++;restoreWarning=true;if(a.entry)blocked.add(a.entry);}
    a.applied=null;if(last){last.applied=null;last.verified=false;last.projection=null;last.effective=null;last.budget=null;last.margin=null;}lastPolicy=reason;return ok;
  }
  function clearActive(reason){releaseProbe();restore(reason);if(active)retired++;active=null;last=null;lastPolicy=reason;}
  function stopTimer(){if(timer)w.clearTimeout(timer);timer=0;}
  function schedule(){if(!timer&&!stopped&&!d.hidden&&settings.mode!=="off"&&active&&sharedOwner!==active.v){
    var a=active;timer=w.setTimeout(function(){timer=0;if(active===a)tick();else schedule();},10000);
  }}
  function attach(v,k){
    var entry=binding(v);
    if(entry){if(entry.src!==undefined&&entry.src!==v.currentSrc){entry={h:entry.h,proof:entry.proof};mapping.set(v,entry);}entry.src=v.currentSrc;}
    if(active&&active.v===v&&active.kind===k&&active.src===v.currentSrc&&active.entry===entry)return;
    stopTimer();clearActive("cambio de reproducción");history=[];head=0;historyVersion++;last=null;lastEvent="sin limpieza constatada en esta fuente";
    active={v:v,kind:k,previous:null,at:clock(),healthy:0,sinceStable:0,lastTune:-Infinity,config:null,applied:null,original:null,info:null,stall:false,src:v.currentSrc,entry:entry,lateStill:0,eviction:false,verifyAt:clock(),probed:false,ramp:false,rampCount:0,rampAt:0,rampFirst:null,frameBad:0};
    schedule();
  }
  function suspend(reason){stopTimer();clearActive(reason);}
  function fail(reason){
    if(!active)return;
    if(!active.stall){interruptionCount++;active.stall=true;}
    active.healthy=0;active.sinceStable=0;active.eviction=false;
    if(active.applied){
      restore("protección: "+reason);rollbacks++;if(active.entry)blocked.add(active.entry);
      settings.incident={kind:active.kind,reason:reason,at:Date.now()};
      if(settings.mode==="auto")settings.learned[active.kind]=clone(stableProfile(active.kind));
      else if(settings.mode==="manual")settings.fallback[active.kind]=true;
      persist();
    }else lastPolicy="protección: "+reason;
  }
  function tick(shared){
    var a=active;if(!a)return;
    try{
      var v=a.v,now=clock(),target;if(lateProbe&&now>=lateProbe.until)releaseProbe();
      if(!shared||now-a.verifyAt>=60000){target=getTarget();a.verifyAt=now;if(!target||target.video!==v||target.kind!==a.kind){suspend("reproducción no elegible");return;}}
      if(stopped||d.hidden||settings.mode==="off"||!v.isConnected||v.ended||v.paused||v.seeking){suspend("reproducción no elegible");return;}
      // Check generation before attributing an error to an old calibration.
      if(a.src!==v.currentSrc||a.entry!==binding(v)){if(v.error)suspend("error de nueva fuente; sin atribución a calibración anterior");else attach(v,a.kind);return;}
      if(v.error){fail("error");suspend("error de vídeo");return;}
      if(!a.entry)tryLate(a);
      var s=shared||ranges(v),info=hlsInfo(v,a.kind),dt=now-a.at;
      if(!s||!finite(s.time)||!finite(s.behind)||!finite(s.ahead)||!finite(s.otherFuture)||s.behind<0||s.ahead<0||s.otherFuture<0){fail("rangos no disponibles");schedule();return;}
      if(shared)sharedTicks++;else localTicks++;
      var currentH=a.entry&&a.entry.h,currentLevel=currentH&&currentH.levels&&currentH.levels[currentH.currentLevel];
      var temporarilyUnknown=!info&&a.info&&currentH===a.info.h&&currentH.config===a.config&&authentic(a.entry,v)&&(!currentLevel||!currentLevel.details);
      if(!info){a.sinceStable=0;a.eviction=false;}
      // Validate the owned configuration even while the ABR level is missing.
      if(a.applied){
        if(a.config[a.key]!==a.applied.rear||a.config.maxBufferLength!==a.applied.future){restore("configuración externa modificada");if(a.entry)blocked.add(a.entry);}
        else if(a.applied.future!==a.original.future&&finite(a.config.frontBufferFlushThreshold)&&a.config.frontBufferFlushThreshold>0){restore("protección: limpieza futura del sitio activa");if(a.entry)blocked.add(a.entry);}
      }
      if(a.info&&(!info&&!temporarilyUnknown||info&&(a.info.h!==info.h||a.info.c!==info.c||a.info.key!==info.key))){restore("motor sustituido");a.original=null;a.config=null;a.healthy=0;a.sinceStable=0;a.previous=null;a.eviction=false;a.lateStill=0;}
      if(info)a.info=info;else if(!temporarilyUnknown)a.info=null;
      // Failed restoration blocks new tuning for this config even after mode changes.
      // Retry only on a verified writable config (hlsInfo validates descriptors).
      if(info&&unrestored.has(info.c)&&!restoreFields(info.c,unrestored.get(info.c)))blocked.add(info.entry);
      var prev=a.previous,advance=prev?s.time-prev.time:0,evicted=false;
      if(prev&&dt>=5000&&dt<=20000&&advance>=0&&advance<=dt/1000+3){
        if(finite(prev.first)&&finite(s.first)&&prev.first<prev.time&&s.first-prev.first>=2){count++;evicted=true;lastEvent="inicio del búfer avanzó "+Math.round(s.first-prev.first)+" s (evicción observada)";}
        else if(prev.behind-s.behind>=2){count++;evicted=true;lastEvent="reducción observada de "+Math.round(prev.behind-s.behind)+" s (evicción del motor)";}
      }
      var peak=account(a,s,info),estimate=bytesEstimate(s,peak);
      var evidence=engineEvidence(v,a.entry,info);
      last={kind:a.kind,sampledAt:now,engine:evidence.name,evidence:evidence,first:s.first,end:s.end,proposed:null,ramp:false,behind:s.behind,ahead:s.ahead,otherFuture:s.otherFuture,ranges:s.ranges,frames:s.frames,drops:s.drops,mib:estimate,ready:v.readyState,protected:0,projection:null,budget:null,margin:null,limited:false,applied:a.applied?clone(a.applied):null,verified:false,effective:null,frontSensitive:false};
      history[head]=[Math.round(s.behind),Math.round(s.ahead)];head=(head+1)%60;historyVersion++;
      a.previous=s;a.at=now;
      var duration=v.duration,normal=v.playbackRate===1&&v.readyState>=3&&w.navigator.onLine!==false,
          nearEnd=finite(duration)&&duration-s.time<30&&a.kind!=="live",
          adequate=info?Math.max(8,info.target*2):8;
      // Scheduler lateness is not proof of a stalled media clock. Restart the
      // evidence baseline while keeping a known safe policy if playback is healthy.
      if(prev&&(dt<5000||dt>20000||advance<0||advance>dt/1000+3)){
        a.healthy=0;a.sinceStable=0;a.eviction=false;
        if(dt>20000&&advance>=0&&advance<.5)a.lateStill++;else a.lateStill=0;
        if(!normal||s.ahead<adequate||a.lateStill>=2)fail("avance o reserva insuficiente");
        else lastPolicy="muestra tardía o salto: verificar de nuevo";
        schedule();return;
      }
      a.lateStill=0;
      if(!prev||advance<.5||!normal||s.ahead<adequate||nearEnd){
        if(prev&&(advance<.5||!normal||s.ahead<adequate))fail("avance o reserva insuficiente");
        else {a.healthy=0;a.sinceStable=0;a.eviction=false;if(nearEnd)restore("fin próximo");}
        schedule();return;
      }
      a.stall=false;a.briefWaiting=false;a.healthy+=dt;
      // Frame evidence is optional on old LG, never treated as proof of display.
      var badFrames=prev.frames!==null&&s.frames!==null&&(s.frames<=prev.frames||prev.drops!==null&&s.drops!==null&&s.drops-prev.drops>=s.frames-prev.frames);
      if(badFrames||!info){a.sinceStable=0;a.eviction=false;}else a.sinceStable+=dt;
      if(badFrames&&a.applied){a.frameBad++;if(a.frameBad>=2){fail("avance o reserva insuficiente");schedule();return;}}else a.frameBad=0;
      if(evicted&&a.applied&&!badFrames)a.eviction=true;
      var sessionBlocked=a.entry&&blocked.has(a.entry)||info&&unrestored.has(info.c);
      if(!info||settings.mode==="observe"||sessionBlocked||!saved){lastPolicy=sessionBlocked?"protección activa hasta nueva calibración":!info?temporarilyUnknown?"nivel temporalmente no disponible":"solo observación: "+evidence.name:!saved?"almacenamiento no disponible":"solo observación";schedule();return;}
      var p=settings.mode==="auto"?settings.learned[a.kind]:settings.fallback[a.kind]?stableProfile(a.kind):settings.profiles[a.kind];
      if(!a.original){a.config=info.c;a.key=info.key;a.original={rear:info.c[info.key],future:info.c.maxBufferLength};}
      if(a.applied&&(a.config[a.key]!==a.applied.rear||a.config.maxBufferLength!==a.applied.future)){
        restore("configuración externa modificada");blocked.add(info.entry);schedule();return;
      }
      // If the site enables front flushing mid-session after a manual increase,
      // restore native future setting and stop changing it on this generation.
      if(a.applied&&a.applied.future!==a.original.future&&finite(info.c.frontBufferFlushThreshold)&&info.c.frontBufferFlushThreshold>0){
        restore("protección: limpieza futura del sitio activa");blocked.add(info.entry);schedule();return;
      }
      var proposed=plan(p,s,info,a.original,peak);last.protected=proposed.reserve;last.projection=proposed.projection;last.budget=proposed.budget;last.margin=proposed.margin;last.limited=proposed.limited||estimate!==null&&estimate>p.mib;last.effective=proposed.effective;last.frontSensitive=proposed.frontSensitive;
      if(rearLimit(a.original.rear)<proposed.reserve){restore("reserva original del sitio inferior al mínimo propio; solo observación");schedule();return;}
      last.proposed={rear:proposed.rear,future:proposed.future};
      // Large pre-existing backlogs are not flushed all at once. Stage only on
      // observed range advancement; cap work by segment duration and estimated bytes.
      // If the budget cannot outrun playback, leave this source to its own engine.
      var excess=Math.max(0,s.behind-proposed.rear),chunk=Math.min(180,p.period*2+Math.ceil(info.target*2),peak?Math.floor(96*1048576*8/peak)-Math.ceil(info.target*2):0);
      if((!a.applied||proposed.rear<a.applied.rear)&&(excess>300||peak&&excess*peak/8/1048576>96))a.ramp=true;
      last.ramp=a.ramp;
      if(a.ramp&&a.rampCount>0&&a.applied&&a.applied.rear>proposed.rear){
        if(a.rampFirst!==null&&finite(s.first)&&s.first>a.rampFirst+1){a.rampFirst=s.first;a.rampAt=now;}
        if(now-a.rampAt>Math.max(90000,p.period*3000)){restore("rampa sin evicción comprobada; solo observación");blocked.add(info.entry);schedule();return;}
      }
      if(a.healthy>=60000&&now-a.lastTune>=p.period*1000&&!badFrames){
        a.lastTune=now;
        if(a.ramp){
          if(chunk<=p.period+info.target||!finite(s.first)){
            // Do not discard an already safe cap on ABR pressure. A fresh late
            // association without budget stays passive; an existing policy is kept.
            if(a.applied){a.ramp=false;a.rampCount=0;last.ramp=false;proposed.rear=a.applied.rear;proposed.future=Math.min(a.applied.future,proposed.future);}
            else {lastPolicy="acumulación extensa: aplicar en próxima fuente";blocked.add(info.entry);schedule();return;}
          }else{
          if(a.rampCount>0&&a.applied&&a.applied.rear>proposed.rear&&!a.eviction){lastPolicy="rampa: esperar evicción observada";schedule();return;}
          var stage=Math.max(proposed.rear,Math.ceil(s.behind-chunk));
          if(a.applied)stage=Math.min(a.applied.rear,stage);
          proposed.rear=Math.min(rearLimit(a.original.rear),stage);
          // During the ramp keep the original future policy; never increase load.
          proposed.future=a.original.future;
          if(proposed.rear<=last.proposed.rear){a.ramp=false;a.rampCount=0;}
          }
        }
        if(!a.applied||a.applied.rear!==proposed.rear||a.applied.future!==proposed.future){
          if(!a.applied&&proposed.rear===a.original.rear&&proposed.future===a.original.future){lastPolicy="política original suficiente";schedule();return;}
          if(info.h.media!==v||v.seeking||v.paused||d.hidden){schedule();return;}
          if(!a.applied&&(info.c[info.key]!==a.original.rear||info.c.maxBufferLength!==a.original.future)){blocked.add(info.entry);schedule();return;}
          a.applied={rear:proposed.rear,future:proposed.future};
          try{info.c[info.key]=proposed.rear;info.c.maxBufferLength=proposed.future;if(info.c[info.key]!==proposed.rear||info.c.maxBufferLength!==proposed.future)throw Error("readback");}catch(_){fail("configuración no disponible");schedule();return;}
          a.sinceStable=0;a.eviction=false;if(a.ramp){a.rampCount++;a.rampAt=now;a.rampFirst=s.first;}lastPolicy=a.ramp?"rampa HLS aplicada":"política HLS aplicada";
        }
      }
      if(a.applied){
        last.applied=clone(a.applied);
        var within=!a.ramp&&s.behind<=a.applied.rear+proposed.margin&&estimate!==null&&estimate<=p.mib&&!proposed.limited&&!badFrames;
        if(!within)a.sinceStable=0;
        last.verified=within&&a.eviction;last.ramp=a.ramp;
        if(!within)lastPolicy=a.ramp?"rampa progresiva; objetivo aún no alcanzado":badFrames?"contador de frames sin avance; aprendizaje suspendido":s.behind>a.applied.rear+proposed.margin?"limpieza aún no verificada":"presión estimada; reserva prioritaria";
        else lastPolicy=last.verified?"limpieza observada; política HLS aplicada":"política HLS aplicada; pendiente de verificar limpieza";
      }
      if(a.applied&&last.verified&&a.sinceStable>=600000&&now-lastWrite>=600000){
        var stable=clone(p);stable.behind=Math.max(FLOORS[a.kind],Math.min(1800,Math.round(a.applied.rear)));
        stable.future=Math.max(30,Math.min(90,Math.round(a.applied.future)));
        if(validProfile(stable,a.kind)){var changed=!settings.confirmed[a.kind]||JSON.stringify(settings.stable[a.kind])!==JSON.stringify(stable)||settings.mode==="auto"&&JSON.stringify(settings.learned[a.kind])!==JSON.stringify(stable);settings.stable[a.kind]=stable;settings.confirmed[a.kind]=true;if(settings.mode==="auto")settings.learned[a.kind]=clone(stable);if(changed)persist();lastWrite=now;}
      }
      schedule();
    }catch(_){suspend("medición no disponible");}
  }
  function sharedSample(v,s){
    if(stopped||d.hidden||settings.mode==="off")return;
    if(!active||active.v!==v){activity();if(!active||active.v!==v)return;}
    stopTimer();tick(s?{time:s[0],behind:s[1],ahead:s[2],otherFuture:s[3],first:s[4],end:s[5],ranges:s[6],frames:s[7]>0?s[7]:null,drops:s[7]>0?s[8]:null}:null);
  }
  function clockChanged(v,owned){
    if(owned)sharedOwner=v;else if(sharedOwner===v)sharedOwner=null;
    if(active&&active.v===v){if(owned)stopTimer();else schedule();}
  }
  function activity(ev){
    if(stopped||d.hidden||settings.mode==="off")return;
    hook();
    if(ev&&ev.target&&ev.target.tagName==="VIDEO"){
      var name=ev.type,v=ev.target;
      if(name==="emptied")rateMemory.delete(v);
      if(active&&active.v===v){
        if(/^(pause|seeking|ended|error|emptied|loadstart)$/.test(name)){
          if(name==="error"&&active.src===v.currentSrc&&active.entry===binding(v))fail(name);
          suspend("transición: "+name);return;
        }
        if(name==="waiting"||name==="stalled"){
          if(active.src!==v.currentSrc||active.entry!==binding(v)){suspend("transición de fuente");return;}
          var s;try{s=ranges(v);}catch(_){}
          var adequate=active.info?Math.max(8,active.info.target*2):8;
          if(!s||s.ahead<adequate||v.error||w.navigator.onLine===false)fail(name);
          else if(name==="waiting"){
            // A single transient waiting event with a healthy contiguous reserve is not
            // evidence of starvation. The existing 10s passive sample confirms real
            // lack of progress/readyState, without adding any timer or retry.
            if(!active.briefWaiting){briefWaits++;active.briefWaiting=true;}
          }
          return;
        }
        if(name==="playing")active.briefWaiting=false;
      }
      if(name!=="playing"&&name!=="seeked"&&name!=="canplay")return;
    }
    try{var x=getTarget();if(x&&!x.video.paused&&!x.video.ended&&!x.video.error&&!x.video.seeking&&(!ev||!ev.target||ev.target.tagName!=="VIDEO"||ev.target===x.video)){attach(x.video,x.kind);}else if(active&&!x)suspend("sin ámbito activo");}catch(_){}
  }
  function hook(){
    if(settings.mode==="off"||stopped)return;
    var H=w.Hls;
    if(!H||H.version!=="1.5.20"||!H.prototype||typeof H.prototype.attachMedia!=="function")return;
    if(patched&&patched.proto===H.prototype)return;
    unhook();
    var proto=H.prototype,desc=Object.getOwnPropertyDescriptor(proto,"attachMedia");if(!desc||!desc.writable||typeof desc.value!=="function")return;
    var original=desc.value;
    function wrapped(v){
      // Original method is called exactly once with the original this/arguments and its original exception semantics.
      var result=original.apply(this,arguments);
      try{remember(this,v);}catch(_){}
      return result;
    }
    try{Object.defineProperty(proto,"attachMedia",Object.assign({},desc,{value:wrapped}));patched={proto:proto,desc:desc,fn:wrapped};}catch(_){}
  }
  function unhook(){
    releaseProbe();if(!patched)return;
    try{if(patched.proto.attachMedia===patched.fn)Object.defineProperty(patched.proto,"attachMedia",patched.desc);}catch(_){}
    patched=null;
  }
  function releaseEarly(){
    if(!early)return;var x=early;early=null;
    try{var dsc=Object.getOwnPropertyDescriptor(w,"Hls");if(dsc&&dsc.set===x.set)delete w.Hls;}catch(_){}
  }
  function watchEarly(){
    if(settings.mode==="off"||d.readyState!=="loading"||"Hls" in w||early)return;
    var setter=function(value){releaseEarly();Object.defineProperty(w,"Hls",{value:value,writable:true,configurable:true,enumerable:true});hook();};
    try{Object.defineProperty(w,"Hls",{configurable:true,enumerable:false,get:function(){return undefined;},set:setter});early={set:setter};}catch(_){}
  }
  function scriptLoaded(ev){if(ev.target&&ev.target.tagName==="SCRIPT")hook();}
  function visibility(){if(d.hidden){suspend("documento oculto");unmount();}else if(!stopped){hook();activity();}}
  function hide(){stopped=true;suspend("documento suspendido");unmount();releaseEarly();unhook();unwatchMedia();}
  function show(){stopped=false;if(settings.mode!=="off")watchMedia();hook();activity();}
  function mode(m){
    if(MODES.indexOf(m)<0)return;
    suspend("modo cambiado");settings.mode=m;persist();blocked=new WeakSet();
    if(m==="off"){releaseEarly();unhook();unwatchMedia();}else {watchMedia();hook();watchEarly();activity();}
  }
  function update(k,field,value){
    if(KINDS.indexOf(k)<0||["behind","future","period","mib"].indexOf(field)<0)return false;
    var p=clone(settings.mode==="auto"?settings.learned[k]:settings.profiles[k]);if(saved&&settings.mode==="manual"&&!settings.fallback[k]&&p[field]===value)return true;p[field]=value;if(!validProfile(p,k))return false;
    var rearm=!active||active.kind===k||settings.mode!=="manual";if(rearm)suspend("calibración modificada");settings.profiles[k]=p;settings.fallback[k]=false;settings.mode="manual";persist();if(rearm)blocked=new WeakSet();hook();activity();return true;
  }
  function recover(k,factory){
    if(KINDS.indexOf(k)<0)return;
    var rearm=!active||active.kind===k;if(rearm)suspend("calibración restaurada");
    var p=clone(factory?FACTORY[k]:stableProfile(k));settings.profiles[k]=clone(p);settings.learned[k]=clone(p);settings.fallback[k]=false;
    if(factory){settings.stable[k]=clone(p);settings.confirmed[k]=false;}persist();if(rearm)blocked=new WeakSet();hook();activity();
  }
  function snapshot(light){
    var samples=[];if(light!==true)for(var i=0;i<history.length;i++)samples.push(history[(head+60-history.length+i)%60].slice());
    return {settings:clone(settings),saved:saved,status:lastPolicy,current:last?clone(last):null,samples:samples,evictions:count,lastEvent:lastEvent,interruptions:interruptionCount,briefWaits:briefWaits,rollbacks:rollbacks,active:!!active,hook:!!patched,restoreFailures:restoreFailures,restoreWarning:restoreWarning,restorePending:!!(active&&active.config&&unrestored.has(active.config)),retired:retired,sharedTicks:sharedTicks,localTicks:localTicks,historyVersion:historyVersion};
  }
  function unmount(){if(uiTimer)w.clearTimeout(uiTimer);uiTimer=0;ui=null;}
  function render(body,make,button,rerender){
    unmount();var fields=["behind","future","period","mib"],labels=["Reserva posterior","Objetivo futuro mínimo HLS","Intervalo de calibración","Objetivo estimado de memoria"],
      steps=[30,15,10,64],units=[" s"," s"," s"," MiB"],mins=[FLOORS[selectedProfile],30,20,128],maxs=[1800,90,120,768],
      p=settings.mode==="auto"?settings.learned[selectedProfile]:settings.profiles[selectedProfile],
      profileNames={live:"Directo",film:"Películas",series:"Series"},modeNames={off:"Desactivado",observe:"Observación",auto:"Automático",manual:"Manual protegido"};
    function redraw(fn){return function(){var ix=Array.prototype.indexOf.call(body.querySelectorAll("button"),d.activeElement);fn();rerender(ix);};}
    var dashboard=make("div",null,"flex:none;padding:.55em;background:#172e25;border-radius:8px;display:flex;flex-direction:column;gap:.45em");
    var status=make("div","", "white-space:pre-wrap;font:400 .85em/1.35 Arial,sans-serif;");
    var track=make("div",null,"display:flex;height:1.2em;overflow:hidden;border-radius:.3em;background:#304137;");
    var spans=["#b77925","#6a9cdb","#a4d836","#72806d"].map(function(color){var el=make("div",null,"background:"+color+";width:0%;height:100%");track.appendChild(el);return el;});
    var legend=make("div","", "font:400 .76em/1.2 Arial,sans-serif;");
    var graph=make("div",null,"display:flex;align-items:flex-end;gap:1px;height:2em;background:#18241f;overflow:hidden;");
    var rearGraph=make("div",null,"display:flex;align-items:flex-end;gap:1px;height:2em;background:#18241f;overflow:hidden;");
    var columns=[],rearColumns=[];for(var j=0;j<60;j++){var col=make("div",null,"flex:1;background:#a4d836;height:0%;");graph.appendChild(col);columns.push(col);var rc=make("div",null,"flex:1;background:#6a9cdb;height:0%;");rearGraph.appendChild(rc);rearColumns.push(rc);}
    var rearLabel=make("div","Anterior", "font:400 .76em/1.2 Arial,sans-serif;"),futureLabel=make("div","Futuro", "font:400 .76em/1.2 Arial,sans-serif;");
    dashboard.append(status,track,legend,rearLabel,rearGraph,futureLabel,graph);body.appendChild(dashboard);
    body.appendChild(button("Modo: "+modeNames[settings.mode],"OK: cambiar · desactivar libera nuestra intervención",redraw(function(){mode(MODES[(MODES.indexOf(settings.mode)+1)%MODES.length]);})));
    body.appendChild(button("Perfil: "+profileNames[selectedProfile],settings.mode==="manual"&&settings.fallback[selectedProfile]?"Protección: se usará la calibración estable; modificar para reactivar la manual":"OK: cambiar perfil de calibración",redraw(function(){selectedProfile=KINDS[(KINDS.indexOf(selectedProfile)+1)%3];})));
    fields.forEach(function(field,i){
      var b=button(labels[i]+": "+p[field]+units[i],i===3?"Estimación, no límite real de RAM":"Izquierda / derecha: ajustar · OK: aumentar",redraw(function(){var val=(settings.mode==="auto"?settings.learned:settings.profiles)[selectedProfile][field]+steps[i];update(selectedProfile,field,val>maxs[i]?mins[i]:val);}));
      b.setAttribute("data-buffer-field",field);
      b.addEventListener("epic-buffer-step",function(ev){var current=(settings.mode==="auto"?settings.learned:settings.profiles)[selectedProfile][field],val=Math.max(mins[i],Math.min(maxs[i],current+ev.detail*steps[i]));if(val!==current)redraw(function(){update(selectedProfile,field,val);})();});
      body.appendChild(b);
    });
    body.appendChild(button("Recuperar última calibración estable",null,redraw(function(){recover(selectedProfile,false);})));
    body.appendChild(button("Restablecer valores recomendados",null,redraw(function(){recover(selectedProfile,true);})));
    ui={body:body};var paintedVersion=-1,previousWidths=[],previousStatus="",previousLegend="";
    function paint(){
      if(!ui||ui.body!==body||!body.isConnected||d.hidden)return;
      var x=snapshot(paintedVersion===historyVersion),s=x.current, b=s?s.behind:0,a=s?s.ahead:0,protectedRear=s&&s.applied?Math.min(b,s.applied.rear):0,allowed=s&&s.applied?Math.max(0,b-protectedRear):0,other=s?s.otherFuture:0,total=Math.max(1,b+a+other);
      var text=(s?profileNames[s.kind]+" · "+s.engine+" · ready "+s.ready+" · muestra hace "+Math.max(0,Math.floor((clock()-s.sampledAt)/1000))+" s":"Sin vídeo activo")+"\n"+x.status+" · "+(x.saved?"ajustes locales guardados":"sin persistencia")+"\n"+
        (s?"Búfer anterior "+b.toFixed(1)+" s · futuro "+a.toFixed(1)+" s"+(s.otherFuture>0?" · otros rangos futuros "+s.otherFuture.toFixed(1)+" s":"")+" · memoria estimada "+(s.mib===null?"N/D":s.mib+" MiB")+"\nFuente: "+s.evidence.source+" · HLS nativo compatible: "+(s.evidence.native?"sí":"no/ N/D")+" · MSE: "+(s.evidence.mse?"asociado ("+s.evidence.tracks+" pistas)":"no asociado")+" · HLS: "+(s.evidence.hls||"N/D")+" · compilación: "+s.evidence.build+"\nInicio/fin de rangos: "+(finite(s.first)?s.first.toFixed(1):"N/D")+" / "+(finite(s.end)?s.end.toFixed(1):"N/D")+" s · objetivo posterior: "+(s.proposed?s.proposed.rear+" s":"N/D")+" · aplicado: "+(s.applied?s.applied.rear+" s":"ninguno")+(s.ramp?" · rampa progresiva":"")+"\nPrevisión de ventana "+(s.projection===null?"N/D":s.projection+" / "+s.budget+" MiB · margen "+s.margin+" s"+(s.limited?" · límite orientativo superado: reserva prioritaria":""))+"\nFrames "+(s.frames===null?"N/D":s.frames)+" · descartes "+(s.drops===null?"N/D":s.drops):"")+"\nIntervalos con evicción observada (sesión) "+x.evictions+" · incidencias "+x.interruptions+" · esperas con reserva "+x.briefWaits+" · retrocesos "+x.rollbacks+"\n"+x.lastEvent+(s&&s.applied?" · "+(s.verified?"limpieza comprobada":"limpieza pendiente"):"")+(s&&s.effective!==null?" · futuro efectivo estimado "+Math.round(s.effective)+" s":"")+(s&&s.frontSensitive?" · ajuste futuro protegido":"")+(x.restoreWarning?"\nAviso: una restauración no se pudo completar en esta sesión.":"")+(x.settings.incident?"\nÚltima protección guardada: "+profileNames[x.settings.incident.kind]+" · "+x.settings.incident.reason:"");if(text!==previousStatus){status.textContent=text;previousStatus=text;}
      var rearColor=s&&s.applied?"#6a9cdb":"#72806d";if(spans[1].getAttribute("data-color")!==rearColor){spans[1].style.background=rearColor;spans[1].setAttribute("data-color",rearColor);}
      [100*allowed/total,100*(b-allowed)/total,100*a/total,100*other/total].forEach(function(value,i){if(previousWidths[i]!==value){spans[i].style.width=value+"%";previousWidths[i]=value;}});
      var label=(s&&s.applied?"Exceso sobre límite aplicado "+allowed.toFixed(1)+" s · reserva posterior "+(b-allowed).toFixed(1)+" s":"Anterior sin control "+b.toFixed(1)+" s · eliminable N/D")+" · futuro "+a.toFixed(1)+" s"+(other>0?" · futuro discontinuo "+other.toFixed(1)+" s":"");if(label!==previousLegend){legend.textContent=label;previousLegend=label;}
      if(paintedVersion!==x.historyVersion){paintedVersion=x.historyVersion;var max=Math.max(30,x.samples.reduce(function(m,v){return Math.max(m,v[1]);},0));var rearMax=Math.max(30,x.samples.reduce(function(m,v){return Math.max(m,v[0]);},0));columns.forEach(function(c,i){var h=(x.samples[i]?100*x.samples[i][1]/max:0)+"%";if(c.style.height!==h)c.style.height=h;var rh=(x.samples[i]?100*x.samples[i][0]/rearMax:0)+"%";if(rearColumns[i].style.height!==rh)rearColumns[i].style.height=rh;});var rl="Anterior · escala 0–"+rearMax+" s",fl="Futuro · escala 0–"+max+" s";if(rearLabel.textContent!==rl)rearLabel.textContent=rl;if(futureLabel.textContent!==fl)futureLabel.textContent=fl;}
      uiTimer=w.setTimeout(paint,5000);
    }
    paint();
  }
  var api=Object.freeze({snapshot:snapshot,mode:mode,update:update,recover:recover,render:render,unmount:unmount,activity:activity,sharedSample:sharedSample,clockChanged:clockChanged});
  if(install){
    Object.defineProperty(w,"__epicBufferControl",{value:api});
    d.addEventListener("load",scriptLoaded,true);d.addEventListener("DOMContentLoaded",function(){releaseEarly();hook();activity();},{once:true});
    ["playing","seeked","canplay","pause","seeking","ended","error","waiting","stalled","emptied","loadstart"].forEach(function(ev){d.addEventListener(ev,activity,true);});
    d.addEventListener("visibilitychange",visibility);d.addEventListener("freeze",hide);d.addEventListener("resume",show);
    w.addEventListener("pagehide",hide);w.addEventListener("pageshow",show);if(settings.mode!=="off")watchMedia();hook();watchEarly();
  }
  return api;
});
