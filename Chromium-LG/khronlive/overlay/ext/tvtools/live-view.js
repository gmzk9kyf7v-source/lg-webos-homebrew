"use strict";
var KLView=(function(){
  var cfg=null,resizeTimer=null,windowFull=false,activeVideo=null,clock=null,policy=null;
  var pointerTimer=null,lastPointer=0,pointerHidden=false,lastReport=0,lastStatus=null,lastReason=null;
  var quality=null,loads=new WeakMap(),playedSources=new WeakMap(),timings=new WeakMap();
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
    return cfg&&cfg.autoHidePointer===true&&isFull()&&intersecting&&activeVideo&&!activeVideo.paused&&!activeVideo.ended&&document.visibilityState==="visible";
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
    lastPointer=Date.now();showPointer();schedulePointer();
  }
  function applyStyles(){
    if(!cfg)return;
    if(!document.documentElement)return;
    document.documentElement.classList.toggle("kl-immersive-030",!!(cfg.immersive&&(windowFull||fullscreenLocal())));
    document.documentElement.classList.toggle("kl-dark-030",cfg.pageDark===true);
    schedulePointer();
  }
  function syncFullscreen(){
    applyStyles();
    if(!cfg||(!cfg.immersive&&!cfg.autoHidePointer)){windowFull=false;applyStyles();return;}
    chrome.runtime.sendMessage({type:"kl-fullscreen"}).then(function(r){windowFull=!!(r&&r.fullscreen);applyStyles();}).catch(function(){windowFull=false;applyStyles();});
  }
  function scheduleFullscreen(){clearTimeout(resizeTimer);resizeTimer=setTimeout(syncFullscreen,150);}
  function viewEnabled(){return cfg&&(cfg.autoRecovery||cfg.autoMonitor||cfg.autoHidePointer);}
  function measure(v){
    if(!v||!v.isConnected||v.tagName!=="VIDEO"||v.paused||v.ended||document.visibilityState!=="visible")return null;
    var r=v.getBoundingClientRect(),width=Math.min(window.innerWidth,r.right)-Math.max(0,r.left),height=Math.min(window.innerHeight,r.bottom)-Math.max(0,r.top);
    return width>=320&&height>=180&&width*height>=window.innerWidth*window.innerHeight*.22&&getComputedStyle(v).visibility!=="hidden"?r:null;
  }
  function candidate(v){return !!measure(v);}
  function choose(){
    if(!viewEnabled()||document.visibilityState!=="visible")return null;
    var best=null,area=-1;
    for(var v of document.querySelectorAll("video")){
      var r=measure(v);if(r&&r.width*r.height>area){best=v;area=r.width*r.height;}
    }
    return best;
  }
  function clear(){
    if(activeVideo&&lastReport)chrome.runtime.sendMessage({type:"kl-live-end"}).catch(()=>{});
    clearTimeout(clock);clock=null;generation++;policy=null;activeVideo=null;source=null;quality=null;
    if(io){io.disconnect();io=null;}intersecting=false;lastReport=0;lastStatus=null;lastReason=null;clearTimeout(pointerTimer);pointerTimer=null;showPointer();
  }
  function arm(v){
    if(!cfg||(!cfg.autoRecovery&&!cfg.autoMonitor&&!cfg.autoHidePointer)||!candidate(v))return;
    if(activeVideo===v&&clock!==null)return;
    clear();activeVideo=v;lastPointer=Date.now();source=v.currentSrc||v.src||"";
    if(!ids.has(v))ids.set(v,++nextId);
    // IntersectionObserver applies ancestor clipping even for nested frames; fail closed if unavailable.
    intersecting=false;
    if(typeof IntersectionObserver==="function"){
      io=new IntersectionObserver(entries=>{if(entries.length)intersecting=entries[entries.length-1].isIntersecting&&entries[entries.length-1].intersectionRatio>=0.5;schedulePointer();},{threshold:[0,0.5]});
      io.observe(v);
    }
    clock=setTimeout(tick,KL_SAMPLE_MS);
  }
  function snapshot(v,r){
    var position=v.currentTime,buffer=0,seekRoom=0,start=null,frames=null,dropped=null;
    try{for(var i=0;i<v.buffered.length;i++)if(position>=v.buffered.start(i)&&position<=v.buffered.end(i))buffer=v.buffered.end(i)-position;}catch(e){}
    try{if(v.seekable.length){start=v.seekable.start(0);for(var i=0;i<v.seekable.length;i++)if(position>=v.seekable.start(i)&&position<=v.seekable.end(i))seekRoom=v.seekable.end(i)-position;}}catch(e){}
    try{var q=v.getVideoPlaybackQuality();frames=q.totalVideoFrames;dropped=q.droppedVideoFrames;}catch(e){}
    var net=navigator.connection||{},bounds=r||v.getBoundingClientRect();
    return {id:ids.get(v),position:Number.isFinite(position)?position:null,frames:Number.isFinite(frames)?frames:null,dropped:Number.isFinite(dropped)?dropped:null,
      start:Number.isFinite(start)?start:null,infinite:v.duration===Infinity,visible:intersecting&&!!r,paused:v.paused,seeking:v.seeking,ended:v.ended,error:!!v.error,
      recent:Date.now()-lastInput<15000,ready:v.readyState,buffer:Math.max(0,buffer),seekRoom:Math.max(0,seekRoom),
      width:v.videoWidth,height:v.videoHeight,area:Math.max(0,Math.round(bounds.width*bounds.height)),
      online:navigator.onLine!==false,rtt:Number.isFinite(net.rtt)?net.rtt:null,downlink:Number.isFinite(net.downlink)?net.downlink:null};
  }
  function tick(){
    clock=null;
    var v=activeVideo,gen=generation;
    var bounds=viewEnabled()&&measure(v);
    if(!bounds||(v.currentSrc||v.src||"")!==source){clear();arm(choose());return;}
    if(!intersecting){
      // An iframe can be clipped by ancestors even if its own viewport is visible.
      // Reset adjacency/quality only, retain cooldown/attempts and last reported identity.
      if(policy)policy={...policy,at:0,progress:0,stallSince:0,stableMs:0,bufferOkay:0,request:false};
      quality=null;schedulePointer();clock=setTimeout(tick,KL_SAMPLE_MS);return;
    }
    var s=snapshot(v,bounds),now=Date.now();
    policy=klAdvance(policy,s,now,cfg.autoRecovery&&s.online);
    var sent=policy,reason=klObservation(s,sent.status);
    if(cfg.autoMonitor)quality=klQualityStep(quality,s,sent,now);else quality=null;
    schedulePointer();
    // Stable playback reports at most every 60 s; state/reason change or recovery request is immediate.
    // The local stall detector still runs at the proven 10-second cadence.
    if(s.visible&&(sent.request||(cfg.autoMonitor&&(sent.status!==lastStatus||reason!==lastReason||now-lastReport>=(sent.status==="playing"&&reason==="none"?60000:30000))))){
      lastReport=now;lastStatus=sent.status;lastReason=reason;
      var q=cfg.autoMonitor&&sent.live?klQualityTake(quality):null,timing=null;
      var pending=timings.get(v);
      if(pending&&cfg.autoMonitor&&sent.live&&sent.status==="playing"){
        if(pending.source===source&&now-pending.at<=120000&&now>=pending.at)timing=pending.value;
        timings.delete(v);
      }
      chrome.runtime.sendMessage({type:"kl-live-sample",sample:{
        status:sent.status,live:sent.live,playedMs:sent.playedMs,interruptions:sent.interruptions,attempts:sent.attempts,
        frames:s.frames,dropped:s.dropped,buffer:Math.round(s.buffer*10)/10,width:s.width,height:s.height,area:s.area,
        online:s.online,rtt:s.rtt,downlink:s.downlink,reason:reason,ready:s.ready,quality:q,timing:timing
      },recover:sent.request}).then(function(reply){
        if(!sent.request||!reply||!reply.recover||!cfg||!cfg.autoRecovery||gen!==generation||activeVideo!==v||policy!==sent)return;
        var newest=snapshot(v,measure(v));
        if((v.currentSrc||v.src||"")!==source||!newest.visible||newest.paused||newest.seeking||newest.error||newest.ended||newest.recent||!klBuffered(newest)||Math.abs(newest.position-s.position)>.25)return;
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
    if(["pause","ended","seeked"].includes(e.type)){loads.delete(e.target);timings.delete(e.target);}
    if(cfg&&cfg.autoMonitor&&e.type==="playing"&&candidate(e.target)){
      var v=e.target,current=v.currentSrc||v.src||"",mark=loads.get(v);
      var value=klTimingObserved(mark,playedSources.get(v),current,Date.now());
      if(value)timings.set(v,{source:current,at:Date.now(),value:value});
      if(current)playedSources.set(v,current);
      loads.delete(v);
    }
    if(e.type==="playing"||e.type==="play"){
      // A repeated playing event on the same video must not reset the stall budget.
      if(e.target===activeVideo)return;
      var c=choose();if(c)arm(c);
    }else if(e.target===activeVideo){if(e.type==="pause"||e.type==="ended"||e.type==="seeked")timings.delete(e.target);clear();if(e.type==="seeked")arm(choose());}
    else if(e.type==="seeked")arm(choose());
  }
  document.addEventListener("loadstart",e=>{
    if(cfg&&cfg.autoMonitor&&document.visibilityState==="visible"&&e.isTrusted&&e.target&&e.target.tagName==="VIDEO"){
      loads.set(e.target,{at:Date.now()});timings.delete(e.target);
    }
  },true);
  ["play","playing","pause","ended","emptied","seeked"].forEach(n=>document.addEventListener(n,onMedia,true));
  ["pointerdown","keydown","touchstart"].forEach(n=>document.addEventListener(n,e=>{if(e.isTrusted)lastInput=Date.now();},true));
  ["pointermove","pointerdown","keydown","touchstart","focusin"].forEach(n=>document.addEventListener(n,pointerActivity,true));
  document.addEventListener("visibilitychange",()=>{clear();if(document.visibilityState==="visible"){syncFullscreen();arm(choose());}});
  document.addEventListener("fullscreenchange",scheduleFullscreen);
  window.addEventListener("resize",scheduleFullscreen);
  document.addEventListener("DOMContentLoaded",()=>{syncFullscreen();if(!activeVideo)arm(choose());},{once:true});
  return {visibleVideo:function(){return candidate(activeVideo)?activeVideo:null;},configure:function(c){cfg=c;syncFullscreen();if(!c.autoRecovery&&!c.autoMonitor&&!c.autoHidePointer)clear();else if(!activeVideo)arm(choose());}};
})();
