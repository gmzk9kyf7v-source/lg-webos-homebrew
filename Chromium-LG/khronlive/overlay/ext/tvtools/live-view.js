"use strict";
var KLView=(function(){
  var cfg=null,resizeTimer=null,windowFull=false,activeVideo=null,clock=null,policy=null;
  var pointerTimer=null,lastPointer=0,pointerHidden=false;
  var fullscreenSeq=0;
  var ids=new WeakMap(),nextId=0,lastInput=0,generation=0,source=null,io=null,intersecting=false;
  function fullscreenLocal(){
    if(document.fullscreenElement)return true;
    try{if(window.top!==window&&window.top.document.fullscreenElement)return true;}catch(e){}
    return window.top===window&&screen.width>0&&screen.height>0&&Math.abs(window.innerWidth-screen.width)<=3&&Math.abs(window.innerHeight-screen.height)<=3;
  }
  function isFull(){return windowFull||fullscreenLocal();}
  function showPointer(){
    if(pointerHidden&&document.documentElement)document.documentElement.classList.toggle("kl-pointer-hidden-040",false);
    pointerHidden=false;
  }
  function pointerEligible(){
    return cfg&&cfg.autoHidePointer===true&&isFull()&&intersecting&&activeVideo&&!activeVideo.paused&&!activeVideo.ended&&!activeVideo.error&&document.visibilityState==="visible";
  }
  function checkPointer(){
    pointerTimer=null;
    if(!pointerEligible()){showPointer();return;}
    var remaining=4000-(Date.now()-lastPointer);
    if(remaining>0){pointerTimer=setTimeout(checkPointer,remaining);return;}
    if(document.documentElement){document.documentElement.classList.toggle("kl-pointer-hidden-040",true);pointerHidden=true;}
  }
  function schedulePointer(){
    if(!pointerEligible()){clearTimeout(pointerTimer);pointerTimer=null;showPointer();return;}
    if(pointerTimer===null&&!pointerHidden)pointerTimer=setTimeout(checkPointer,Math.max(1,4000-(Date.now()-lastPointer)));
  }
  function pointerActivity(e){
    if(!cfg||!cfg.autoHidePointer||!activeVideo||e&&!e.isTrusted)return;
    lastPointer=Date.now();
    // While an already visible pointer has a pending timeout, the timeout will check
    // lastPointer again. Avoid another fullscreen/visibility check on every move.
    if(!pointerHidden&&pointerTimer!==null)return;
    showPointer();schedulePointer();
  }
  function applyStyles(){
    if(!cfg)return;
    if(!document.documentElement)return;
    document.documentElement.classList.toggle("kl-immersive-030",!!(cfg.immersive&&(windowFull||fullscreenLocal())));
    document.documentElement.classList.toggle("kl-dark-030",cfg.pageDark===true);
    schedulePointer();
  }
  function syncFullscreen(){
    var seq=++fullscreenSeq;
    applyStyles();
    if(!cfg||(!cfg.immersive&&!cfg.autoHidePointer)){windowFull=false;applyStyles();return;}
    chrome.runtime.sendMessage({type:"kl-fullscreen"}).then(function(r){if(seq!==fullscreenSeq)return;windowFull=!!(r&&r.fullscreen);applyStyles();}).catch(function(){if(seq!==fullscreenSeq)return;windowFull=false;applyStyles();});
  }
  function scheduleFullscreen(){clearTimeout(resizeTimer);resizeTimer=setTimeout(syncFullscreen,150);}
  function viewEnabled(){return cfg&&(cfg.autoRecovery||cfg.autoHidePointer);}
  function measure(v){
    if(!v||!v.isConnected||v.tagName!=="VIDEO"||v.paused||v.ended||v.error||document.visibilityState!=="visible")return null;
    var r=v.getBoundingClientRect(),width=Math.min(window.innerWidth,r.right)-Math.max(0,r.left),height=Math.min(window.innerHeight,r.bottom)-Math.max(0,r.top);
    if(!(width>=320&&height>=180&&width*height>=window.innerWidth*window.innerHeight*.22))return null;
    var style=getComputedStyle(v);
    return style.visibility==="visible"&&style.display!=="none"&&Number(style.opacity)!==0?r:null;
  }
  function candidate(v){return !!measure(v);}
  function choose(exclude){
    if(!viewEnabled()||document.visibilityState!=="visible")return null;
    var best=null,area=-1;
    for(var v of document.querySelectorAll("video")){
      if(v===exclude)continue;
      var r=measure(v);if(r&&r.width*r.height>area){best=v;area=r.width*r.height;}
    }
    return best;
  }
  function clear(){
    clearTimeout(clock);clock=null;generation++;policy=null;activeVideo=null;source=null;
    if(io){io.disconnect();io=null;}intersecting=false;clearTimeout(pointerTimer);pointerTimer=null;showPointer();
  }
  function arm(v){
    // Every caller uses choose() in this same synchronous turn; it already checked geometry.
    if(!viewEnabled()||!v)return;
    if(activeVideo===v&&clock!==null)return;
    clear();activeVideo=v;lastPointer=Date.now();source=v.currentSrc||v.src||"";
    if(!ids.has(v))ids.set(v,++nextId);
    // IntersectionObserver applies ancestor clipping even for nested frames; fail closed if unavailable.
    intersecting=false;
    if(typeof IntersectionObserver==="function"){
      var observedGeneration=generation;
      io=new IntersectionObserver(entries=>{if(observedGeneration!==generation||activeVideo!==v)return;if(entries.length)intersecting=entries[entries.length-1].isIntersecting&&entries[entries.length-1].intersectionRatio>=0.5;schedulePointer();},{threshold:[0,0.5]});
      io.observe(v);
    }
    clock=setTimeout(tick,KL_SAMPLE_MS);
  }
  // Keep the live-window start and frame counter on every sample. Read deep ranges
  // lazily only if the unchanged policy needs them (stall or final recovery).
  function snapshot(v,r){
    var position=v.currentTime,start=null,frames=null,seek=null,n=0,buffer=null,room=null;
    try{seek=v.seekable;n=seek.length;if(n)start=seek.start(0);}catch(e){seek=null;n=0;}
    try{var q=v.getVideoPlaybackQuality();frames=q.totalVideoFrames;}catch(e){}
    return {id:ids.get(v),position:Number.isFinite(position)?position:null,frames:Number.isFinite(frames)?frames:null,
      start:Number.isFinite(start)?start:null,infinite:v.duration===Infinity,visible:intersecting&&!!r,paused:v.paused,seeking:v.seeking,ended:v.ended,error:!!v.error,
      recent:Date.now()-lastInput<15000,ready:v.readyState,online:navigator.onLine!==false,
      get buffer(){
        if(buffer!==null)return buffer;
        buffer=0;try{var ranges=v.buffered;for(var i=0,k=ranges.length;i<k;i++){var a=ranges.start(i),b=ranges.end(i);if(position>=a&&position<=b)buffer=b-position;}}catch(e){}
        return buffer=Math.max(0,buffer);
      },
      get seekRoom(){
        if(room!==null)return room;
        room=0;try{for(var i=0;i<n;i++){var a=i===0?start:seek.start(i),b=seek.end(i);if(position>=a&&position<=b)room=b-position;}}catch(e){}
        return room=Math.max(0,room);
      }};
  }
  function tick(){
    clock=null;
    var v=activeVideo,gen=generation;
    var bounds=viewEnabled()&&measure(v);
    if(!bounds||(v.currentSrc||v.src||"")!==source){clear();arm(choose());return;}
    if(!intersecting||!cfg.autoRecovery){
      // An iframe can be clipped by ancestors even if its own viewport is visible.
      // Reset adjacency only, retain cooldown/attempts.
      if(policy)policy={...policy,at:0,progress:0,stallSince:0,stableMs:0,bufferOkay:0,request:false};
      schedulePointer();clock=setTimeout(tick,KL_SAMPLE_MS);return;
    }
    var s=snapshot(v,bounds),now=Date.now();
    policy=klAdvance(policy,s,now,cfg.autoRecovery&&s.online);
    var sent=policy,reason=klObservation(s,sent.status);
    schedulePointer();
    // Ordinary playback never wakes the background worker. Send only a validated recovery request.
    if(s.visible&&sent.request){
      chrome.runtime.sendMessage({type:"kl-live-sample",sample:{
        status:sent.status,live:sent.live,buffer:s.buffer,online:s.online,reason:reason,ready:s.ready
      },recover:true}).then(function(reply){
        if(!reply||!reply.recover||!cfg||!cfg.autoRecovery||gen!==generation||activeVideo!==v||policy!==sent)return;
        var newest=snapshot(v,measure(v));
        if((v.currentSrc||v.src||"")!==source||!newest.visible||newest.paused||newest.seeking||newest.error||newest.ended||newest.recent||!klBuffered(newest)||!Number.isFinite(newest.position)||Math.abs(newest.position-s.position)>.25)return;
        try{
          if(klSafeNudge(newest))v.currentTime=newest.position+.25;
          var result=v.play();if(result&&result.catch)result.catch(()=>{});
        }catch(e){}
      }).catch(()=>{});
    }
    clock=setTimeout(tick,KL_SAMPLE_MS);
  }
  function onMedia(e){
    if(!e.target||e.target.tagName!=="VIDEO"||!e.isTrusted)return;
    if(e.type==="playing"||e.type==="play"){
      // A repeated playing event on the same video must not reset the stall budget.
      if(e.target===activeVideo)return;
      var c=choose();if(c)arm(c);
    }else if(e.target===activeVideo){clear();arm(choose(e.type==="seeked"?null:e.target));}
    else if(e.type==="seeked")arm(choose());
  }
  ["play","playing","pause","ended","emptied","seeked","error"].forEach(n=>document.addEventListener(n,onMedia,true));
  ["pointerdown","keydown","touchstart"].forEach(n=>document.addEventListener(n,e=>{if(e.isTrusted)lastInput=Date.now();},true));
  ["pointermove","pointerdown","keydown","touchstart","focusin"].forEach(n=>document.addEventListener(n,pointerActivity,true));
  document.addEventListener("visibilitychange",()=>{clear();if(document.visibilityState==="visible"){syncFullscreen();arm(choose());}});
  document.addEventListener("fullscreenchange",scheduleFullscreen);
  window.addEventListener("resize",scheduleFullscreen);
  document.addEventListener("DOMContentLoaded",()=>{syncFullscreen();if(!activeVideo)arm(choose());},{once:true});
  return {visibleVideo:function(){return candidate(activeVideo)?activeVideo:null;},configure:function(c){cfg=c;syncFullscreen();if(!c.autoRecovery&&!c.autoHidePointer)clear();else if(!activeVideo)arm(choose());}};
})();
