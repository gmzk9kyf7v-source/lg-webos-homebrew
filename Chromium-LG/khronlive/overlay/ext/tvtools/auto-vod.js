"use strict";
// Event-driven VOD recovery, with no background scan, poll or prefetch.
// A real interaction and a failed visible player are required; the ordinary
// content-script CORS check is identical to the manual test.
var KLAutoVod=(function(){
  function install(h){
    var status=new WeakMap(),intent=new WeakMap(),gesture=null,lastFailed=null,queued=null,pending=null,recent=[];
    var GESTURE_MS=20000,WINDOW_MS=60000,MAX_TRIES=3;
    if(window.top!==window)return {status:()=>null,configure:()=>{}};
    function enabled(){return h.enabled()&&document.visibilityState==="visible"&&navigator.onLine!==false;}
    function alive(g){
      var age=g?Date.now()-g.at:Infinity;
      return enabled()&&!!g&&g===gesture&&!g.used&&age>=0&&age<=GESTURE_MS;
    }
    function weak(v){try{return new WeakRef(v);}catch(e){return null;}}
    function record(v,state,reason,src){status.set(v,{state:state,reason:reason||null,src:src});}
    function isVideo(v){return v&&v.tagName==="VIDEO";}
    function isError(v){return isVideo(v)&&v.error&&([3,4].includes(v.error.code)||KLVodRetry.rangeError(v));}
    function hit(v,g){
      try{
        if(!g||!isVideo(v))return false;
        var target=g.target&&g.target.deref();
        if(target===v||(target&&v.contains&&v.contains(target)))return true;
        var r=v.getBoundingClientRect();
        if(r.width<160||r.height<90)return false;
        var x=g.x,y=g.y;
        if(!Number.isFinite(x)||!Number.isFinite(y)){
          if(!target||target===document.body||target===document.documentElement||!target.getBoundingClientRect)return false;
          var t=target.getBoundingClientRect();if(!t.width||!t.height)return false;
          x=t.left+t.width/2;y=t.top+t.height/2;
        }
        return x>=r.left&&x<r.left+r.width&&y>=r.top&&y<r.top+r.height;
      }catch(e){return false;}
    }
    function cancel(){
      if(queued){clearTimeout(queued.timer);queued=null;}
      if(pending)pending.controller.abort();
    }
    function schedule(v,g){
      if(!alive(g)||!isError(v)||v.duration===Infinity||queued||pending)return;
      // Let the page's own error/click handler settle first. One task only.
      queued={timer:setTimeout(function(){queued=null;void start(v,g);},0)};
    }
    async function start(v,g){
      if(!alive(g)||pending)return;
      var src=KLVodRetry.source(v);
      if(!src)return;
      if(!h.canStart(v,src)){g.used=true;return;}
      var now=Date.now();
      recent=recent.filter(x=>now>=x.at&&now-x.at<WINDOW_MS);
      if(recent.length>=MAX_TRIES||recent.some(x=>x.src===src)){
        g.used=true;record(v,"rejected","auto-limit",src);return;
      }
      if(!h.acquire()){g.used=true;return;}
      g.used=true;recent.push({src:src,at:now});
      var controller=new AbortController(),job={controller:controller,video:v};
      job.src=src;pending=job;record(v,"checking",null,src);
      try{
        var verified=await KLVodRetry.verify(src,controller.signal);
        if(!verified.ok){record(v,"rejected",verified.reason,src);return;}
        if(controller.signal.aborted||!enabled()||gesture!==g||!h.canStart(v,src)){
          record(v,"rejected","changed",src);return;
        }
        // No other playback is changed. The native CORS policy remains in
        // force, and play() is allowed to reject under normal autoplay rules.
        pending=null;
        if(!KLVodRetry.retry(v,src)){record(v,"rejected","changed",src);return;}
        if(!enabled()||gesture!==g||!KLVodRetry.isCurrent(v,src)){record(v,"rejected","changed",src);return;}
        record(v,"started",null,src);
        try{
          var p=v.play();
          if(p&&typeof p.then==="function")p.then(()=>{
            if(KLVodRetry.isCurrent(v,src))record(v,"playing",null,src);
          },()=>{
            if(KLVodRetry.isCurrent(v,src))record(v,"play-needed",null,src);
          });
        }catch(e){record(v,"play-needed",null,src);}
      }catch(e){record(v,"rejected","unavailable",src);}
      finally{if(pending===job)pending=null;h.release();}
    }
    function onGesture(e){
      if(!e.isTrusted||!enabled())return;
      if(e.type==="keydown"&&e.repeat)return;
      // A newer real interaction supersedes stale intent or an in-flight check.
      cancel();gesture=null;
      if(e.type==="keydown"&&!["Enter"," ","MediaPlay","MediaPlayPause"].includes(e.key))return;
      if(e.type==="click"&&e.button!==0)return;
      if(e.target&&e.target.closest&&e.target.closest('input,textarea,select,[contenteditable="true"],[role="slider"]'))return;
      var pointer=e.type==="click"&&(e.detail>0||e.clientX!==0||e.clientY!==0);
      var g={at:Date.now(),used:false,x:pointer?e.clientX:null,y:pointer?e.clientY:null,target:weak(e.target)};
      gesture=g;
      // Also handle a click on a player that failed before play() could emit
      // an event. Never scan the page on routine clicks.
      var v=isVideo(e.target)?e.target:lastFailed&&lastFailed.deref();
      if(isError(v)&&hit(v,g))schedule(v,g);
    }
    function onPlay(e){
      if(!e.isTrusted||!isVideo(e.target))return;
      if(pending)pending.controller.abort();
      if(alive(gesture))intent.set(e.target,gesture);
    }
    function onError(e){
      var v=e.target;
      if(!e.isTrusted||document.visibilityState!=="visible"||!isError(v)||v.duration===Infinity)return;
      lastFailed=weak(v);
      if(!enabled())return;
      var g=gesture;
      if(alive(g)&&(intent.get(v)===g||hit(v,g)))schedule(v,g);
    }
    document.addEventListener("click",onGesture,true);
    document.addEventListener("keydown",onGesture,true);
    document.addEventListener("play",onPlay,true);
    document.addEventListener("error",onError,true);
    document.addEventListener("loadstart",e=>{if(pending&&e.target===pending.video&&!KLVodRetry.isCurrent(pending.video,pending.src))pending.controller.abort();},true);
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState!=="visible"){gesture=null;cancel();}});
    window.addEventListener("pagehide",()=>{gesture=null;cancel();});
    return {status:v=>{var r=status.get(v);return r&&KLVodRetry.isCurrent(v,r.src)?{state:r.state,reason:r.reason}:null;},configure:()=>{if(!enabled()){gesture=null;cancel();}}};
  }
  return {install};
})();
