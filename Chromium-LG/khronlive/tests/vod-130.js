const assert=require("node:assert/strict"),fs=require("fs"),path=require("path"),vm=require("vm"),{webcrypto}=require("node:crypto");
const base=path.join(__dirname,"../overlay/ext/tvtools"),read=f=>fs.readFileSync(path.join(base,f),"utf8");
let videos=[],listeners=[],qReads=0,rangeReads=0;
const doc={visibilityState:"visible",addEventListener(){},dispatchEvent(){},querySelectorAll:s=>s==="video"?videos:[]};
const win={};win.top=win;
const ctx=vm.createContext({document:doc,window:win,location:{hostname:"test.invalid"},performance:{getEntriesByType:()=>[]},
chrome:{runtime:{id:"test-extension",getURL:n=>"chrome-extension://test-extension/"+n,onMessage:{addListener:f=>listeners.push(f)}},storage:{onChanged:{addListener(){}}}},
URL,crypto:webcrypto,localStorage:{getItem(){return null},setItem(){}},CustomEvent:class{},
tvLoad:()=>new Promise(()=>{})});
for(const f of ["vod-retry.js","bridge.js"])vm.runInContext(read(f),ctx);
const src="https://media.example.test/vod.m3u8";
const exact="Range requests are not allowed for cross-origin content";
function video(over={}){
  const attributes=new Map([["src",src]]);
  return {tagName:"VIDEO",isConnected:true,ownerDocument:doc,paused:true,ended:false,seeking:false,
    srcObject:null,mediaKeys:null,duration:20,currentTime:0,currentSrc:src,src,
    error:{code:4,message:exact},readyState:1,networkState:3,videoWidth:480,videoHeight:270,muted:false,volume:1,audioTracks:{length:1},loads:0,
    hasAttribute:n=>attributes.has(n),setAttribute:(n,val)=>attributes.set(n,val),removeAttribute:n=>attributes.delete(n),getAttribute:n=>attributes.get(n)||null,
    querySelectorAll:()=>[],getBoundingClientRect:()=>({width:480,height:270}),
    get buffered(){rangeReads++;return {length:0}},getVideoPlaybackQuality(){qReads++;return {totalVideoFrames:0,droppedVideoFrames:0}},
    load(){this.loads++},...over};
}
const popup={id:"test-extension",url:"chrome-extension://test-extension/popup.html"};
function msg(m,sender=popup){let result;listeners[0](m,sender,r=>result=r);return result;}
const stats=()=>msg({type:"khronlive-stats"});
function attempt(ticket,sender=popup){return msg({type:"khronlive-vod-cors",ticket},sender).started;}
let v=video();videos=[v];let s=stats();assert.equal(s.rangeOriginError,true);assert.match(s.corsTicket,/^[0-9a-f]{32}$/);assert(!JSON.stringify(s).includes(src));assert.equal(s.volume,100);
assert.equal(attempt(s.corsTicket,{id:"other-extension"}),false);
assert.equal(attempt(s.corsTicket),true);assert.equal(v.loads,1);assert.equal(v.getAttribute("crossorigin"),"anonymous");assert.equal(v.src,src);assert.equal(v.currentSrc,src);assert.equal(attempt(s.corsTicket),false);assert.equal(stats().corsTicket,null);
for(const over of [
 {duration:Infinity},{duration:NaN},{error:null},{paused:false},{ended:true},{seeking:true},{currentTime:3},
 {mediaKeys:{}},{srcObject:{}},{currentSrc:"blob:sample",src:"blob:sample"},{currentSrc:"file:///video.m3u8",src:"file:///video.m3u8"},{currentSrc:"https://name:password@media.example.test/vod.m3u8",src:"https://name:password@media.example.test/vod.m3u8"},
 {error:{code:2,message:"other network"}},{error:{code:3,message:"unrelated"},currentSrc:"https://media.example.test/a.mp4",src:"https://media.example.test/a.mp4"},
 {getBoundingClientRect:()=>({width:40,height:30})},{ownerDocument:{visibilityState:"hidden"}},
 {src:"https://media.example.test/different.m3u8"},
]){
  v=video(over);videos=[v];assert.equal(stats().corsTicket,null,JSON.stringify(over));assert.equal(v.loads,0);
}
v=video();v.setAttribute("crossorigin","use-credentials");videos=[v];assert.equal(stats().corsTicket,null);
v=video({error:{code:4,message:"generic unsupported source"}});videos=[v];assert.equal(typeof stats().corsTicket,"string");
v=video();videos=[v,video()];assert.equal(stats().corsTicket,null);
videos=[v,video({paused:false,error:null})];assert.equal(stats().corsTicket,null);
v=video();videos=[v];s=stats();v.src=v.currentSrc="https://media.example.test/other.m3u8";assert.equal(attempt(s.corsTicket),false);assert.equal(v.loads,0);
v=video();videos=[v];s=stats();assert.equal(attempt("wrong"),false);assert.equal(attempt(s.corsTicket),false);assert.equal(v.loads,0);
v=video();videos=[v];s=stats();videos.push(video({paused:false,error:null}));assert.equal(attempt(s.corsTicket),false);
v=video();videos=[v];s=stats();assert.equal(attempt(s.corsTicket,{...popup,tab:{id:5}}),false);assert.equal(v.loads,0);
// Background probes no longer read frame quality, buffer, source or CORS state.
rangeReads=qReads=0;assert.equal(msg({type:"khronlive-discard-probe"}).paused,true);
videos.push(video({paused:false,error:null}));assert.equal(msg({type:"khronlive-discard-probe"}).paused,false);
videos=[];assert.equal(msg({type:"khronlive-discard-probe"}),null);
assert.equal(rangeReads,0);assert.equal(qReads,0);
console.log("PASS: one-shot opt-in anonymous HLS, finite failed direct source, immutable source, denied live/DRM/blob/hidden/stale/ambiguous, no URL or telemetry, lightweight discard");
