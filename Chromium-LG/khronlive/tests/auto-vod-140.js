"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),{webcrypto}=require("node:crypto");
const base=path.join(__dirname,"../overlay/ext/tvtools"),read=f=>fs.readFileSync(path.join(base,f),"utf8");
const src="https://media.example.test/vod.m3u8",live="https://media.example.test/live.m3u8";
const vod="#EXTM3U\n#EXT-X-PLAYLIST-TYPE:VOD\n#EXTINF:20,\nsegment.ts\n#EXT-X-ENDLIST\n";
const wait=(ms=25)=>new Promise(resolve=>setTimeout(resolve,ms));
async function environment(over={}){
  let videos=[],audios=[],scans=0,requests=[],events={},winEvents={},listener,storageListener,stored,config={lite:false,autoVodRetry:true,...over.config};
  let body=vod,fetchMode="cors",defer=null,observers=[];
  function on(map,n,f){(map[n]||(map[n]=[])).push(f);}
  function emit(type,ev={},map=events){for(const f of map[type]||[])f({type,isTrusted:true,...ev});}
  const doc={visibilityState:"visible",defaultView:{innerWidth:1920,innerHeight:1080,getComputedStyle:v=>v.style||{visibility:"visible",display:"block",opacity:"1"}},addEventListener(n,f){on(events,n,f)},removeEventListener(n,f){events[n]=(events[n]||[]).filter(x=>x!==f)},dispatchEvent(){},
    querySelectorAll(s){scans++;return s==="video"?videos:s==="audio"?audios:[]}};
  const win={addEventListener(n,f){on(winEvents,n,f)},removeEventListener(n,f){winEvents[n]=(winEvents[n]||[]).filter(x=>x!==f)}};win.top=over.frame?{}:win;
  const navigator={onLine:true};
  class Observer{
    constructor(fn){this.fn=fn;this.stopped=false;observers.push(this);}
    observe(el){this.el=el;}
    disconnect(){this.stopped=true;}
  }
  function mutation(v,attr,target=v){for(const o of observers)if(o.el===v&&!o.stopped)o.fn([{type:"attributes",target,attributeName:attr}]);}
  const ctx=vm.createContext({document:doc,window:win,location:{hostname:"test.invalid",origin:"https://test.invalid"},performance:{getEntriesByType:()=>[]},
    navigator,chrome:{runtime:{id:"test-extension",getURL:n=>"chrome-extension://test-extension/"+n,onMessage:{addListener:f=>listener=f}},
      storage:{onChanged:{addListener:f=>storageListener=f}}},
    localStorage:{getItem(){return stored},setItem(k,v){stored=v}},CustomEvent:class{},URL,crypto:webcrypto,MutationObserver:Observer,
    tvLoad:async()=>({settings:config}),tvEffective:s=>s,AbortController,TextDecoder,setTimeout,clearTimeout,
    fetch:async(url,opt)=>{
      requests.push(url);assert.equal(opt.mode,"cors");assert.equal(opt.credentials,"omit");assert.equal(opt.redirect,"error");
      if(defer)await defer(opt.signal);
      if(opt.signal.aborted)throw Error("aborted");
      if(fetchMode==="deny")throw Error("CORS denied");
      return {ok:true,status:200,type:fetchMode,redirected:false,url,headers:{get:n=>n==="content-type"?"application/vnd.apple.mpegurl":null},body:new Response(body).body};
    }});
  for(const f of ["vod-retry.js","auto-vod.js","bridge.js"])vm.runInContext(read(f),ctx);
  await wait(0);
  function video(over={}){
    const attrs=new Map([["src",src]]),ev={};
    const v={tagName:"VIDEO",isConnected:true,ownerDocument:doc,paused:true,ended:false,seeking:false,
      srcObject:null,mediaKeys:null,duration:NaN,currentTime:0,currentSrc:"",src,
      error:{code:4,message:"source not supported"},readyState:0,networkState:3,videoWidth:0,videoHeight:0,muted:false,volume:1,
      loads:0,plays:0,hasAttribute:n=>attrs.has(n),getAttribute:n=>attrs.get(n)||null,
      setAttribute(n,val){attrs.set(n,val);},removeAttribute(n){attrs.delete(n);},
      querySelectorAll:()=>[],getBoundingClientRect:()=>({left:100,top:100,width:640,height:360}),contains:t=>t===v,
      buffered:{length:0},getVideoPlaybackQuality:()=>({totalVideoFrames:0,droppedVideoFrames:0}),
      addEventListener(n,f){on(ev,n,f)},removeEventListener(n,f){ev[n]=(ev[n]||[]).filter(x=>x!==f);},
      load(){this.loads++;},play(){this.plays++;return Promise.resolve();},...over};
    v.changeSource=function(url){attrs.set("src",url);v.src=url;v.currentSrc=url;mutation(v,"src");};
    v.changeCors=function(value){attrs.set("crossorigin",value);mutation(v,"crossorigin");};
    v.emit=function(n){emit(n,{target:v},ev);};
    return v;
  }
  const overlay={getBoundingClientRect:()=>({left:300,top:250,width:45,height:45})};
  function click(target=overlay,x=320,y=270,trusted=true){emit("click",{target,button:0,clientX:x,clientY:y,detail:1,isTrusted:trusted});}
  function err(v){emit("error",{target:v});}
  function stats(){let reply;listener({type:"khronlive-stats"},{id:"test-extension"},r=>reply=r);return reply;}
  function manual(ticket){return new Promise(resolve=>listener({type:"khronlive-vod-cors",ticket},{id:"test-extension",url:"chrome-extension://test-extension/popup.html"},resolve));}
  return {doc,win,navigator,ctx,requests,video,click,err,emit,stats,manual,observers,overlay,
    setVideos:v=>videos=v,setAudios:a=>audios=a,scans:()=>scans,setBody:b=>body=b,setMode:m=>fetchMode=m,setDefer:d=>defer=d,
    async configure(c){config=c;storageListener({settings:true},"local");await wait(0);}};
}
(async()=>{
  let h=await environment(),v=h.video();h.setVideos([v]);
  // No automatic traffic for background/preload/synthetic events or idle clicks.
  h.err(v);await wait();assert.equal(h.requests.length,0);
  h.click(h.overlay,320,270,false);await wait();assert.equal(h.requests.length,0);
  h.click(h.overlay,2,2);await wait();assert.equal(h.requests.length,0);
  h.click();await wait();assert.deepEqual(h.requests,[src]);assert.equal(v.loads,1);assert.equal(v.plays,1);
  assert.equal(v.getAttribute("crossorigin"),"anonymous");assert.equal(h.stats().autoVod.state,"playing");assert(!JSON.stringify(h.stats()).includes(src));
  // Restore exactly the attribute we own when the page reuses the element.
  v.changeSource(live);assert.equal(v.hasAttribute("crossorigin"),false);assert.equal(v.loads,1);assert.equal(v.plays,1);assert.equal(h.stats().autoVod,null);assert(h.observers.every(o=>o.stopped));
  // Long VOD retry must also restore the attribute before a live channel.
  const longVod="#EXTM3U\n#EXT-X-VERSION:4\n#EXT-X-TARGETDURATION:6\n#EXT-X-PLAYLIST-TYPE:VOD\n"+Array.from({length:3000},(_,i)=>"#EXTINF:6.000,\n#EXT-X-BYTERANGE:3000000@"+(i*3000000)+"\nmovie.ts\n").join("")+"#EXT-X-ENDLIST\n";
  assert(Buffer.byteLength(longVod)>131072&&Buffer.byteLength(longVod)<262144);
  let long=await environment(),film=long.video();long.setVideos([film]);long.setBody(longVod);long.err(film);long.click();await wait(100);
  assert.deepEqual(long.requests,[src]);assert.equal(film.loads,1);assert.equal(film.plays,1);
  film.changeSource(live);assert(!film.hasAttribute("crossorigin"));film.error=null;film.duration=Infinity;film.paused=false;
  long.click();long.emit("play",{target:film});await wait();assert.deepEqual(long.requests,[src]);assert.equal(film.loads,1);
  long=await environment();film=long.video();long.setVideos([film]);long.setBody(longVod.replace("#EXT-X-ENDLIST","").replace("#EXT-X-PLAYLIST-TYPE:VOD",""));
  long.err(film);long.click();await wait(100);assert.deepEqual(long.requests,[src]);assert.equal(film.loads,0);assert.equal(film.plays,0);assert.equal(long.stats().autoVod.reason,"not-vod");
  // The next film in the same element can be recovered independently.
  const second="https://media.example.test/second.m3u8";v.changeSource(second);v.currentSrc="";h.err(v);h.click();await wait();assert.equal(v.loads,2);assert.equal(v.plays,2);
  v.changeCors("use-credentials");v.changeSource(live);assert.equal(v.getAttribute("crossorigin"),"use-credentials");
  // A real play event following a user action can precede the error.
  h=await environment();v=h.video({paused:false,error:null});h.setVideos([v]);h.click(h.overlay,2,2);h.emit("play",{target:v});v.paused=true;v.error={code:4};h.err(v);await wait();assert.equal(v.plays,1);
  // Healthy direct: no extra network, no scan on the ordinary interaction.
  h=await environment();v=h.video({duration:Infinity,error:null,paused:false});h.setVideos([v]);const scans=h.scans();h.click();h.emit("play",{target:v});await wait();assert.equal(h.requests.length,0);assert.equal(h.scans(),scans);assert.equal(v.loads,0);
  v.paused=true;v.error={code:4};h.err(v);h.click();await wait();assert.equal(h.requests.length,0);assert.equal(v.loads,0);
  // An unidentified failing live playlist may be read once, never reloaded.
  h=await environment();v=h.video();h.setVideos([v]);h.setBody(vod.replace("#EXT-X-ENDLIST","").replace("#EXT-X-PLAYLIST-TYPE:VOD",""));
  h.err(v);h.click();await wait();assert.equal(h.requests.length,1);assert.equal(v.loads,0);assert.equal(h.stats().autoVod.reason,"not-vod");
  h.click();await wait();assert.equal(h.requests.length,1);
  // Unauthorized or protected streams never reload; manual remains available.
  h=await environment();v=h.video();h.setVideos([v]);h.setMode("deny");h.err(v);h.click();await wait();assert.equal(v.loads,0);assert.equal(h.stats().autoVod.reason,"cors");assert(h.stats().corsTicket);
  h=await environment();v=h.video({mediaKeys:{}});h.setVideos([v]);h.err(v);h.click();await wait();assert.equal(h.requests.length,0);
  h=await environment();v=h.video();h.setVideos([v,h.video({paused:false,error:null})]);h.err(v);h.click();await wait();assert.equal(h.requests.length,0);
  h=await environment();v=h.video();h.setVideos([v]);h.setAudios([{paused:false}]);h.err(v);h.click();await wait();assert.equal(h.requests.length,0);
  // Cancels before mutation if the video changes or tab is hidden in flight.
  h=await environment();v=h.video();h.setVideos([v]);let unblock;h.setDefer(()=>new Promise(r=>unblock=r));h.err(v);h.click();await wait();
  assert.equal(h.stats().autoVod.state,"checking");assert.equal(h.stats().corsTicket,null);
  v.changeSource(live);h.emit("loadstart",{target:v});unblock();await wait();assert.equal(v.loads,0);assert.equal(v.plays,0);assert.equal(h.stats().autoVod,null);
  h=await environment();v=h.video();h.setVideos([v]);h.setDefer(s=>new Promise((resolve,reject)=>s.addEventListener("abort",()=>reject(Error("abort")),{once:true})));h.err(v);h.click();await wait();
  h.doc.visibilityState="hidden";h.emit("visibilitychange");await wait();assert.equal(v.loads,0);assert.equal(v.plays,0);
  // A new remote command cancels a stale check.
  h=await environment();v=h.video();h.setVideos([v]);h.setDefer(s=>new Promise((resolve,reject)=>s.addEventListener("abort",()=>reject(Error("abort")),{once:true})));h.err(v);h.click();await wait();
  h.emit("keydown",{key:"ArrowDown",target:h.overlay,repeat:false});await wait();assert.equal(v.loads,0);assert.equal(v.plays,0);
  // If load itself causes a page-driven source switch, never play that source.
  h=await environment();v=h.video({load(){this.loads++;this.changeSource(live);}});h.setVideos([v]);h.err(v);h.click();await wait();assert.equal(v.loads,1);assert.equal(v.plays,0);assert(!v.hasAttribute("crossorigin"));
  // Normal autoplay policy can refuse play; no loop or forced bypass.
  h=await environment();v=h.video({play(){this.plays++;return Promise.reject(Error("NotAllowedError"));}});h.setVideos([v]);h.err(v);h.click();await wait();assert.equal(v.loads,1);assert.equal(v.plays,1);assert.equal(h.stats().autoVod.state,"play-needed");
  // Default setting may be explicitly disabled; manual is not disabled.
  h=await environment({config:{autoVodRetry:false}});v=h.video();h.setVideos([v]);h.err(v);h.click();await wait();assert.equal(h.requests.length,0);assert.equal((await h.manual(h.stats().corsTicket)).started,true);
  h=await environment();v=h.video();h.setVideos([v]);h.err(v);await h.configure({lite:false,autoVodRetry:false});h.click();await wait();assert.equal(h.requests.length,0);
  h=await environment({frame:true});v=h.video();h.setVideos([v]);h.err(v);h.click();await wait();assert.equal(h.requests.length,0);
  // Per-document budget: new sources cannot induce repeated background loads.
  h=await environment();for(let i=0;i<4;i++){v=h.video();v.changeSource("https://media.example.test/"+i+".m3u8");v.currentSrc="";h.setVideos([v]);h.err(v);h.click();await wait();assert.equal(v.loads,i<3?1:0);}
  assert.equal(h.requests.length,3);assert.equal(h.stats().autoVod.reason,"auto-limit");
  console.log("PASS: user-driven automatic HLS, fail-closed CORS, source restoration, VOD-only retry, no healthy live traffic, cancellation, autoplay denial, manual fallback, disabled/frame/budget guards");
})().catch(err=>{console.error(err);process.exit(1)});
