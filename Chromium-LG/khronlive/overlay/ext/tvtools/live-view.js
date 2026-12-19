"use strict";
var KLView=(function(){
  var cfg=null,resizeTimer=null,windowFull=false,activeVideo=null,clock=null,policy=null;
  var ids=new WeakMap(),nextId=0,lastInput=0,generation=0,source=null,io=null,intersecting=false;
  function fullscreenLocal(){
    if(document.fullscreenElement)return true;
    try{if(window.top!==window&&window.top.document.fullscreenElement)return true;}catch(e){}
    return window.top===window&&screen.width>0&&screen.height>0&&Math.abs(window.innerWidth-screen.width)<=3&&Math.abs(window.innerHeight-screen.height)<=3;
  }
  function applyStyles(){
    if(!cfg)return;
    if(!document.documentElement)return;
    document.documentElement.classList.toggle("kl-immersive-030",!!(cfg.immersive&&(windowFull||fullscreenLocal())));
    document.documentElement.classList.toggle("kl-dark-030",cfg.pageDark===true);
  }
  function syncFullscreen(){
    applyStyles();
    if(!cfg||!cfg.immersive){windowFull=false;applyStyles();return;}
    chrome.runtime.sendMessage({type:"kl-fullscreen"}).then(function(r){windowFull=!!(r&&r.fullscreen);applyStyles();}).catch(function(){windowFull=false;applyStyles();});
  }
  function scheduleFullscreen(){clearTimeout(resizeTimer);resizeTimer=setTimeout(syncFullscreen,150);}
  function candidate(v){
    if(!v||!v.isConnected||v.tagName!=="VIDEO"||v.paused||v.ended||document.visibilityState!=="visible")return false;
    var r=v.getBoundingClientRect(),width=Math.min(window.innerWidth,r.right)-Math.max(0,r.left),height=Math.min(window.innerHeight,r.bottom)-Math.max(0,r.top);
    return width>=320&&height>=180&&width*height>=window.innerWidth*window.innerHeight*.22&&getComputedStyle(v).visibility!=="hidden";
  }
  function choose(){
    var vids=Array.from(document.querySelectorAll("video")).filter(candidate);
    return vids.sort((a,b)=>{var x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return y.width*y.height-x.width*x.height})[0]||null;
  }
  function clear(){
    clearTimeout(clock);clock=null;generation++;policy=null;activeVideo=null;source=null;
    if(io){io.disconnect();io=null;}intersecting=false;
  }
  function arm(v){
    if(!cfg||(!cfg.autoRecovery&&!cfg.autoMonitor)||!candidate(v))return;
    if(activeVideo===v&&clock!==null)return;
    clear();activeVideo=v;source=v.currentSrc||v.src||"";
    if(!ids.has(v))ids.set(v,++nextId);
    // IntersectionObserver applies ancestor clipping even for nested frames; fail closed if unavailable.
    intersecting=false;
    if(typeof IntersectionObserver==="function"){
      io=new IntersectionObserver(entries=>{if(entries.length)intersecting=entries[entries.length-1].isIntersecting&&entries[entries.length-1].intersectionRatio>=0.5;},{threshold:[0,0.5]});
      io.observe(v);
    }
    clock=setTimeout(tick,KL_SAMPLE_MS);
  }
  function snapshot(v){
    var position=v.currentTime,buffer=0,seekRoom=0,start=null,frames=null,dropped=null;
    try{for(var i=0;i<v.buffered.length;i++)if(position>=v.buffered.start(i)&&position<=v.buffered.end(i))buffer=v.buffered.end(i)-position;}catch(e){}
    try{if(v.seekable.length){start=v.seekable.start(0);for(var i=0;i<v.seekable.length;i++)if(position>=v.seekable.start(i)&&position<=v.seekable.end(i))seekRoom=v.seekable.end(i)-position;}}catch(e){}
    try{var q=v.getVideoPlaybackQuality();frames=q.totalVideoFrames;dropped=q.droppedVideoFrames;}catch(e){}
    var net=navigator.connection||{},r=v.getBoundingClientRect();
    return {id:ids.get(v),position:Number.isFinite(position)?position:null,frames:Number.isFinite(frames)?frames:null,dropped:Number.isFinite(dropped)?dropped:null,
      start:Number.isFinite(start)?start:null,infinite:v.duration===Infinity,visible:intersecting&&candidate(v),paused:v.paused,seeking:v.seeking,ended:v.ended,error:!!v.error,
      recent:Date.now()-lastInput<15000,ready:v.readyState,buffer:Math.max(0,buffer),seekRoom:Math.max(0,seekRoom),
      width:v.videoWidth,height:v.videoHeight,area:Math.max(0,Math.round(r.width*r.height)),
      online:navigator.onLine!==false,rtt:Number.isFinite(net.rtt)?net.rtt:null,downlink:Number.isFinite(net.downlink)?net.downlink:null};
  }
  function tick(){
    clock=null;
    var v=activeVideo,gen=generation;
    if(!cfg||!v||!candidate(v)||(v.currentSrc||v.src||"")!==source){clear();arm(choose());return;}
    var s=snapshot(v),now=Date.now();
    policy=klAdvance(policy,s,now,cfg.autoRecovery&&s.online);
    var sent=policy;
    if(s.visible&&(cfg.autoMonitor||sent.request)){
      chrome.runtime.sendMessage({type:"kl-live-sample",sample:{
        status:sent.status,live:sent.live,playedMs:sent.playedMs,interruptions:sent.interruptions,attempts:sent.attempts,
        frames:s.frames,dropped:s.dropped,buffer:Math.round(s.buffer*10)/10,width:s.width,height:s.height,area:s.area,
        online:s.online,rtt:s.rtt,downlink:s.downlink
      },recover:sent.request}).then(function(reply){
        if(!sent.request||!reply||!reply.recover||!cfg||!cfg.autoRecovery||gen!==generation||activeVideo!==v||policy!==sent)return;
        var newest=snapshot(v);
        if((v.currentSrc||v.src||"")!==source||!newest.visible||newest.paused||newest.seeking||newest.error||newest.ended||newest.recent||!newest.online||Math.abs(newest.position-s.position)>.25)return;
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
    }else if(e.target===activeVideo){clear();if(e.type==="seeked")arm(choose());}
    else if(e.type==="seeked")arm(choose());
  }
  ["play","playing","pause","ended","emptied","seeked"].forEach(n=>document.addEventListener(n,onMedia,true));
  ["pointerdown","keydown","touchstart"].forEach(n=>document.addEventListener(n,e=>{if(e.isTrusted)lastInput=Date.now();},true));
  document.addEventListener("visibilitychange",()=>{clear();if(document.visibilityState==="visible"){syncFullscreen();arm(choose());}});
  document.addEventListener("fullscreenchange",scheduleFullscreen);
  window.addEventListener("resize",scheduleFullscreen);
  document.addEventListener("DOMContentLoaded",()=>{syncFullscreen();if(!activeVideo)arm(choose());},{once:true});
  return {configure:function(c){cfg=c;syncFullscreen();if(!c.autoRecovery&&!c.autoMonitor)clear();else if(!activeVideo)arm(choose());}};
})();
