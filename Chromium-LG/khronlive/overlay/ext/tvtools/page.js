// TV Tools, page (main) world: limits the video quality that sites pick, on every site.
// Three levers, because players choose their stream in different ways:
//  1. Codec and size checks: MediaSource.isTypeSupported, canPlayType and navigator.mediaCapabilities answer "not
//     supported" above the limit (YouTube and other players ask with width/height/framerate).
//  2. HLS master playlists (.m3u8): stream variants above the limit are removed before the player sees them.
//  3. DASH manifests (.mpd): video representations above the limit are removed the same way.
// At least one stream is always kept (the smallest), so a video never loses all its streams.
// Nothing is changed in Cloudflare's challenge pages and frames (its bot check flags changed browser functions and
// then never lets the page through), on sites where TV Tools is turned off, and navigator is left alone when the
// site gets Chromium's own user agent (Desktop version). Cloudflare's "Just a moment..." page is served on the site's
// own URL: there nothing is wrapped and the site switches to the Desktop version (bridge.js, bg.js). On other 403 and
// 503 responses only the user agent stays consistent with the request header.
(function () {
  "use strict";
  if (/(^|\.)challenges\.cloudflare\.com$/.test(location.hostname) ||
      location.pathname.indexOf("/cdn-cgi/challenge-platform/") === 0) return;
  // Cloudflare's challenge page (its response has the Server-Timing entry "chlray"): nothing is changed, not even the
  // user agent. bridge.js switches the site to the Desktop version and reloads it.
  try {
    var nav0 = performance.getEntriesByType("navigation")[0];
    if (nav0 && (nav0.serverTiming || []).some(function (t) { return t.name === "chlray"; })) return;
  } catch (e) { /* no navigation timing: carry on */ }
  var KEY = "__tvtools_cfg";
  // Defaults until the bridge sends the settings (first visit to a site): the extension's own defaults.
  var cfg = {
    enabled: true, maxBitrate: 8000000, hardware: true, maxHeight: 1080, maxFps: 60, h264Only: false,
    ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
  };
  try {
    var cached = localStorage.getItem(KEY);
    if (cached) cfg = Object.assign(cfg, JSON.parse(cached));
  } catch (e) { /* no storage here: defaults */ }
  // Keep the native navigator descriptors in Desktop mode, even after a
  // delayed bridge update. Install the compatibility getters only when needed.
  var uaOriginals=null;
  function syncUA(){
    var NP=window.Navigator&&Navigator.prototype;
    if(!NP)return;
    if(!cfg.ua){
      if(uaOriginals){
        for(var name in uaOriginals){
          var entry=uaOriginals[name],d=Object.getOwnPropertyDescriptor(NP,name);
          if(d&&d.get===entry.get)try{Object.defineProperty(NP,name,entry.original);}catch(e){}
        }
        uaOriginals=null;
      }
      return;
    }
    if(uaOriginals)return;
    uaOriginals={};
    ["userAgent","appVersion","userAgentData"].forEach(function(name){
      var d=Object.getOwnPropertyDescriptor(NP,name);
      if(!d||!d.get||!d.configurable)return;
      var getter=function(){
        if(!cfg.ua)return d.get.call(this);
        if(name==="userAgent")return cfg.ua;
        if(name==="appVersion")return cfg.ua.replace(/^Mozilla\//,"");
        return undefined;
      };
      try{Object.defineProperty(NP,name,{configurable:true,enumerable:d.enumerable,get:getter});
        uaOriginals[name]={original:d,get:getter};}catch(e){}
    });
  }
  syncUA();
  document.addEventListener("tvtools-config", function (ev) {
    try { var before=cfg.ua;cfg=Object.assign(cfg,JSON.parse(ev.detail));if(before!==cfg.ua)syncUA(); } catch(e){}
  });
  document.dispatchEvent(new CustomEvent("tvtools-hello"));

  // A challenge or error page (Cloudflare's interstitial is a 403/503 on the site's own URL): no other changes.
  try {
    var nav = performance.getEntriesByType("navigation")[0];
    if (nav && (nav.responseStatus === 403 || nav.responseStatus === 503)) return;
  } catch (e) { /* no navigation timing: carry on */ }

  var NON_H264 = /av01|av1|vp0?9|vp8|hev1|hvc1|dvh1|dvhe/i;

  // A WxH stream is over the limit when its short side is above the height limit, or its long side is above the
  // matching 16:9 width (so 1920x800 counts as 1080p and portrait 1080x1920 as 1080p too). 5% slack for 1088 etc.
  function overSize(w, h) {
    if (!w && !h) return false;
    var lim = cfg.maxHeight;
    var shortSide = Math.min(w || h, h || w), longSide = Math.max(w || 0, h || 0);
    return shortSide > lim * 1.05 || longSide > (lim * 16 / 9) * 1.05;
  }
  function overFps(f) { return !!f && f > cfg.maxFps + 0.5; }
  function badCodec(c) { return cfg.h264Only && !!c && NON_H264.test(c); }

  function typeOver(t) {
    if (!cfg.enabled || typeof t !== "string") return false;
    var w = /width=(\d+)/.exec(t), h = /height=(\d+)/.exec(t), f = /framerate=([\d.]+)/.exec(t);
    return badCodec(t) || overSize(w ? +w[1] : 0, h ? +h[1] : 0) || overFps(f ? +f[1] : 0);
  }

  // 1. Capability checks
  function wrapCheck(obj, name, no) {
    var orig = obj && obj[name];
    if (typeof orig !== "function") return;
    obj[name] = function (t) { return typeOver(t) ? no : orig.apply(this, arguments); };
  }
  wrapCheck(window.MediaSource, "isTypeSupported", false);
  wrapCheck(window.ManagedMediaSource, "isTypeSupported", false);
  wrapCheck(window.HTMLMediaElement && HTMLMediaElement.prototype, "canPlayType", "");

  var mc = navigator.mediaCapabilities;
  if (mc && typeof mc.decodingInfo === "function") {
    var origInfo = mc.decodingInfo.bind(mc);
    mc.decodingInfo = function (c) {
      var v = c && c.video;
      if (cfg.enabled && v && (badCodec(v.contentType) || overSize(v.width, v.height) || overFps(v.framerate) || overBitrate(v.bitrate))) {
        return Promise.resolve({ supported: false, smooth: false, powerEfficient: false, configuration: c });
      }
      return origInfo(c);
    };
  }

  // 2./3. Manifest filtering
  function overBitrate(n) { return cfg.maxBitrate > 0 && n > cfg.maxBitrate; }
  function keepSet(items, isOver, sizeOf) {
    var keep = items.filter(function (it) { return !isOver(it); });
    if (keep.length) return keep;
    if (!items.length) return items;
    // Everything is over the limit: keep the smallest stream rather than none.
    var compatible = items.filter(function (v) { return !badCodec(v.codecs); });
    var smallest = (compatible.length ? compatible : items).slice().sort(function (a, b) {
      return (a.bw || Infinity) - (b.bw || Infinity) || sizeOf(a) - sizeOf(b) || a.fps - b.fps;
    })[0];
    return [smallest];
  }

  // Parse quoted commas without treating their contents as additional attributes.
  function attributes(line) {
    var input=line.slice(line.indexOf(":")+1),matcher=/([A-Z0-9-]+)=("[^"\r\n]*"|[^,"\s]+)(,|$)/gy,m,values=Object.create(null);
    while(matcher.lastIndex<input.length){
      var pos=matcher.lastIndex;m=matcher.exec(input);
      if(!m||matcher.lastIndex<=pos||Object.prototype.hasOwnProperty.call(values,m[1])||
         (m[3]&&matcher.lastIndex===input.length))return null;
      if(m[1]==="BANDWIDTH"&&!/^\d+$/.test(m[2]))return null;
      values[m[1]]=m[2].replace(/^"|"$/g,"");
    }
    return values;
  }

  function filterHls(text) {
    var lines = text.split(/\r?\n/);
    var variants = [];
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i];
      // A master cannot contain media-playlist-only tags. Leave ambiguous input untouched.
      if(/^#EXT(?:INF:|-X-(?:TARGETDURATION:|MEDIA-SEQUENCE:|ENDLIST\s*$))/.test(l.trim()))return text;
      if (l.indexOf("#EXT-X-STREAM-INF:") === 0 || l.indexOf("#EXT-X-I-FRAME-STREAM-INF:") === 0) {
        var a=attributes(l);
        // Do not rank an invalid/unknown required bandwidth as though it were a cheap stream.
        if(!a||!Number.isSafeInteger(Number(a.BANDWIDTH))||Number(a.BANDWIDTH)<=0)return text;
        var res = /^(\d+)x(\d+)$/.exec(a.RESOLUTION||"");
        if(a.RESOLUTION!==undefined&&(!res||!Number.isSafeInteger(+res[1])||!Number.isSafeInteger(+res[2])||+res[1]<=0||+res[2]<=0))return text;
        if(a["FRAME-RATE"]!==undefined&&(!/^\d+(?:\.\d+)?$/.test(a["FRAME-RATE"])||!Number.isFinite(+a["FRAME-RATE"])||+a["FRAME-RATE"]<=0))return text;
        var v = {
          tag: i, uri: -1, iframe: l.indexOf("#EXT-X-I-FRAME") === 0,
          w: res ? +res[1] : 0, h: res ? +res[2] : 0,
          fps: parseFloat(a["FRAME-RATE"]) || 0, bw: Number(a.BANDWIDTH) || 0, codecs: a.CODECS||""
        };
        if (!v.iframe) {
          for (var j = i + 1; j < lines.length; j++) {
            var next=lines[j].trim();
            if (next.startsWith("#EXT")) break;
            if (next && next.charAt(0) !== "#") { v.uri = j; break; }
          }
        }
        if (!v.iframe && v.uri < 0) return text;
        variants.push(v);
      }
    }
    if (!variants.length) return text;
    var isOver = function (v) { return overSize(v.w, v.h) || overFps(v.fps) || badCodec(v.codecs) || overBitrate(v.bw); };
    var sizeOf = function (v) { return v.w * v.h; };
    var drop = {};
    [false, true].forEach(function (iframe) {
      var group = variants.filter(function (v) { return v.iframe === iframe; });
      var keep = new Set(keepSet(group, isOver, sizeOf));
      group.forEach(function (v) {
        if (!keep.has(v)) { drop[v.tag] = 1; if (v.uri >= 0) drop[v.uri] = 1; }
      });
    });
    if (!Object.keys(drop).length) return text;
    return lines.filter(function (_, n) { return !drop[n]; }).join("\n");
  }

  function num(el, name) {
    var v = el.getAttribute(name);
    if (!v) return 0;
    var p = v.split("/");
    return p.length === 2 ? (+p[0] / (+p[1] || 1)) : +v;
  }

  function filterDash(text) {
    var doc;
    try { doc = new DOMParser().parseFromString(text, "application/xml"); } catch (e) { return text; }
    if (!doc || doc.getElementsByTagName("parsererror").length) return text;
    var changed = false;
    var sets = doc.getElementsByTagNameNS("*", "AdaptationSet");
    for (var i = 0; i < sets.length; i++) {
      var set = sets[i];
      var reps = Array.prototype.slice.call(set.getElementsByTagNameNS("*", "Representation"));
      var isVideo = /video/i.test(set.getAttribute("contentType") || set.getAttribute("mimeType") || "") ||
        reps.some(function (r) { return /video/i.test(r.getAttribute("mimeType") || "") || r.hasAttribute("height"); });
      if (!isVideo || !reps.length) continue;
      var items = reps.map(function (r) {
        return {
          el: r,
          w: num(r, "width") || num(set, "width"), h: num(r, "height") || num(set, "height"),
          fps: num(r, "frameRate") || num(set, "frameRate"), bw: num(r, "bandwidth"),
          codecs: r.getAttribute("codecs") || set.getAttribute("codecs") || ""
        };
      });
      var keep = new Set(keepSet(items,
        function (it) { return overSize(it.w, it.h) || overFps(it.fps) || badCodec(it.codecs) || overBitrate(it.bw); },
        function (it) { return it.w * it.h; }));
      items.forEach(function (it) {
        if (!keep.has(it)) { it.el.parentNode.removeChild(it.el); changed = true; }
      });
    }
    return changed ? new XMLSerializer().serializeToString(doc) : text;
  }

  function filterManifest(text) {
    if (!cfg.enabled || typeof text !== "string" || text.length > 1048576 || text.includes("\ufffd")) return text;
    try {
      if (/^\s*#EXTM3U/.test(text) && text.indexOf("#EXT-X-STREAM-INF") >= 0) return filterHls(text);
      if (text.indexOf("<MPD") >= 0) return filterDash(text);
    } catch (e) { /* never break a page: unfiltered */ }
    return text;
  }

  function maybeManifest(url, type) {
    // Only real manifests: buffering other responses here would delay streaming bodies.
    return /\.(m3u8|mpd)(\?|#|$)/i.test(url || "") || /mpegurl|dash\+xml/i.test(type || "");
  }

  // Only inspect a bounded prefix. Do not wait on cancel of the clone: its tee may wait for the other branch.
  function readManifest(r) {
    var reader;
    try { reader = r.clone().body.getReader(); } catch(e) { return Promise.resolve(null); }
    return new Promise(function(resolve){
      var decoder=new TextDecoder("utf-8",{fatal:true}),size=0,text="",done=false,checkMedia=true,nextPrefixCheck=1;
      // Only the optional inspection is timed; the original fetch/response is
      // not aborted. A slow or oversized clone fails open without filtering.
      var timer=setTimeout(function(){finish(null,true);},1500);
      function finish(value,cancel){
        if(done)return;done=true;clearTimeout(timer);
        if(cancel)try{Promise.resolve(reader.cancel()).catch(function(){});}catch(e){}
        text="";resolve(value);
      }
      function next(){
        if(done)return;
        Promise.resolve().then(function(){return reader.read();}).then(function(x){
          if(done)return;
          if(x.done){finish(text+decoder.decode(),false);return;}
          size+=x.value.byteLength;
          if(size>1048576){finish(null,true);return;}
          text+=decoder.decode(x.value,{stream:true});
          // RFC 8216: TARGETDURATION is media-playlist-only. Inspect at most a short prefix,
          // only a complete numeric line, and never an already recognized master.
          if(checkMedia&&text.length>=nextPrefixCheck){
            var prefix=text.slice(0,8192);
            // Geometrically spaced checks bound the work even for tiny chunks.
            nextPrefixCheck=Math.min(8192,Math.max(64,prefix.length*2));
            if(/^\s*#EXTM3U\r?\n/.test(prefix)&&
               !/#EXT-X-(?:I-FRAME-)?STREAM-INF:/.test(prefix)&&
               /(?:^|\n)#EXT-X-TARGETDURATION:[0-9]+\r?\n/.test(prefix)){
              finish(null,true);return;
            }
            if(prefix.length>=8192||/#EXT-X-(?:I-FRAME-)?STREAM-INF:/.test(prefix))checkMedia=false;
          }
          next();
        }).catch(function(){finish(null,true);});
      }
      next();
    });
  }

  // fetch()
  var origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = function () {
      var p = origFetch.apply(this, arguments);
      if (!cfg.enabled) return p;
      return p.then(function (r) {
        try {
          if (!r || r.status !== 200 || !maybeManifest(r.url, r.headers.get("content-type")) || Number(r.headers.get("content-length")) > 1048576) return r;
        } catch (e) { return r; }
        return readManifest(r).then(function (t) {
          if (t === null) return r;
          var f = filterManifest(t);
          if (f === t) return r;
          var headers = new Headers(r.headers);
          ["content-length","content-encoding","etag","content-md5","digest","content-digest"].forEach(function (h) { headers.delete(h); });
          var nr = new Response(f, { status: r.status, statusText: r.statusText, headers: headers });
          // Players resolve relative stream URLs against response.url; a new Response has none.
          var nativeClone=Response.prototype.clone,metadata={url:r.url,redirected:r.redirected,type:r.type};
          function preserve(response){
            Object.defineProperties(response,{
              url:{value:metadata.url},redirected:{value:metadata.redirected},type:{value:metadata.type},
              clone:{configurable:true,writable:true,value:function(){var copy=nativeClone.call(this);return this===response?preserve(copy):copy;}}
            });
            return response;
          }
          preserve(nr);
          // The replaced body is no longer needed; never await cancellation of a tee.
          if(r.body)try{Promise.resolve(r.body.cancel()).catch(function(){});}catch(e){}
          return nr;
        }).catch(function () { return r; });
      });
    };
  }

  // XMLHttpRequest (hls.js, dash.js and Shaka use it by default)
  var XO = window.XMLHttpRequest && XMLHttpRequest.prototype;
  if (XO) {
    var dText = Object.getOwnPropertyDescriptor(XO, "responseText");
    var dResp = Object.getOwnPropertyDescriptor(XO, "response");
    var origOpen = XO.open;
    XO.open = function (method, url) {
      this.__tvUrl = String(url);
      this.__tvDone = false;
      this.__tvText = null;
      this.__tvBuf = null;
      return origOpen.apply(this, arguments);
    };
    var filtered = function (x) {
      if (x.__tvDone) return;
      if (x.readyState !== 4) return;
      x.__tvDone = true;
      if (!cfg.enabled || x.status !== 200) return;
      try {
        if (!maybeManifest(x.responseURL || x.__tvUrl, x.getResponseHeader("content-type"))) return;
        var rt = x.responseType;
        if (rt === "" || rt === "text") {
          var t = dText.get.call(x), f = filterManifest(t);
          if (f !== t) x.__tvText = f;
        } else if (rt === "arraybuffer") {
          var buf = dResp.get.call(x);
          if (!buf || buf.byteLength > 1048576) return;
          var s = new TextDecoder("utf-8",{fatal:true}).decode(buf), g = filterManifest(s);
          if (g !== s) x.__tvBuf = new TextEncoder().encode(g).buffer;
        }
      } catch (e) { /* unfiltered */ }
    };
    if (dText && dText.get) {
      Object.defineProperty(XO, "responseText", {
        configurable: true, enumerable: dText.enumerable,
        get: function () { filtered(this); return this.__tvText !== null && this.__tvText !== undefined ? this.__tvText : dText.get.call(this); }
      });
    }
    if (dResp && dResp.get) {
      Object.defineProperty(XO, "response", {
        configurable: true, enumerable: dResp.enumerable,
        get: function () {
          filtered(this);
          if (this.__tvText !== null && this.__tvText !== undefined) return this.__tvText;
          if (this.__tvBuf) return this.__tvBuf;
          return dResp.get.call(this);
        }
      });
    }
  }
  // MEDIA KEYS (r/webos, LG C3, 2026-11-05): the remote's Play (evdev 207) and Pause (119), and buttons mapped to them
  // with Input Hook, reach the page as keydown "MediaPlay" / "Pause"; desktop Chrome sends media keys to the player
  // over D-Bus (MPRIS), which the TV doesn't have, so nothing happened. Here they control the page's main video:
  // the playing one, else the biggest visible one. A site that handles the key itself (calls preventDefault, like
  // YouTube's TV layout with keyCode 19/415) is left alone. Same-origin iframes are searched too.
  function mediaIn(doc, out) {
    try {
      doc.querySelectorAll("video, audio").forEach(function (m) { out.push(m); });
      doc.querySelectorAll("iframe").forEach(function (f) { try { if (f.contentDocument) mediaIn(f.contentDocument, out); } catch (e) {} });
    } catch (e) {}
    return out;
  }
  function mainMedia() {
    var all = mediaIn(document, []);
    var playing = all.filter(function (m) { return !m.paused && !m.ended; });
    if (playing.length) return playing[0];
    var best = null, area = 0;
    all.forEach(function (m) {
      var r = m.getBoundingClientRect(), a = r.width * r.height;
      if (a > area) { area = a; best = m; }
    });
    return best;
  }
  var MEDIA_KEYS = { MediaPlay: "play", MediaPause: "pause", Pause: "pause", MediaPlayPause: "toggle", MediaStop: "pause" };
  if (window === window.top) {
    window.addEventListener("keydown", function (e) {
      var act = MEDIA_KEYS[e.key] || (e.keyCode === 415 ? "play" : e.keyCode === 19 ? "pause" : null);
      if (!act) return;
      setTimeout(function () {
        if (e.defaultPrevented) return;
        var m = mainMedia();
        if (!m) return;
        if (act === "toggle") act = m.paused ? "play" : "pause";
        if (act === "play") { var p = m.play(); if (p && p.catch) p.catch(function () {}); } else m.pause();
      }, 0);
    }, false);
  }
})();
