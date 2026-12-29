/* Epic Buffer Control — versioned policy, no network/decoder or SourceBuffer commands.
   The only actuator is the existing HLS.js 1.5.20 buffer-controller configuration. */
(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory;
  else if(root.top===root&&root.location.origin==="https://epictvparaiphone.top"&&!root.__epicBufferControl){
    try{factory(root,true);}catch(_){}
  }
})(typeof window==="object"?window:this,function(w,install){
  "use strict";
  var d=w.document,KEY="__epic_own_buffer_v001",KINDS=["live","film","series"],
      MODES=["off","observe","auto","manual"],FLOORS={live:90,film:240,series:180},
      FACTORY={live:{behind:180,future:30,period:30,mib:192},film:{behind:600,future:30,period:60,mib:384},series:{behind:480,future:30,period:60,mib:320}},
      mapping=new WeakMap(),patched=null,active=null,timer=0,uiTimer=0,stopped=false,ui=null,
      saved=true,settings=load(),history=[],head=0,last=null,lastPolicy="sin vídeo",lastEvent="sin limpieza constatada",
      count=0,rollbacks=0,interruptionCount=0,retired=0,candidate=null,lastWrite=0,blocked=new WeakSet(),
      selectedProfile="live",clock=function(){return w.performance.now();};
  function clone(x){return JSON.parse(JSON.stringify(x));}
  function whole(x,lo,hi){return typeof x==="number"&&isFinite(x)&&Math.floor(x)===x&&x>=lo&&x<=hi;}
  function validProfile(x,k){return x&&whole(x.behind,FLOORS[k],1800)&&whole(x.future,30,90)&&whole(x.period,20,120)&&whole(x.mib,128,768);}
  function blank(){return {schema:1,mode:"auto",profiles:clone(FACTORY),stable:clone(FACTORY),learned:clone(FACTORY),fallback:{live:false,film:false,series:false}};}
  function load(){
    var p=blank();
    try{
      var raw=w.localStorage.getItem(KEY);if(!raw)return p;
      if(raw.length>4096)return p;
      var x=JSON.parse(raw);if(!x||x.schema!==1||MODES.indexOf(x.mode)<0)return p;
      p.mode=x.mode;
      KINDS.forEach(function(k){["profiles","stable","learned"].forEach(function(f){if(x[f]&&validProfile(x[f][k],k))p[f][k]=clone(x[f][k]);});if(x.fallback&&x.fallback[k]===true)p.fallback[k]=true;});
    }catch(_){saved=false; p.mode="observe";}
    return p;
  }
  function persist(){
    try{w.localStorage.setItem(KEY,JSON.stringify(settings));saved=true;}catch(_){saved=false;}
  }
  function finite(x){return typeof x==="number"&&isFinite(x);}
  function ranges(v){
    var t=v.currentTime,b=v.buffered,behind=0,ahead=0;
    if(!finite(t)||!b||b.length>32)return null;
    for(var i=0;i<b.length;i++){var a=b.start(i),z=b.end(i);if(!finite(a)||!finite(z)||a<0||z<a)return null;behind+=Math.max(0,Math.min(z,t)-a);if(a<=t&&t<=z)ahead=z-t;}
    var q;try{q=v.getVideoPlaybackQuality&&v.getVideoPlaybackQuality();}catch(_){}
    var frames=q&&q.totalVideoFrames||v.webkitDecodedFrameCount, drops=q&&q.totalVideoFrames>0?q.droppedVideoFrames:v.webkitDroppedFrameCount;
    return {time:t,behind:behind,ahead:ahead,ranges:b.length,frames:finite(frames)&&frames>0?frames:null,drops:finite(frames)&&frames>0&&finite(drops)?drops:null};
  }
  function getTarget(){
    // Only the foreground full-screen adaptation, not unrelated previews or hidden videos.
    var a=w.__epicTV004;if(!a||typeof a.bufferTarget!=="function")return null;
    var x=a.bufferTarget();return x&&x.video&&KINDS.indexOf(x.kind)>=0?x:null;
  }
  function hlsInfo(v,k){
    var h=mapping.get(v);
    if(!h||h.media!==v||!h.config)return null;
    var levels=h.levels,level=levels&&levels[h.currentLevel],detail=level&&level.details;
    if(!detail||typeof detail.live!=="boolean"||detail.live!==(k==="live"))return null;
    var dur=detail.levelTargetDuration||detail.targetduration;
    if(!finite(dur)||dur<=0||dur>60)return null;
    var c=h.config,key=k==="live"&&c.liveBackBufferLength!=null?"liveBackBufferLength":"backBufferLength";
    var a=Object.getOwnPropertyDescriptor(c,key),b=Object.getOwnPropertyDescriptor(c,"maxBufferLength");
    if(!a||!a.writable||!("value" in a)||!(a.value===Infinity||finite(a.value)&&a.value>=0)||!b||!b.writable||!("value" in b)||!finite(b.value)||b.value<=0)return null;
    return {h:h,c:c,key:key,target:dur,bitrate:finite(level.bitrate)&&level.bitrate>0?level.bitrate:null};
  }
  function bytesEstimate(s,info){return info&&info.bitrate?Math.round((s.behind+s.ahead)*info.bitrate/8/1048576):null;}
  function plan(p,s,info,original){
    // User values are requests, never below a conservative reserve or above the site's existing cap.
    var floor=Math.max(FLOORS[active.kind],Math.ceil(info.target*8),Math.ceil(s.ahead*2));
    var requested=Math.max(p.behind,floor),estimate=bytesEstimate(s,info);
    if(estimate!==null&&estimate>p.mib){
      var seconds=p.mib*1048576*8/info.bitrate-s.ahead;
      requested=Math.max(floor,Math.min(requested,Math.floor(seconds)));
    }
    var rear=Math.min(original.rear,requested);
    // Avoid rear-window oscillation across successive pressure samples. Safety floor can only increase it.
    if(active.applied)rear=Math.min(original.rear,Math.max(floor,Math.min(active.applied.rear,rear)));
    // Future is minimum HLS.js target, not a hard cap; never evict future or reduce site's floor.
    var cap=info.c.maxMaxBufferLength;
    var future=settings.mode==="manual"&&estimate!==null&&estimate<p.mib&&finite(cap)&&cap>=original.future?Math.min(cap,Math.max(original.future,p.future)):original.future;
    if(active.applied)future=Math.min(active.applied.future,future);
    return {rear:rear,future:future,reserve:floor,estimate:estimate};
  }
  function restore(reason){
    var a=active;if(!a||!a.applied)return;
    try{
      if(a.config[a.key]===a.applied.rear)a.config[a.key]=a.original.rear;
      if(a.config.maxBufferLength===a.applied.future)a.config.maxBufferLength=a.original.future;
    }catch(_){}
    a.applied=null;if(last)last.applied=null;lastPolicy=reason;
  }
  function clearActive(reason){restore(reason);if(active)retired++;active=null;candidate=null;last=null;lastPolicy=reason;}
  function stopTimer(){if(timer)w.clearTimeout(timer);timer=0;}
  function schedule(){if(!timer&&!stopped&&!d.hidden&&settings.mode!=="off"&&active){
    var a=active;timer=w.setTimeout(function(){timer=0;if(active===a)tick();else schedule();},10000);
  }}
  function attach(v,k){
    if(active&&active.v===v&&active.kind===k)return;
    clearActive("cambio de reproducción");history=[];head=0;last=null;
    active={v:v,kind:k,previous:null,at:clock(),healthy:0,sinceStable:0,lastTune:-Infinity,config:null,applied:null,original:null,info:null,stall:false,src:v.currentSrc};
    schedule();
  }
  function suspend(reason){stopTimer();clearActive(reason);}
  function fail(reason){
    if(!active)return;
    if(!active.stall){interruptionCount++;active.stall=true;}
    active.healthy=0;active.sinceStable=0;
    if(active.applied){
      restore("protección: "+reason);rollbacks++;if(active.info)blocked.add(active.info.h);
      if(settings.mode==="auto"){settings.learned[active.kind]=clone(settings.stable[active.kind]);persist();}
      else if(settings.mode==="manual"){settings.fallback[active.kind]=true;persist();}
    }else lastPolicy="protección: "+reason;
  }
  function tick(){
    var a=active;if(!a)return;
    try{
      var target=getTarget(),v=a.v,now=clock();
      if(stopped||d.hidden||settings.mode==="off"||!target||target.video!==v||target.kind!==a.kind||!v.isConnected||v.ended||v.error||v.paused||v.seeking){suspend("reproducción no elegible");return;}
      if(a.src!==v.currentSrc){if(a.info)blocked.add(a.info.h);suspend("fuente sustituida");return;}
      var s=ranges(v),info=hlsInfo(v,a.kind),dt=now-a.at;
      if(!s){fail("rangos no disponibles");schedule();return;}
      if(a.info&&(!info||a.info.h!==info.h||a.info.c!==info.c||a.info.key!==info.key)){restore("motor sustituido");a.original=null;a.config=null;a.healthy=0;a.sinceStable=0;candidate=null;}
      a.info=info;
      var prev=a.previous,advance=prev?s.time-prev.time:0;
      if(prev&&prev.behind-s.behind>=2&&advance>=0&&advance<=dt/1000+3){count++;lastEvent="reducción observada de "+Math.round(prev.behind-s.behind)+" s (evicción del motor)";}
      var estimate=bytesEstimate(s,info);
      last={kind:a.kind,engine:info?"HLS.js 1.5.20":"nativo / MSE no controlado",behind:s.behind,ahead:s.ahead,ranges:s.ranges,frames:s.frames,drops:s.drops,mib:estimate,ready:v.readyState,protected:0,applied:null};
      history[head]=[Math.round(s.behind),Math.round(s.ahead)];head=(head+1)%60;
      a.previous=s;a.at=now;
      var duration=v.duration,normal=v.playbackRate===1&&v.readyState>=3&&w.navigator.onLine!==false,
          nearEnd=finite(duration)&&duration-s.time<30&&a.kind!=="live",
          adequate=info?Math.max(8,info.target*2):8;
      if(!prev||dt<5000||dt>20000||advance<.5||advance>dt/1000+3||!normal||s.ahead<adequate||nearEnd){
        if(prev&&(dt>20000||advance<.5||!normal||s.ahead<adequate||advance>dt/1000+3))fail("avance o reserva insuficiente");
        else {restore("esperando estabilidad");a.healthy=0;a.sinceStable=0;}
        schedule();return;
      }
      a.stall=false;a.healthy+=dt;a.sinceStable+=dt;
      var sessionBlocked=info&&blocked.has(info.h);
      if(!info||settings.mode==="observe"||sessionBlocked||!saved){lastPolicy=sessionBlocked?"protección activa hasta nueva calibración":!info?"solo observación: motor sin control":!saved?"almacenamiento no disponible":"solo observación";schedule();return;}
      var p=settings.mode==="auto"?settings.learned[a.kind]:settings.fallback[a.kind]?settings.stable[a.kind]:settings.profiles[a.kind];
      if(!a.original){a.config=info.c;a.key=info.key;a.original={rear:info.c[info.key],future:info.c.maxBufferLength};}
      if(a.applied&&(a.config[a.key]!==a.applied.rear||a.config.maxBufferLength!==a.applied.future)){
        restore("configuración externa modificada");blocked.add(info.h);schedule();return;
      }
      var proposed=plan(p,s,info,a.original);last.protected=proposed.reserve;
      if(a.original.rear<proposed.reserve){restore("reserva original del sitio inferior al mínimo propio; solo observación");schedule();return;}
      if(a.healthy>=60000&&now-a.lastTune>=p.period*1000){
        a.lastTune=now;
        if(!a.applied||a.applied.rear!==proposed.rear||a.applied.future!==proposed.future){
          if(!a.applied&&proposed.rear===a.original.rear&&proposed.future===a.original.future){lastPolicy="política original suficiente";schedule();return;}
          // Do not change a site's finite more conservative rear policy. No direct flush.
          if(info.h.media!==v||v.seeking||v.paused||d.hidden){schedule();return;}
          if(!a.applied&&(info.c[info.key]!==a.original.rear||info.c.maxBufferLength!==a.original.future)){blocked.add(info.h);schedule();return;}
          a.applied={rear:proposed.rear,future:proposed.future};
          try{info.c[info.key]=proposed.rear;info.c.maxBufferLength=proposed.future;}catch(_){fail("configuración no disponible");schedule();return;}
          a.sinceStable=0;lastPolicy="política HLS aplicada";
        }
      }
      if(a.applied)last.applied={rear:a.applied.rear,future:a.applied.future};
      // Auto learning only after ten uninterrupted minutes of applied policy; bounded and no forward shrink.
      if(a.applied&&a.sinceStable>=600000&&now-lastWrite>=600000){
        var stable=clone(p);stable.behind=Math.max(FLOORS[a.kind],Math.min(1800,Math.round(a.applied.rear)));
        stable.future=Math.max(30,Math.min(90,Math.round(a.applied.future)));
        if(validProfile(stable,a.kind)){var changed=JSON.stringify(settings.stable[a.kind])!==JSON.stringify(stable)||settings.mode==="auto"&&JSON.stringify(settings.learned[a.kind])!==JSON.stringify(stable);settings.stable[a.kind]=stable;if(settings.mode==="auto")settings.learned[a.kind]=clone(stable);if(changed)persist();lastWrite=now;}
      }
      schedule();
    }catch(_){suspend("medición no disponible");}
  }
  function activity(ev){
    if(stopped||d.hidden||settings.mode==="off")return;
    if(ev&&ev.target&&ev.target.tagName==="VIDEO"){
      var name=ev.type,v=ev.target;
      if(active&&active.v===v){
        if(/^(pause|seeking|ended|error|emptied|loadstart)$/.test(name)){if(name==="error")fail(name);suspend("transición: "+name);return;}
        if(name==="waiting"||name==="stalled"){var s;try{s=ranges(v);}catch(_){}if(name==="waiting"||!s||v.readyState<3||s.ahead<8)fail(name);return;}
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
      try{if(v&&v.tagName==="VIDEO"&&this.media===v)mapping.set(v,this);}catch(_){}
      return result;
    }
    try{Object.defineProperty(proto,"attachMedia",Object.assign({},desc,{value:wrapped}));patched={proto:proto,desc:desc,fn:wrapped};}catch(_){}
  }
  function unhook(){
    if(!patched)return;
    try{if(patched.proto.attachMedia===patched.fn)Object.defineProperty(patched.proto,"attachMedia",patched.desc);}catch(_){}
    patched=null;mapping=new WeakMap();
  }
  function scriptLoaded(ev){if(ev.target&&ev.target.tagName==="SCRIPT")hook();}
  function visibility(){if(d.hidden){suspend("documento oculto");unmount();}else if(!stopped){hook();activity();}}
  function hide(){stopped=true;suspend("documento suspendido");unmount();unhook();}
  function show(){stopped=false;hook();activity();}
  function mode(m){
    if(MODES.indexOf(m)<0)return;
    suspend("modo cambiado");settings.mode=m;persist();blocked=new WeakSet();
    if(m==="off")unhook();else {hook();activity();}
  }
  function update(k,field,value){
    if(KINDS.indexOf(k)<0||["behind","future","period","mib"].indexOf(field)<0)return false;
    var p=clone(settings.mode==="auto"?settings.learned[k]:settings.profiles[k]);p[field]=value;if(!validProfile(p,k))return false;
    suspend("calibración modificada");settings.profiles[k]=p;settings.fallback[k]=false;settings.mode="manual";persist();blocked=new WeakSet();hook();activity();return true;
  }
  function recover(k,factory){
    if(KINDS.indexOf(k)<0)return;
    suspend("calibración restaurada");
    var p=clone(factory?FACTORY[k]:settings.stable[k]);settings.profiles[k]=clone(p);settings.learned[k]=clone(p);settings.fallback[k]=false;
    if(factory)settings.stable[k]=clone(p);persist();blocked=new WeakSet();hook();activity();
  }
  function snapshot(){
    var samples=[];for(var i=0;i<history.length;i++)samples.push(history[(head+60-history.length+i)%60].slice());
    return {settings:clone(settings),saved:saved,status:lastPolicy,current:last?clone(last):null,samples:samples,evictions:count,lastEvent:lastEvent,interruptions:interruptionCount,rollbacks:rollbacks,active:!!active,hook:!!patched,retired:retired};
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
    var spans=["#b77925","#6a9cdb","#a4d836"].map(function(color){var el=make("div",null,"background:"+color+";width:0%;height:100%");track.appendChild(el);return el;});
    var legend=make("div","", "font:400 .76em/1.2 Arial,sans-serif;");
    var graph=make("div",null,"display:flex;align-items:flex-end;gap:1px;height:2.5em;background:#18241f;overflow:hidden;");
    var columns=[];for(var j=0;j<60;j++){var col=make("div",null,"flex:1;background:#a4d836;height:0%;");graph.appendChild(col);columns.push(col);}
    dashboard.append(status,track,legend,graph);body.appendChild(dashboard);
    body.appendChild(button("Modo: "+modeNames[settings.mode],"OK: cambiar · desactivar libera nuestra intervención",redraw(function(){mode(MODES[(MODES.indexOf(settings.mode)+1)%MODES.length]);})));
    body.appendChild(button("Perfil: "+profileNames[selectedProfile],settings.mode==="manual"&&settings.fallback[selectedProfile]?"Protección: se usará la calibración estable; modificar para reactivar la manual":"OK: cambiar perfil de calibración",redraw(function(){selectedProfile=KINDS[(KINDS.indexOf(selectedProfile)+1)%3];})));
    fields.forEach(function(field,i){
      var b=button(labels[i]+": "+p[field]+units[i],i===3?"Estimación, no límite real de RAM":"Izquierda / derecha: ajustar · OK: aumentar",redraw(function(){var val=(settings.mode==="auto"?settings.learned:settings.profiles)[selectedProfile][field]+steps[i];update(selectedProfile,field,val>maxs[i]?mins[i]:val);}));
      b.setAttribute("data-buffer-field",field);
      b.addEventListener("epic-buffer-step",function(ev){var current=(settings.mode==="auto"?settings.learned:settings.profiles)[selectedProfile][field],val=Math.max(mins[i],Math.min(maxs[i],current+ev.detail*steps[i]));redraw(function(){update(selectedProfile,field,val);})();});
      body.appendChild(b);
    });
    body.appendChild(button("Recuperar última calibración estable",null,redraw(function(){recover(selectedProfile,false);})));
    body.appendChild(button("Restablecer valores recomendados",null,redraw(function(){recover(selectedProfile,true);})));
    ui={body:body};
    function paint(){
      if(!ui||ui.body!==body||!body.isConnected||d.hidden)return;
      var x=snapshot(),s=x.current, b=s?s.behind:0,a=s?s.ahead:0,protectedRear=s?Math.min(b,s.applied?s.applied.rear:s.protected||FACTORY[s.kind].behind):0,allowed=s&&s.applied?Math.max(0,b-protectedRear):0,total=Math.max(1,b+a);
      status.textContent=(s?profileNames[s.kind]+" · "+s.engine+" · ready "+s.ready:"Sin vídeo activo")+"\n"+x.status+" · "+(x.saved?"ajustes locales guardados":"sin persistencia")+"\n"+
        (s?"Búfer anterior "+b.toFixed(1)+" s · futuro "+a.toFixed(1)+" s · memoria estimada "+(s.mib===null?"N/D":s.mib+" MiB")+"\nFrames "+(s.frames===null?"N/D":s.frames)+" · descartes "+(s.drops===null?"N/D":s.drops):"")+"\nEvicciones observadas "+x.evictions+" · incidencias "+x.interruptions+" · retrocesos "+x.rollbacks+"\n"+x.lastEvent;
      spans[0].style.width=100*allowed/total+"%";spans[1].style.width=100*(b-allowed)/total+"%";spans[2].style.width=100*a/total+"%";
      legend.textContent="Potencialmente eliminable "+allowed.toFixed(1)+" s · protegido "+(b-allowed).toFixed(1)+" s · futuro "+a.toFixed(1)+" s · curva: reserva futura";
      var max=Math.max(30,x.samples.reduce(function(m,v){return Math.max(m,v[1]);},0));columns.forEach(function(c,i){c.style.height=(x.samples[i]?100*x.samples[i][1]/max:0)+"%";});
      uiTimer=w.setTimeout(paint,2000);
    }
    paint();
  }
  var api=Object.freeze({snapshot:snapshot,mode:mode,update:update,recover:recover,render:render,unmount:unmount,activity:activity});
  if(install){
    Object.defineProperty(w,"__epicBufferControl",{value:api});
    d.addEventListener("load",scriptLoaded,true);d.addEventListener("DOMContentLoaded",function(){hook();activity();},{once:true});
    ["playing","seeked","canplay","pause","seeking","ended","error","waiting","stalled","emptied","loadstart"].forEach(function(ev){d.addEventListener(ev,activity,true);});
    d.addEventListener("visibilitychange",visibility);d.addEventListener("freeze",hide);d.addEventListener("resume",show);
    w.addEventListener("pagehide",hide);w.addEventListener("pageshow",show);hook();
  }
  return api;
});
