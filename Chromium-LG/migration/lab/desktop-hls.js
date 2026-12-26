"use strict";
// Two localhost origins: actual browser DNR, CORS, manifest wrappers, MIME,
// response/clone metadata, HTTP ranges and MSE playback. No third-party player.
const fs=require("node:fs"),path=require("node:path"),http=require("node:http"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,"desktop-hls-fixture.json"),"utf8"));
const fixtures={};
for(const [name,v] of Object.entries(manifest)){
 const bytes=Buffer.from(v.bytes,"base64");assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"),v.sha256);fixtures[name]=bytes;
}
const master='#EXTM3U\n#EXT-X-VERSION:7\n#EXT-X-STREAM-INF:BANDWIDTH=1000000,RESOLUTION=320x180,CODECS="avc1.42c01e,mp4a.40.2"\nlow.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=12000000,RESOLUTION=1920x1080,CODECS="avc1.640028,mp4a.40.2"\nhigh.m3u8\n';
const low=master.slice(0,master.indexOf('#EXT-X-STREAM-INF:BANDWIDTH=12000000'));
function serverHandler(origin,requests){
 return (req,res)=>{
   const u=new URL(req.url,"http://127.0.0.1"),name=u.pathname.split("/").at(-1),denied=u.pathname.startsWith("/denied/");
   requests.push({path:u.pathname,method:req.method,ua:req.headers["user-agent"],origin:req.headers.origin,range:req.headers.range});
   const headers={"Cache-Control":"no-store"};
   if(!denied)Object.assign(headers,{"Access-Control-Allow-Origin":origin,"Access-Control-Expose-Headers":"Content-Range, ETag","Access-Control-Allow-Headers":"Range","Access-Control-Allow-Methods":"GET, OPTIONS"});
   if(req.method==="OPTIONS"){res.writeHead(204,headers);return res.end();}
   if(name==="redirect.m3u8"){res.writeHead(302,{...headers,Location:"/allowed/master.m3u8"});return res.end();}
   const bytes=name==="master.m3u8"?Buffer.from(master):name==="video.image"?fixtures["seg0.m4s"]:fixtures[name];
   if(!bytes){res.writeHead(404,headers);return res.end();}
   headers["Content-Type"]=name.endsWith(".m3u8")?"application/vnd.apple.mpegurl":name.endsWith(".image")?"application/octet-stream":"video/mp4";
   headers["ETag"]='"fixture-v1"';
   if(req.headers.range==="bytes=0-31"){
     res.writeHead(206,{...headers,"Content-Length":32,"Content-Range":"bytes 0-31/"+bytes.length});return res.end(bytes.subarray(0,32));
   }
   res.writeHead(200,{...headers,"Content-Length":bytes.length});res.end(bytes);
 };
}
async function createHls(origin){
 const requests=[],server=http.createServer(serverHandler(origin,requests));
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
 return {server,requests,origin:"http://127.0.0.1:"+server.address().port};
}
async function runHls(page,hls,pass){
 const origin=hls.origin;
 await page.waitForFunction(()=>{try{const c=JSON.parse(localStorage.getItem("__tvtools_cfg"));return c.enabled&&c.maxBitrate===5000000&&c.h264Only}catch{return false}});
 const got=await page.evaluate(async origin=>{
   const r=await fetch(origin+"/allowed/redirect.m3u8");const clone=r.clone();
   const text=await r.text(),cloneText=await clone.text();
   function xhr(url,type="text"){return new Promise(resolve=>{const x=new XMLHttpRequest();x.open("GET",url);x.responseType=type;x.onload=()=>resolve({status:x.status,url:x.responseURL,text:type==="arraybuffer"?new TextDecoder().decode(x.response):x.responseText});x.onerror=()=>resolve({status:x.status,error:true});x.send()})}
   const x=await xhr(origin+"/allowed/master.m3u8","arraybuffer");
   const denied=await fetch(origin+"/denied/master.m3u8").then(()=>false,()=>true);
   const deniedXHR=await xhr(origin+"/denied/master.m3u8");
   const opaque=await fetch(origin+"/denied/master.m3u8",{mode:"no-cors"});
   const playlist=await fetch(origin+"/allowed/low.m3u8").then(r=>r.text());
   const partial=await fetch(origin+"/allowed/seg0.m4s",{headers:{Range:"bytes=0-31"}});
   const bytes=Array.from(new Uint8Array(await partial.arrayBuffer()));
   const image=await fetch(origin+"/allowed/video.image",{headers:{Range:"bytes=0-31"}});
   const imageBytes=Array.from(new Uint8Array(await image.arrayBuffer()));
   return {image:{status:image.status,type:image.headers.get("content-type"),range:image.headers.get("content-range"),bytes:imageBytes},text,cloneText,url:r.url,cloneUrl:clone.url,redirected:r.redirected,type:r.type,status:r.status,etag:r.headers.get("etag"),x,denied,deniedXHR,opaque:{status:opaque.status,type:opaque.type,body:opaque.body===null},playlist,partial:{status:partial.status,range:partial.headers.get("content-range"),bytes},ua:navigator.userAgent};
 },origin);
 assert.equal(got.text,low);assert.equal(got.cloneText,low);assert.equal(got.url,origin+"/allowed/master.m3u8");assert.equal(got.cloneUrl,got.url);assert.equal(got.redirected,true);assert.equal(got.type,"cors");assert.equal(got.status,200);assert.equal(got.etag,null);
 assert.equal(got.x.text,low);assert.equal(got.x.status,200);assert.equal(got.x.url,got.url);
 assert.equal(got.denied,true);assert.deepEqual(got.deniedXHR,{status:0,error:true});assert.deepEqual(got.opaque,{status:0,type:"opaque",body:true});
 assert.equal(got.playlist,fixtures["low.m3u8"].toString());assert.equal(got.partial.status,206);assert.equal(got.partial.range,"bytes 0-31/"+fixtures["seg0.m4s"].length);assert.deepEqual(got.partial.bytes,Array.from(fixtures["seg0.m4s"].subarray(0,32)));
 assert.deepEqual(got.image,{status:206,type:"application/octet-stream",range:got.partial.range,bytes:got.partial.bytes});
 assert.match(got.ua,/iPhone/);
 const request=hls.requests.find(r=>r.path==="/allowed/master.m3u8"&&r.method==="GET");assert(request);assert.equal(request.ua,got.ua);
 pass("real HLS Fetch/XHR filter, redirect/clone metadata, authorized CORS and denied opaque CORS, byte-exact range including .image/octet-stream, iPhone header/JS agreement");
 // Fetch the selected variant and all of its fragments from the allowed
 // cross-origin server. Append via standard MSE; do not inject actual player.
 await page.evaluate(async origin=>{
   const v=document.querySelector("video");v.pause();v.removeAttribute("src");v.removeAttribute("loop");v.load();
   const r=await fetch(origin+"/allowed/master.m3u8"),text=await r.text(),uri=text.split("\n").find(x=>x&&!x.startsWith("#"));
   const playlistURL=new URL(uri,r.url).href,pl=await fetch(playlistURL).then(x=>x.text());
   const map=/#EXT-X-MAP:URI="([^"]+)"/.exec(pl)[1],segments=pl.split("\n").filter(x=>x&&!x.startsWith("#"));
   const type='video/mp4; codecs="avc1.42c01e, mp4a.40.2"';if(!MediaSource.isTypeSupported(type))throw Error("H.264/AAC MSE unavailable");
   const ms=new MediaSource();v.src=URL.createObjectURL(ms);
   await new Promise((resolve,reject)=>{ms.addEventListener("sourceopen",resolve,{once:true});v.addEventListener("error",reject,{once:true})});
   const sb=ms.addSourceBuffer(type);
   for(const name of [map,...segments]){
     const bytes=await fetch(new URL(name,playlistURL)).then(x=>{if(!x.ok)throw Error("segment");return x.arrayBuffer()});
     await new Promise((resolve,reject)=>{sb.addEventListener("updateend",resolve,{once:true});sb.addEventListener("error",reject,{once:true});sb.appendBuffer(bytes)});
   }
   ms.endOfStream();window.__labMse=ms;
 },origin);
 await page.locator("#play").click();
 await page.waitForFunction(()=>{const v=document.querySelector("video");return !v.error&&!v.paused&&v.currentTime>0.5&&v.readyState>=2});
 const v=await page.locator("video").evaluate(v=>({currentTime:v.currentTime,readyState:v.readyState,width:v.videoWidth,duration:v.duration,buffered:v.buffered.end(0)}));
 assert.equal(v.width,320);assert(v.duration>=3.9);pass("real H.264/AAC fMP4 HLS via MSE playback",v);
}
module.exports={createHls,runHls};
