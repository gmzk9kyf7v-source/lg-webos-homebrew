"use strict";
// This does not bypass CORS. It requests the normal anonymous media mode,
// leaving Chromium and the server to authorize or reject every resource.
var KLVodRetry=(function(){
  var tried=new WeakSet();
  function rangeError(v){
    return !!(v&&v.error&&typeof v.error.message==="string"&&v.error.message.includes("Range requests are not allowed for cross-origin content"));
  }
  function source(v){
    try{
      if(!v||v.tagName!=="VIDEO"||!v.isConnected||v.paused!==true||v.ended||v.seeking||
         v.srcObject||v.mediaKeys||v.hasAttribute("crossorigin")||tried.has(v)||
         !v.error||![2,3,4].includes(v.error.code)||
         !Number.isFinite(v.duration)||v.duration<=0||
         !Number.isFinite(v.currentTime)||v.currentTime<0||v.currentTime>.25||
         v.ownerDocument.visibilityState!=="visible")return null;
      var url=new URL(v.currentSrc);
      if(!["http:","https:"].includes(url.protocol)||url.username||url.password)return null;
      // Do not guess HLS from opaque URLs. For a known HLS range error, or
      // an explicit HLS manifest with a parser/format error, a manual test
      // is possible. Network errors alone do not authorize a retry.
      if(!rangeError(v)&&(!/\.m3u8$/i.test(url.pathname)||![3,4].includes(v.error.code)))return null;
      // Never replace a URL, source object, or select an alternate source.
      if(v.hasAttribute("src")){if(v.src!==v.currentSrc)return null;}
      else {var children=v.querySelectorAll("source");if(children.length!==1||children[0].src!==v.currentSrc)return null;}
      var r=v.getBoundingClientRect();if(!(r.width>=160&&r.height>=90))return null;
      return v.currentSrc;
    }catch(e){return null;}
  }
  function retry(v,expected){
    if(!expected||source(v)!==expected)return false;
    tried.add(v);
    try{
      v.setAttribute("crossorigin","anonymous");v.load();
      return true; // load initiated, not proof of playback
    }catch(e){
      try{v.removeAttribute("crossorigin");}catch(_){}
      return false;
    }
  }
  return {source,rangeError,retry};
})();
