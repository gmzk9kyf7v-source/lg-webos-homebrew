"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict"),http=require("node:http");
const media="#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:6\n#EXT-X-MEDIA-SEQUENCE:0\n"+Array.from({length:2000},(_,i)=>`#EXTINF:6.0,\nsegment-${i}.ts\n`).join("");
const master="#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=12000000,RESOLUTION=1920x1080\nhigh.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=3000000,RESOLUTION=1280x720\nlow.m3u8\n";
(async()=>{
 let releaseTail=null,tailSent=false;
 const server=http.createServer((q,s)=>{
  if(q.url==="/redirect"){s.writeHead(302,{location:"/live?opaque=true"});s.end();return;}
  s.writeHead(200,{"content-type":"application/vnd.apple.mpegurl"});
  if(q.url==="/master"){s.end(master);return;}
  s.write(media.slice(0,100));
  releaseTail=()=>{tailSent=true;s.end(media.slice(100));};
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 let timeout;
 try{
  const c={console,Response,Headers,TextDecoder,TextEncoder,setTimeout,clearTimeout,CustomEvent:class{constructor(type,o){this.type=type;this.detail=o?.detail}},location:{hostname:"example.test",pathname:"/"},performance:{getEntriesByType:()=>[]},localStorage:{getItem:()=>null},navigator:{},document:{listeners:{},addEventListener(n,f){this.listeners[n]=f},dispatchEvent(e){this.listeners[e.type]?.(e)}},fetch,addEventListener(){}};
  c.window=c;c.top=c;vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(__dirname,"../overlay/ext/tvtools/page.js"),"utf8"),c);
  const url="http://127.0.0.1:"+server.address().port;
  const r=await Promise.race([c.fetch(url+"/redirect"),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error("optional inspection held original response")),1000)})]);
  clearTimeout(timeout);assert.equal(tailSent,false);assert.equal(typeof releaseTail,"function");
  assert.equal(r.redirected,true);assert.equal(r.url,url+"/live?opaque=true");
  const clone=r.clone();releaseTail();
  const [a,b]=await Promise.all([r.text(),clone.text()]);assert.equal(a,media);assert.equal(b,media);assert.equal(clone.url,r.url);
  const m=await c.fetch(url+"/master"),copy=m.clone();assert.equal(copy.url,url+"/master");const [mt,ct]=await Promise.all([m.text(),copy.text()]);assert.equal(mt,ct);assert(!mt.includes("high.m3u8"));assert(mt.includes("low.m3u8"));
  console.log("PASS HTTP: media body returned before gated tail, complete original/clone bytes and redirect metadata, master filtering unchanged");
 }finally{clearTimeout(timeout);if(releaseTail&&!tailSent)releaseTail();server.closeAllConnections?.();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
