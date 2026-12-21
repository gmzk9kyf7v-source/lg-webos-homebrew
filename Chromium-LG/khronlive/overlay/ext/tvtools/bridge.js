// TV Tools, isolated world: hands the settings to page.js (main world), lite mode, pausing background videos.
"use strict";
(function () {
  var KEY = "__tvtools_cfg";
  var host = location.hostname;
  var current = null, currentJSON = null, refreshSeq = 0;

  function push(cfg) {
    var json = JSON.stringify(cfg);
    // Identical refreshes need neither another page event nor another view configuration.
    if(json===currentJSON)return;
    current=cfg;currentJSON=json;
    // page.js reads this cache synchronously at document_start on the next visit to this site.
    try { if (localStorage.getItem(KEY) !== json) localStorage.setItem(KEY, json); } catch (e) { /* sandboxed frames, storage off */ }
    document.dispatchEvent(new CustomEvent("tvtools-config", { detail: json }));
    applyLite(cfg.lite);
    if(typeof KLView!=="undefined")KLView.configure(cfg);
    if(autoVod)autoVod.configure();
  }

  function refresh() {
    var seq=++refreshSeq;
    tvLoad().then(function (r) { if(seq===refreshSeq)push(tvEffective(r.settings, r.hardware, host, r.hwH264, r.lowMem)); }).catch(function () {});
  }

  refresh();
  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area === "local" && (changes.settings || changes.hardware || changes.hwH264 || changes.lowMem)) refresh();
  });
  // page.js asks again if it started after our first event.
  document.addEventListener("tvtools-hello", function () { if (currentJSON!==null) document.dispatchEvent(new CustomEvent("tvtools-config", {detail:currentJSON})); });

  // Cloudflare's challenge page in the tab: bg.js switches the site to the Desktop version (Chromium's own user
  // agent) and reloads it. Cloudflare's frame always sees Chromium's user agent, and the check failed when the site's
  // requests sent the TV one.
  try {
    var nav = window.top === window && performance.getEntriesByType("navigation")[0];
    if (nav && (nav.serverTiming || []).some(function (t) { return t.name === "chlray"; })) {
      chrome.runtime.sendMessage({ cfChallenge: true }).catch(function () {});
    }
  } catch (e) { /* no navigation timing */ }

  // Pause playing videos when the tab goes to the background (option "Pause videos in background tabs").
  document.addEventListener("visibilitychange", function () {
    if (!current || !current.pauseHidden || document.visibilityState !== "hidden") return;
    var media = document.querySelectorAll("video, audio");
    for (var i = 0; i < media.length; i++) {
      if (!media[i].paused) media[i].pause();
    }
  });

  // LITE MODE: no CSS animations or transitions, images and frames load only when they come near the screen, and
  // muted videos that start by themselves (hover previews, background clips) are paused. Videos you start play.
  var liteStyle = null, liteObserver = null;
  var LITE_CSS = "*,*::before,*::after{animation:none!important;transition:none!important;" +
    "scroll-behavior:auto!important}";

  function lazify(node) {
    if (node.nodeType !== 1) return;
    var list = node.matches && node.matches("img") ? [node] : node.querySelectorAll ? node.querySelectorAll("img") : [];
    for (var i = 0; i < list.length; i++) {
      if (!list[i].hasAttribute("loading")) list[i].setAttribute("loading", "lazy");
      if (list[i].tagName === "IMG" && !list[i].hasAttribute("decoding")) list[i].setAttribute("decoding", "async");
    }
  }

  function onPlay(ev) {
    var v = ev.target;
    if (!current || !current.lite || !v || v.tagName !== "VIDEO") return;
    var ua = navigator.userActivation;
    if (current.profile !== "economy") return;
    var r = v.getBoundingClientRect();
    if (v.muted && r.width < 320 && r.height < 180 && !(ua && ua.isActive)) v.pause();
  }

  var videoIds=new WeakMap(),nextVideoId=0,retryCandidate=null,retryBusy=false;
  function scanMedia(stopOnProtected=false){
    var videos=[],audio=[],unknown=false,truncated=false,seen=new Set(),pending=[{doc:document,depth:0}];
    var nodes=0,MAX_SHADOW_SCAN=12000;
    function openRoots(root,depth){
      // Walk light DOM without allocating querySelectorAll("*") or recursing.
      // ShadowRoot discovery is needed only for a one-shot destructive-action probe.
      var node=root.firstElementChild;
      while(node){
        if(++nodes>MAX_SHADOW_SCAN){unknown=true;truncated=true;return;}
        if(node.shadowRoot){
          if(depth>=8||seen.size+pending.length>=64){unknown=true;truncated=true;return;}
          pending.push({doc:node.shadowRoot,depth:depth+1});
        }
        if(node.firstElementChild){node=node.firstElementChild;continue;}
        while(node&&!node.nextElementSibling){
          var parent=node.parentNode;
          node=parent===root?null:parent;
        }
        if(node)node=node.nextElementSibling;
      }
    }
    while(pending.length){
      var entry=pending.shift(),doc=entry.doc;
      if(seen.has(doc))continue;
      if(seen.size>=64){unknown=true;truncated=true;break;}
      seen.add(doc);
      try{
        for(var v of doc.querySelectorAll("video")){videos.push(v);if(stopOnProtected&&!v.paused)return {videos,audio,unknown,truncated};}
        for(var a of doc.querySelectorAll("audio")){audio.push(a);if(stopOnProtected&&!a.paused)return {videos,audio,unknown,truncated};}
        for(var f of doc.querySelectorAll("iframe")){
          if(entry.depth>=8||seen.size+pending.length>=64){unknown=true;truncated=true;break;}
          try{var child=f.contentDocument;if(child)pending.push({doc:child,depth:entry.depth+1});else unknown=true;}catch(e){unknown=true;}
          if(stopOnProtected&&unknown)break;
        }
        if(stopOnProtected&&!unknown)openRoots(doc,entry.depth);
      }catch(e){unknown=true;}
      if(stopOnProtected&&unknown)break;
    }
    return {videos,audio,unknown,truncated};
  }
  function pickVideo(media){
    // Preserve playing-first, then largest, with stable DOM order on ties.
    var best=null,area=0;
    for(var v of media){
      var size=v.videoWidth*v.videoHeight;
      if(!best||Number(v.paused)<Number(best.paused)||(v.paused===best.paused&&size>area)){best=v;area=size;}
    }
    return best;
  }
  function retryTicket(){
    try{return Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,"0")).join("");}catch(e){return null;}
  }
  // Automatic recovery uses the same lock as the manual popup. No IPC,
  // timer or media scans are added to the normal direct playback path.
  function otherPlayback(scan){
    return scan.truncated||scan.videos.some(x=>!x.paused)||scan.audio.some(x=>!x.paused);
  }
  function canRetry(v,src,scan){
    return navigator.onLine!==false&&document.visibilityState==="visible"&&
       !!v&&scan.videos.includes(v)&&!otherPlayback(scan)&&
       scan.videos.filter(x=>KLVodRetry.source(x)).length===1&&KLVodRetry.source(v)===src;
  }
  function autoCanStart(v,src){
    return !!current&&current.autoVodRetry===true&&canRetry(v,src,scanMedia());
  }
  var autoVod=typeof KLAutoVod!=="undefined"?KLAutoVod.install({
    enabled:()=>!!current&&current.autoVodRetry===true,
    canStart:autoCanStart,acquire:()=>{if(retryBusy)return false;retryBusy=true;retryCandidate=null;return true;},
    release:()=>{retryBusy=false;}
  }):null;
  chrome.runtime.onMessage.addListener(function (msg, sender, reply) {
    if(!msg)return;
    if(msg.type==="khronlive-discard-probe"){
      // Same candidate scope as the old probe, but no geometry, frame or range reads.
      var scan=scanMedia(true),media=scan.videos.concat(scan.audio);
      reply(scan.unknown?{paused:false}:media.length?{paused:!media.some(v=>!v.paused)}:null);return;
    }
    if(msg.type==="khronlive-vod-cors"){
      // Only a trusted extension popup can explicitly request a one-shot reload.
      if(!sender||sender.id!==chrome.runtime.id||sender.tab||(sender.url&&sender.url!==chrome.runtime.getURL("popup.html"))){reply({started:false});return;}
      var candidate=retryCandidate;retryCandidate=null;
      var video=candidate&&candidate.video.deref();
      function stillValid(){
        var scan=scanMedia(),age=candidate?Date.now()-candidate.at:Infinity;
        return !!(candidate&&msg.ticket===candidate.ticket&&age>=0&&age<=60000&&
          canRetry(video,candidate.src,scan));
      }
      if(retryBusy||!stillValid()){reply({started:false,reason:"changed"});return;}
      retryBusy=true;
      var controller=new AbortController();
      function hidden(){if(document.visibilityState!=="visible")controller.abort();}
      function gone(){controller.abort();}
      document.addEventListener("visibilitychange",hidden);
      window.addEventListener("pagehide",gone);
      (async function(){
        try{
          var verified=await KLVodRetry.verify(candidate.src,controller.signal);
          if(!verified.ok){reply({started:false,reason:verified.reason});return;}
          if(controller.signal.aborted||!stillValid()){reply({started:false,reason:"changed"});return;}
          var started=KLVodRetry.retry(video,candidate.src);
          reply({started:started,reason:started?null:"changed"});
        }catch(e){reply({started:false,reason:"unavailable"});}
        finally{document.removeEventListener("visibilitychange",hidden);window.removeEventListener("pagehide",gone);retryBusy=false;}
      })();
      return true;
    }
    if(msg.type!=="khronlive-stats")return;
    retryCandidate=null;
    var scan=null,media=null,v=typeof KLView!=="undefined"&&KLView.visibleVideo?KLView.visibleVideo():null;
    if(!v){scan=scanMedia();media=scan.videos;v=pickVideo(media);}
    if(!v){reply(null);return;}
    // A failed video can report 0×0. Prefer the unique visible, failed
    // manifest candidate only when no other accessible video is playing.
    if(v.paused){
      scan=scan||scanMedia();media=scan.videos;
      if(!media.some(x=>!x.paused)){
        var failed=media.filter(x=>KLVodRetry.source(x));
        if(failed.length===1)v=failed[0];
      }
    }
    var buf=0,q=null;
    try{var ranges=v.buffered;for(var i=0,n=ranges.length;i<n;i++){var a=ranges.start(i),b=ranges.end(i);if(v.currentTime>=a&&v.currentTime<=b)buf=b-v.currentTime;}}catch(e){}
    try{if(v.getVideoPlaybackQuality)q=v.getVideoPlaybackQuality();}catch(e){}
    if(!videoIds.has(v))videoIds.set(v,++nextVideoId);
    var inspected=KLVodRetry.inspect(v),eligible=inspected.src,ticket=null,reason=inspected.reason;
    if(eligible){
      scan=scan||scanMedia();media=scan.videos;
      if(retryBusy)reason="busy";
      else if(otherPlayback(scan))reason="playing";
      else if(media.filter(x=>KLVodRetry.source(x)).length!==1)reason="ambiguous";
      else{
        ticket=typeof WeakRef==="function"?retryTicket():null;if(ticket)retryCandidate={video:new WeakRef(v),src:eligible,ticket:ticket,at:Date.now()};
        else reason="unavailable";
      }
    }
    var trackCount=null;
    try{if(v.audioTracks&&Number.isInteger(v.audioTracks.length))trackCount=v.audioTracks.length;}catch(e){}
    reply({videoId:videoIds.get(v),width:v.videoWidth,height:v.videoHeight,paused:v.paused,ready:v.readyState,networkState:Number.isInteger(v.networkState)?v.networkState:null,errorCode:v.error&&Number.isInteger(v.error.code)&&v.error.code>=1&&v.error.code<=4?v.error.code:null,rangeOriginError:KLVodRetry.rangeError(v),buffer:Math.round(buf*10)/10,
      position:Number.isFinite(v.currentTime)?v.currentTime:null,total:q?q.totalVideoFrames:null,dropped:q?q.droppedVideoFrames:null,
      muted:v.muted===true,volume:Number.isFinite(v.volume)?Math.round(v.volume*100):null,audioTracks:trackCount,durationKind:v.duration===Infinity?"live":Number.isFinite(v.duration)&&v.duration>0?"finite":"unknown",corsReason:reason,corsTicket:ticket,autoVod: autoVod?autoVod.status(v):null});
  });
  function applyLite(on) {
    on = on && current.profile !== "live";
    if (on && !liteStyle) {
      liteStyle = document.createElement("style");
      liteStyle.textContent = LITE_CSS;
      (document.head || document.documentElement).appendChild(liteStyle);
      lazify(document.documentElement);
      liteObserver = new MutationObserver(function (records) {
        for (var i = 0; i < records.length; i++) {
          var added = records[i].addedNodes;
          for (var j = 0; j < added.length; j++) lazify(added[j]);
        }
      });
      liteObserver.observe(document.documentElement, { childList: true, subtree: true });
      document.addEventListener("play", onPlay, true);
    } else if (!on && liteStyle) {
      liteStyle.remove();
      liteStyle = null;
      liteObserver.disconnect();
      liteObserver = null;
      document.removeEventListener("play", onPlay, true);
    }
  }
})();
