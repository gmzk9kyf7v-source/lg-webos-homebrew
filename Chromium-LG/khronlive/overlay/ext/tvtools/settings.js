// TV Tools: settings shared by the background worker, the content bridge, the popup and the options page.
"use strict";

// The user agent of LG's own webOS TV web runtime, with this browser's Chromium version. Sites such as YouTube
// recognise "Web0S" / "SmartTV" and serve their TV layout, which is made for the remote.
var TV_UA = "Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 " +
  "Safari/537.36 WebAppManager";

// Presets for normal mobile/TV/desktop browser compatibility. No change to network security.
var TV_IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
var TV_DEFAULTS = {
  profile: "live",
  maxBitrate: 8,          // Mbps, 0 = automatic (no extra cap)
  maxRes: "auto",       // "auto" | 2160 | 1080 | 720 | 480 | 360 (2160 = 4K, opt-in: may stutter at start)
  maxFps: "auto",       // "auto" | 60 | 30
  codec: "auto",        // "auto" | "h264"
  disabledSites: [],    // host names where the video limits are off
  uaMode: "iphone",         // "tv" | "desktop" | "custom": which version of websites to ask for
  customUA: "",
  desktopSites: [],     // host names that always get the normal (desktop) user agent
  googleDesktop: true,  // Google search gets the desktop user agent (with the TV one it drops udm=14, the "Web" filter)
  lite: "auto",         // "auto" | "on" | "off": no animations, lazy images, no muted autoplay, plus V8 lite mode
                        // (set by run.sh at start). Auto = on when the TV had less than 200 MB free at start.
  discardMinutes: "auto", // unload background tabs after this many minutes; 0 = never. "auto" (2.5.0): after 30
                        // minutes (10 while Lite mode is on), and the oldest one when the TV runs low on memory
  tabLimit: 3,          // close the least recently used tab above this many tabs; 0 = no limit
  pauseHidden: false,   // pause videos when their tab goes to the background
  screenSaver: "auto",  // "auto" | "off" (2.6.0): "off" keeps the TV's screen saver away while the browser is in front;
                        // "auto" = the TV's own screen saver, except while a video or sound plays (the launcher)
  immersive: true,        // hide only web scrollbars while fullscreen
  autoVodRetry: true,     // event-driven authorized VOD recovery; independent of live profile
  autoRecovery: true,     // conservative recovery for confirmed, previously playing live video
  pageDark: false,        // optional color-scheme, no forced browser startup flag
  autoHidePointer: true,
  browserLanguage: "es", // UI language, applies at next restart
  settingsVersion: 8    // 2 (2.5.0): discardMinutes may be "auto"
};

var KL_BACKUP_ENUMS={
  profile:["live","performance","quality","economy","custom"],maxBitrate:[0,3,5,8,12],
  maxRes:["auto",2160,1080,720,480,360],maxFps:["auto",60,30],codec:["auto","h264"],
  uaMode:["iphone","tv","desktop","custom"],lite:["auto","on","off"],discardMinutes:["auto",0,5,15,30,60],
  tabLimit:[0,2,3,5,8,10],screenSaver:["auto","off"],browserLanguage:["es","en-US"]
};
var KL_SITE_LIST_LIMIT=1000, KL_BACKUP_TEXT_LIMIT=600000;
var KL_BACKUP_BOOL=["googleDesktop","pauseHidden","immersive","autoRecovery","autoVodRetry","pageDark","autoHidePointer"];
function klBackupValue(key,value){
  if(Object.prototype.hasOwnProperty.call(KL_BACKUP_ENUMS,key)){
    if(!KL_BACKUP_ENUMS[key].includes(value))throw Error("Valor no válido: "+key);return value;
  }
  if(KL_BACKUP_BOOL.includes(key)){if(typeof value!=="boolean")throw Error("Valor no válido: "+key);return value;}
  if(key==="customUA"){if(typeof value!=="string"||value.length>1024||/[\x00-\x1f\x7f]/.test(value))throw Error("Agente no válido");return value;}
  if(["desktopSites","disabledSites"].includes(key)){
    if(!Array.isArray(value)||value.length>KL_SITE_LIST_LIMIT||value.some(v=>typeof v!=="string"||v.length>253||!/^\[?[A-Za-z0-9._:-]+\]?$/.test(v)))throw Error("Lista de webs no válida o demasiado grande");
    return [...new Set(value.map(v=>v.toLowerCase()))];
  }
  throw Error("Ajuste no reconocido: "+key);
}

// Tab unloading for "auto": minutes (Lite mode on / off), and below how many MB available the oldest background tab
// goes. Chrome's Memory Saver does the time part too, but even its "aggressive" level waits 2 hours. 100 MB: webOS's memory manager closes the whole app at about 60-75 MB available (owner's 43UR7500), and
// Chrome's own urgent discarding (patch 0064) acts only at critical pressure, below 20 MB (run.sh).
var TV_LITE_DISCARD_MINUTES = 10, TV_DISCARD_MINUTES = 30, TV_LOW_MEMORY_MB = 100;

// true when `host` is `site` or one of its subdomains
function tvHostMatch(host,list,inheritedOnly=false){
  if(!host||!Array.isArray(list))return null;
  host=host.toLowerCase();
  var best=null;
  for(var s of list){
    if(typeof s!=="string"||!s)continue;
    s=s.toLowerCase();
    if((!inheritedOnly&&host===s)||host.endsWith("."+s)){
      if(!best||s.length>best.length)best=s;
    }
  }
  return best;
}
function tvHostIn(host,list){
  if(!host||!Array.isArray(list))return false;
  host=host.toLowerCase();
  return list.some(s=>typeof s==="string"&&!!s&&(host===s.toLowerCase()||host.endsWith("."+s.toLowerCase())));
}

// Google's own sites on any country domain (google.com, www.google.de, google.co.uk), not YouTube.
var TV_GOOGLE_RE = /^([^.\/]+\.)*google\.[a-z]{2,3}(\.[a-z]{2})?$/i;
function tvIsGoogle(host) { return !!host && TV_GOOGLE_RE.test(host); }

// The user agent to send, or null for Chromium's own (desktop) one.
function tvUserAgent(s) {
  if (s.uaMode === "tv") return TV_UA;
  if (s.uaMode === "iphone") return TV_IPHONE_UA;
  if (s.uaMode === "custom" && typeof s.customUA==="string" && s.customUA.length<=1024 && !/[\x00-\x1f\x7f]/.test(s.customUA) && s.customUA.trim()) return s.customUA.trim();
  return null;
}

// What "Auto" means. With the TV's hardware decoder: any codec up to 1080p60 (bigger streams don't fit the TV's
// memory). With a hardware decoder for H.264 only (webOS 4, NDL API 1): H.264 up to 1080p30; other codecs would be
// decoded in software, and 1080p VP9/AV1 in software filled an 844 MB TV until webOS closed the app (2026-11-04).
// Without it (software decoding): H.264 up to 720p30, the only thing the CPU decodes smoothly.
// Lite mode setting: "auto", "on" or "off" (before 1.1.1 it was false/true; false was the default, so it becomes Auto).
function tvLiteSetting(v) {
  if (v === true || v === "on") return "on";
  return v === "off" ? "off" : "auto";
}

function tvEffective(s, hardware, host, hwH264, lowMem) {
  var hw = hardware !== false, h264hw = hw && hwH264 === true;
  return {
    enabled: !tvHostIn(host, s.disabledSites),
    hardware: hw,
    profile: s.profile,
    maxBitrate: (Number(s.maxBitrate) || 0) * 1000000,
    maxHeight: s.maxRes === "auto" ? (hw ? 1080 : 720) : Number(s.maxRes),
    maxFps: s.maxFps === "auto" ? (hw && !h264hw ? 60 : 30) : Number(s.maxFps),
    h264Only: s.codec === "h264" || (s.codec === "auto" && (!hw || h264hw)),
    ua: tvHostIn(host, s.desktopSites) || (s.googleDesktop !== false && tvIsGoogle(host)) ? null : tvUserAgent(s),
    lite: tvLiteSetting(s.lite) === "on" || (tvLiteSetting(s.lite) === "auto" && lowMem === true),
    pauseHidden: !!s.pauseHidden,
    immersive: s.immersive !== false,
    autoVodRetry: s.autoVodRetry !== false && !tvHostIn(host,s.disabledSites),
    autoRecovery: s.autoRecovery !== false && s.profile === "live" && !tvHostIn(host,s.disabledSites),
    pageDark: s.pageDark === true,
    autoHidePointer: s.autoHidePointer !== false
  };
}

// Lite mode in effect: On, or Auto on a TV that had less than 200 MB free when the browser opened.
function tvLiteOn(s, lowMem) {
  var l = tvLiteSetting(s.lite);
  return l === "on" || (l === "auto" && lowMem === true);
}

// Minutes after which background tabs are unloaded (0 = never), and whether low memory unloads one at once.
function tvDiscard(s, lowMem) {
  if (s.discardMinutes === "auto") {
    return { minutes: tvLiteOn(s, lowMem) ? TV_LITE_DISCARD_MINUTES : (s.profile === "live" ? 15 : s.profile === "performance" ? 10 : TV_DISCARD_MINUTES), onLowMemory: true };
  }
  return { minutes: Number(s.discardMinutes) || 0, onLowMemory: false };
}

// Repair only invalid fields in memory; do not overwrite persisted settings on read.
function tvNormalizeSettings(raw){
  raw=raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:{};
  var s={...TV_DEFAULTS,...raw};
  for(var k of [...Object.keys(KL_BACKUP_ENUMS),...KL_BACKUP_BOOL,"customUA","desktopSites","disabledSites"]){
    if(k==="lite"){s.lite=tvLiteSetting(s.lite);continue;}
    if(k==="desktopSites"||k==="disabledSites"){
      // Preserve valid entries even if one stored entry is malformed. Existing lists are not truncated.
      s[k]=Array.isArray(s[k])?[...new Set(s[k].filter(v=>typeof v==="string"&&v.length<=253&&/^\[?[A-Za-z0-9._:-]+\]?$/.test(v)).map(v=>v.toLowerCase()))]:[];
      continue;
    }
    try{s[k]=klBackupValue(k,s[k]);}catch(e){s[k]=TV_DEFAULTS[k];}
  }
  if(!(raw.settingsVersion>=4)&&raw.uaMode==="tv")s.uaMode="iphone";
  if(!(raw.settingsVersion>=2)&&Number(raw.discardMinutes)===0)s.discardMinutes="auto";
  s.settingsVersion=8;delete s.autoMonitor;delete s.darkMode;delete s.blockAds;
  return s;
}
function tvLoad() {
  return chrome.storage.local.get(["settings","hardware","hwH264","lowMem","freeMB"]).then(function(r){
    return {settings:tvNormalizeSettings(r.settings),hardware:r.hardware!==false,hwH264:r.hwH264===true,
      lowMem:r.lowMem===true,freeMB:typeof r.freeMB==="number"?r.freeMB:null};
  });
}
function tvSave(settings){return chrome.storage.local.set({settings:settings});}
// Extension pages request operations, not stale snapshots. Worker merges against current storage.
async function tvChange(change){
  var result=await chrome.runtime.sendMessage({type:"kl-settings-change",change:change});
  if(!result||result.ok!==true||!result.settings)throw Error("No se pudieron guardar los ajustes. Vuelve a intentarlo.");
  return tvNormalizeSettings(result.settings);
}
function tvApplyChange(current,change){
  if(!change||typeof change!=="object")throw Error("Cambio no válido");
  var next={...current},key=change.key;
  if(change.kind==="set"){
    if(!Object.prototype.hasOwnProperty.call(TV_DEFAULTS,key)||["settingsVersion","desktopSites","disabledSites"].includes(key))throw Error("Ajuste no válido");
    var value=klBackupValue(key,change.value);
    if(next[key]===value)return next;
    if(key==="profile")tvApplyProfile(next,value);
    else{next[key]=value;if(Object.prototype.hasOwnProperty.call(TV_PROFILES.live,key))next.profile="custom";}
  }else if(change.kind==="site"){
    if(!["desktopSites","disabledSites"].includes(key)||typeof change.add!=="boolean")throw Error("Lista no válida");
    var host=klBackupValue(key,[change.host])[0];
    var already=next[key].includes(host);
    next[key]=next[key].filter(h=>h!==host);
    if(change.add){
      if(!already&&next[key].length>=KL_SITE_LIST_LIMIT)throw Error("Lista de webs demasiado grande; elimina una excepción antes de añadir otra");
      next[key].push(host);
    }
    if(change.google===true&&key==="desktopSites"&&tvIsGoogle(host))next.googleDesktop=true;
  }else if(change.kind==="restore"){
    if(change.mode==="recommended")next=tvRestoreRecommended(next);
    else if(change.mode==="all")next={...TV_DEFAULTS,disabledSites:[],desktopSites:[]};
    else throw Error("Restauración no válida");
  }else if(change.kind==="import"){
    next=klBackupImport(change.text,next).settings;
  }else throw Error("Cambio no válido");
  return next;
}

var TV_PROFILES = {
  live: {maxRes:"auto",maxFps:"auto",maxBitrate:8,codec:"auto",lite:"auto",discardMinutes:"auto",tabLimit:3,pauseHidden:false},
  performance: {maxRes:720,maxFps:30,maxBitrate:5,codec:"auto",lite:"auto",discardMinutes:"auto",tabLimit:2,pauseHidden:false},
  quality: {maxRes:"auto",maxFps:"auto",maxBitrate:0,codec:"auto",lite:"off",discardMinutes:"auto",tabLimit:5,pauseHidden:false},
  economy: {maxRes:720,maxFps:30,maxBitrate:3,codec:"h264",lite:"on",discardMinutes:"auto",tabLimit:3,pauseHidden:true}
};
function tvApplyProfile(s, profile) {
  if (Object.prototype.hasOwnProperty.call(TV_PROFILES, profile)) Object.assign(s, TV_PROFILES[profile]);
  s.profile = profile;
}

// Restore only the recommended playback/automation values, preserving unrelated preferences.
function tvRestoreRecommended(s){
  var next={...s};delete next.autoMonitor;
  tvApplyProfile(next,"live");
  Object.assign(next,{autoRecovery:true,autoVodRetry:true,immersive:true,autoHidePointer:true});
  return next;
}
