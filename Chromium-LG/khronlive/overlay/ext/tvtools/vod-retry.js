"use strict";
// One-shot VOD test. Network requests run in the content script's web
// origin, never in the privileged extension worker. No URL rewrites, headers,
// credentials, media segments, keys, or redirects are introduced.
var KLVodRetry=(function(){
  var tried=new WeakMap();
  var MAX_FILES=8,MAX_FILE=131072,MAX_TOTAL=524288,DEADLINE=6000;
  function rangeError(v){
    return !!(v&&v.error&&typeof v.error.message==="string"&&v.error.message.includes("Range requests are not allowed for cross-origin content"));
  }
  function declaredResource(v){
    if(v.hasAttribute("src"))return v.getAttribute("src")&&v.src||null;
    var children=v.querySelectorAll("source");
    if(children.length!==1)return null;
    return children[0].getAttribute("src")&&children[0].src||null;
  }
  function inspect(v){
    function no(reason){return {reason:reason,src:null};}
    try{
      if(!v||v.tagName!=="VIDEO"||!v.isConnected||v.ownerDocument.visibilityState!=="visible")return no("inaccessible");
      if(v.paused!==true||v.ended||v.seeking)return no("playing");
      if(v.srcObject||v.mediaKeys)return no("protected");
      if(v.hasAttribute("crossorigin"))return no("existing-cors");
      if(!v.error||![2,3,4].includes(v.error.code))return no("no-error");
      if(v.duration===Infinity)return no("live");
      // Error 4 / HAVE_NOTHING / NETWORK_NO_SOURCE can leave duration NaN
      // and currentSrc empty. The declared resource must still be unambiguous.
      var early=(Number.isNaN(v.duration)||(Number.isFinite(v.duration)&&v.duration>=0))&&v.readyState===0&&v.networkState===3&&!v.ended;
      if(!early&&(!Number.isFinite(v.duration)||v.duration<=0))return no("duration");
      if(!Number.isFinite(v.currentTime)||v.currentTime<0||v.currentTime>.25)return no("position");
      if(!v.hasAttribute("src")&&v.querySelectorAll("source").length!==1)return no("ambiguous");
      var declared=declaredResource(v);
      if(!declared)return no("no-source");
      if(v.currentSrc&&v.currentSrc!==declared)return no("source-changed");
      if(!v.currentSrc&&!early)return no("no-source");
      var url=new URL(declared);
      if(!["http:","https:"].includes(url.protocol)||url.username||url.password||url.hash||!/\.m3u8$/i.test(url.pathname))return no("not-hls");
      if(tried.get(v)===url.href)return no("tried");
      if(!rangeError(v)&&![3,4].includes(v.error.code))return no("other-error");
      // Inspect a failed candidate only, never scan geometry during healthy live.
      function visible(el){
        var w=el.ownerDocument.defaultView,r=el.getBoundingClientRect();
        if(!w||!r||![r.left,r.top,r.width,r.height,w.innerWidth,w.innerHeight].every(Number.isFinite))return false;
        var style=w.getComputedStyle(el);
        if(style.display==="none"||style.visibility!=="visible"||Number(style.opacity)===0)return false;
        return Math.min(r.left+r.width,w.innerWidth)-Math.max(r.left,0)>=160&&
               Math.min(r.top+r.height,w.innerHeight)-Math.max(r.top,0)>=90;
      }
      if(!visible(v))return no("hidden");
      // The manual diagnostic may inspect one same-origin iframe. Require it
      // to be visible too. Cross-origin inaccessible frames remain untouched.
      var frame=v.ownerDocument.defaultView.frameElement;
      if(frame&&!visible(frame))return no("hidden");
      return {reason:null,src:url.href,early:early};
    }catch(e){return no("inaccessible");}
  }
  function source(v){return inspect(v).src;}
  function fail(code){throw new Error(code);}
  // Minimal, deliberately conservative classifier for finite, unencrypted HLS.
  // Never parse or request segment URLs. For a master, verify every indicated
  // media playlist, bounded to eight files and a single non-recursive level.
  function classify(text){
    var lines=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    if(lines[0]!=="#EXTM3U"||text.includes("\u0000"))fail("not-playlist");
    if(lines.some(x=>/^#EXT-X-(?:SESSION-KEY|DEFINE|CONTENT-STEERING|IMAGE-STREAM-INF):/.test(x)||
       (/^#EXT-X-KEY:/.test(x)&&x!=="#EXT-X-KEY:METHOD=NONE")))fail("protected");
    var master=lines.some(x=>/^#EXT-X-(?:STREAM-INF|MEDIA|I-FRAME-STREAM-INF):/.test(x));
    if(!master){
      if(!lines.includes("#EXT-X-ENDLIST")||lines.some(x=>/^#EXT-X-PLAYLIST-TYPE:/.test(x)&&x!=="#EXT-X-PLAYLIST-TYPE:VOD"))fail("not-vod");
      // Require actual media entries; an empty playlist isn't proof of VOD.
      var pending=false,segments=0,endListSeen=false;
      for(var i=1;i<lines.length;i++){
        var line=lines[i];
        if(line==="#EXT-X-ENDLIST"){if(endListSeen)fail("not-playlist");endListSeen=true;}
        else if(line.startsWith("#EXTINF:")){
          if(pending||!/^#EXTINF:[0-9]+(?:\.[0-9]+)?,/.test(line))fail("not-playlist");
          pending=true;
        }else if(!line.startsWith("#")){
          if(!pending)fail("not-playlist");
          pending=false;segments++;
        }
      }
      if(pending||!segments)fail("not-playlist");
      return {kind:"vod"};
    }
    var refs=[];
    function uri(line,required){
      var input=line.slice(line.indexOf(":")+1),attrs=new Map(),pos=0;
      // Parse quoted commas too; reject malformed and duplicate attributes.
      var pattern=/([A-Z0-9-]+)=("[^"\r\n]*"|[^,"\s]+)(,|$)/y;
      while(pos<input.length){
        pattern.lastIndex=pos;var m=pattern.exec(input);
        if(!m||attrs.has(m[1]))fail("not-playlist");
        attrs.set(m[1],m[2]);pos=pattern.lastIndex;
        if(m[3]&&pos===input.length)fail("not-playlist");
      }
      var val=attrs.get("URI");
      if(val&&/^"[^"]+"$/.test(val)){refs.push(val.slice(1,-1));return;}
      if(required||attrs.has("URI"))fail("not-playlist");
    }
    for(var i=1;i<lines.length;i++){
      var l=lines[i];
      if(l.startsWith("#EXT-X-STREAM-INF:")){
        if(!lines[i+1]||lines[i+1].startsWith("#"))fail("not-playlist");
        refs.push(lines[++i]);
      }else if(l.startsWith("#EXT-X-MEDIA:"))uri(l,false);
      else if(l.startsWith("#EXT-X-I-FRAME-STREAM-INF:"))uri(l,true);
      else if(l.startsWith("#EXT")&&!/^#EXT-X-(?:VERSION:|INDEPENDENT-SEGMENTS$|START:)/.test(l))fail("not-playlist");
      else if(!l.startsWith("#"))fail("not-playlist");
      if(refs.length>MAX_FILES-1)fail("limit");
    }
    if(!refs.length)fail("not-playlist");
    return {kind:"master",refs:refs};
  }
  async function verify(src,external){
    var ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),DEADLINE),total=0,count=0;
    var cancel=()=>ctrl.abort();
    if(external){if(external.aborted)ctrl.abort();else external.addEventListener("abort",cancel,{once:true});}
    async function read(url){
      if(ctrl.signal.aborted)fail("timeout");
      if(++count>MAX_FILES)fail("limit");
      var r=await fetch(url,{mode:"cors",credentials:"omit",redirect:"error",cache:"no-store",signal:ctrl.signal});
      if(ctrl.signal.aborted)fail("timeout");
      if(!r.ok||r.status!==200||!["cors","basic"].includes(r.type)||r.redirected||r.url!==url)fail("cors");
      // A basic response is valid only for the actual document origin.
      if(r.type==="basic"&&new URL(url).origin!==location.origin)fail("cors");
      var mime=(r.headers.get("content-type")||"").split(";")[0].trim().toLowerCase();
      if(!["application/vnd.apple.mpegurl","application/x-mpegurl","audio/mpegurl","audio/x-mpegurl"].includes(mime))fail("not-playlist");
      if(Number(r.headers.get("content-length"))>MAX_FILE||!r.body)fail("limit");
      var reader=r.body.getReader(),size=0,decoder=new TextDecoder("utf-8",{fatal:true}),out="",done=false;
      try{
        while(true){
          var part=await reader.read();
          if(ctrl.signal.aborted)fail("timeout");
          if(part.done){done=true;break;}
          size+=part.value.byteLength;total+=part.value.byteLength;
          if(size>MAX_FILE||total>MAX_TOTAL)fail("limit");
          out+=decoder.decode(part.value,{stream:true});
        }
        return classify(out+decoder.decode());
      }finally{if(!done)try{Promise.resolve(reader.cancel()).catch(()=>{});}catch(e){}}
    }
    try{
      var main=await read(src);
      if(main.kind==="master"){
        var root=new URL(src),seen=new Set();
        for(var ref of main.refs){
          if(/[\\{}\s]/.test(ref))fail("not-playlist");
          var child=new URL(ref,root);
          if(child.origin!==root.origin||child.username||child.password||child.hash||child.href===src||!/\.m3u8$/i.test(child.pathname))fail("not-playlist");
          seen.add(child.href);
        }
        for(var url of seen){if((await read(url)).kind!=="vod")fail("not-vod");}
      }
      if(ctrl.signal.aborted)fail("timeout");
      return {ok:true};
    }catch(e){
      var known=["cors","not-playlist","not-vod","protected","limit"];
      return {ok:false,reason:external&&external.aborted?"changed":ctrl.signal.aborted?"timeout":known.includes(e.message)?e.message:"cors"};
    }finally{clearTimeout(timer);if(external)external.removeEventListener("abort",cancel);ctrl.abort();}
  }
  // Scope our attribute to this selected resource. Do not reload on a source
  // change or overwrite a crossorigin setting later chosen by the page.
  // Observe only the one element we modified, never the whole document.
  function watchSource(v,expected){
    var obs=null,closed=false;
    function cleanup(restore){
      if(closed)return;closed=true;
      if(obs)obs.disconnect();
      if(v.removeEventListener){v.removeEventListener("loadstart",check);v.removeEventListener("emptied",check);}
      if(restore&&v.getAttribute("crossorigin")==="anonymous")v.removeAttribute("crossorigin");
    }
    function check(){
      try{if(!v.isConnected||v.srcObject||declaredResource(v)!==expected)cleanup(true);}
      catch(e){cleanup(true);}
    }
    try{
      if(typeof MutationObserver!=="undefined"){
        obs=new MutationObserver(records=>{
          if(records.some(m=>m.type==="attributes"&&m.target===v&&m.attributeName==="crossorigin"))cleanup(false);
          else check();
        });
        obs.observe(v,{attributes:true,attributeFilter:["src","crossorigin"],childList:true,subtree:true});
      }
      if(v.addEventListener){v.addEventListener("loadstart",check);v.addEventListener("emptied",check);}
      return cleanup;
    }catch(e){cleanup(true);throw e;}
  }
  function retry(v,expected){
    if(!expected||source(v)!==expected)return false;
    tried.set(v,expected);
    var cleanup=null;
    try{v.setAttribute("crossorigin","anonymous");cleanup=watchSource(v,expected);v.load();return true;}
    catch(e){try{if(cleanup)cleanup(true);else if(v.getAttribute("crossorigin")==="anonymous")v.removeAttribute("crossorigin");}catch(_){}return false;}
  }
  function isCurrent(v,expected){
    try{return v.isConnected&&declaredResource(v)===expected&&!v.srcObject;}catch(e){return false;}
  }
  return {source,inspect,rangeError,verify,retry,isCurrent};
})();
