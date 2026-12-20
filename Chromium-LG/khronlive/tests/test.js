const assert=require("node:assert/strict"), fs=require("node:fs"),vm=require("node:vm");
const path=require("node:path"), base=path.join(__dirname,"../overlay/ext/tvtools");
const read=n=>fs.readFileSync(path.join(base,n),"utf8");
let settings=vm.createContext({});
vm.runInContext(read("settings.js"),settings);
let s={...settings.TV_DEFAULTS,customUA:"custom",disabledSites:["example.org"]};
assert.equal(s.profile,"live");
assert.equal(s.darkMode,undefined);assert.equal(s.blockAds,undefined);
assert.match(settings.tvUserAgent(s),/iPhone/);
assert.match(settings.tvUserAgent({...s,uaMode:"tv"}),/SmartTV/);
assert.equal(settings.tvUserAgent({...s,uaMode:"desktop"}),null);
assert.equal(settings.tvUserAgent({...s,uaMode:"custom"}),"custom");
assert.equal(settings.tvEffective(s,true,"test",false,false).maxBitrate,8000000);
assert.equal(settings.tvEffective(s,false,"test",false,false).maxHeight,720);
assert.equal(settings.tvDiscard(s,false).minutes,15);
assert.equal(settings.tvEffective(s,true,"example.org",false,false).enabled,false);
settings.tvApplyProfile(s,"economy");
assert.equal(s.maxRes,720);assert.equal(s.maxBitrate,3);assert.equal(s.customUA,"custom");
settings.tvApplyProfile(s,"quality");assert.equal(s.maxBitrate,0);assert.equal(s.pauseHidden,false);
const ctx={console,Response,Headers,TextDecoder,TextEncoder,setTimeout,clearTimeout,CustomEvent:class {constructor(type,o){this.type=type;this.detail=o?.detail}},location:{hostname:"example.org",pathname:"/"},performance:{getEntriesByType:()=>[]},localStorage:{getItem:()=>null},navigator:{mediaCapabilities:{decodingInfo:async()=>({supported:true,smooth:false,powerEfficient:false})}},document:{listeners:{},addEventListener(n,f){this.listeners[n]=f},dispatchEvent(e){this.listeners[e.type]?.(e)}},fetch:async()=>response,addEventListener(){}};
ctx.window=ctx;ctx.top=ctx;
let response;
vm.createContext(ctx);
vm.runInContext(read("page.js"),ctx);
function config(o){ctx.document.dispatchEvent(new ctx.CustomEvent("tvtools-config",{detail:JSON.stringify(o)}))}
function res(text){const r=new Response(text,{headers:{"content-type":"application/vnd.apple.mpegurl","content-length":String(text.length)}});Object.defineProperty(r,"url",{value:"https://example.org/test.m3u8"});return r}
const master="#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=12000000,RESOLUTION=1920x1080,CODECS=\"avc1.4d401f\"\nhigh.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=6000000,RESOLUTION=1280x720,CODECS=\"avc1.4d401f\"\nmid.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=2500000,RESOLUTION=1280x720,CODECS=\"avc1.4d401f\"\nlow.m3u8\n";
(async()=>{
response=res(master);let result=await ctx.fetch();
assert.equal(result.headers.get("content-length"),null);
assert.equal(result.url,response.url);
let t=await result.text();assert(!t.includes("high.m3u8"));assert(t.includes("mid.m3u8"));assert(t.includes("low.m3u8"));
config({maxHeight:360,maxBitrate:1000000});response=res(master);t=await(await ctx.fetch()).text();assert(t.includes("low.m3u8"));assert(!t.includes("mid.m3u8"));
config({enabled:false});response=res(master);assert.equal(await ctx.fetch(),response);
config({enabled:true,maxHeight:1080,maxBitrate:8000000});response=res(master);assert(!(await(await ctx.fetch()).text()).includes("high.m3u8"));
// A comma inside a quoted attribute cannot supply another BANDWIDTH.
const quoted=master.replace('BANDWIDTH=12000000,RESOLUTION','X-NOTE="label,BANDWIDTH=9",BANDWIDTH=12000000,RESOLUTION');
response=res(quoted);t=await(await ctx.fetch()).text();assert(!t.includes("high.m3u8"));
const broken=master.replace("high.m3u8","#EXT-X-KEY:METHOD=NONE\nwrong.m3u8");
response=res(broken);assert.equal(await ctx.fetch(),response);
// Filter exceptions fail open; no network response is lost.
const NativeResponse=ctx.Response;response=res(master);
ctx.Response=class{constructor(){throw Error("injected replacement failure")}};
assert.equal(await ctx.fetch(),response);ctx.Response=NativeResponse;
assert.equal(await response.text(),master);
const media="#EXTM3U\n#EXT-X-TARGETDURATION:5\n#EXTINF:5,\nsegment.ts\n";response=res(media);assert.equal(await ctx.fetch(),response);
const caps=await ctx.navigator.mediaCapabilities.decodingInfo({video:{height:720,width:1280,bitrate:2500000}});assert.equal(caps.smooth,false);assert.equal(caps.powerEfficient,false);
let bytesRead=0;
response=new Response(new ReadableStream({pull(controller){
  if(bytesRead>=4*1024*1024){controller.close();return;}
  const chunk=new Uint8Array(64*1024);bytesRead+=chunk.length;controller.enqueue(chunk);
}}), {headers:{"content-type":"application/vnd.apple.mpegurl"}});
Object.defineProperty(response,"url",{value:"https://example.org/large.m3u8"});
assert.equal(await ctx.fetch(),response);
assert(bytesRead<2*1024*1024,'manifest filter should stop reading after its bound');
assert.equal((await response.arrayBuffer()).byteLength,4*1024*1024);
console.log("PASS: perfiles, UA, sin bloqueador ni tema forzado, límites, fallback, headers, activación dinámica, listas de segmentos, MediaCapabilities, lectura acotada");
})().catch(e=>{console.error(e);process.exit(1)});
