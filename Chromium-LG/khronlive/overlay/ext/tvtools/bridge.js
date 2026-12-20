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

  var videoIds=new WeakMap(),nextVideoId=0;
  chrome.runtime.onMessage.addListener(function (msg, sender, reply) {
    if (!msg || msg.type !== "khronlive-stats") return;
    var v = typeof KLView!=="undefined"&&KLView.visibleVideo?KLView.visibleVideo():null;
    if(!v){
      var media = Array.from(document.querySelectorAll("video"));
      document.querySelectorAll("iframe").forEach(function (f) {
        try { if (f.contentDocument) media = media.concat(Array.from(f.contentDocument.querySelectorAll("video"))); } catch (e) {}
      });
      // Existing preference: playing first, then largest. Only scan if no active view video.
      media.sort(function(a,b) { return Number(b.paused) * -1 + Number(a.paused) || b.videoWidth*b.videoHeight-a.videoWidth*a.videoHeight; });
      v=media[0];
    }
    if (!v) { reply(null); return; }
    var buf = 0, q = null;
    try { for (var i=0;i<v.buffered.length;i++) if (v.currentTime>=v.buffered.start(i) && v.currentTime<=v.buffered.end(i)) buf=v.buffered.end(i)-v.currentTime; } catch(e) {}
    try { if (v.getVideoPlaybackQuality) q = v.getVideoPlaybackQuality(); } catch(e) {}
    if(!videoIds.has(v))videoIds.set(v,++nextVideoId);
    reply({videoId:videoIds.get(v),width:v.videoWidth,height:v.videoHeight,paused:v.paused,ready:v.readyState,networkState:Number.isInteger(v.networkState)?v.networkState:null,errorCode:v.error&&Number.isInteger(v.error.code)&&v.error.code>=1&&v.error.code<=4?v.error.code:null,rangeOriginError:!!(v.error&&typeof v.error.message==="string"&&v.error.message.includes("Range requests are not allowed for cross-origin content")),buffer:Math.round(buf*10)/10,
      position:Number.isFinite(v.currentTime)?v.currentTime:null,total:q?q.totalVideoFrames:null,dropped:q?q.droppedVideoFrames:null});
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
