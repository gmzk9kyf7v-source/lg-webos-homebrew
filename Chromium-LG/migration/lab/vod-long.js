"use strict";
// Exercise the real verifier with finite HLS byte-range playlists of several hours.
// No media or external URLs are fetched: only synthetic CORS-readable manifests.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const limit=256*1024,total=512*1024,root="https://media.example.test/",src=root+"movie.m3u8";
const code=fs.readFileSync(path.join(__dirname,"../overlay/ext/tvtools/vod-retry.js"),"utf8");
const ctx=vm.createContext({location:{origin:"https://player.example.test"},URL,AbortController,TextDecoder,setTimeout,clearTimeout,fetch});
vm.runInContext(code,ctx);
function movie(hours,exact){
  let s="#EXTM3U\n#EXT-X-VERSION:4\n#EXT-X-TARGETDURATION:6\n#EXT-X-PLAYLIST-TYPE:VOD\n#EXT-X-MEDIA-SEQUENCE:0\n";
  for(let i=0;i<hours*600;i++)s+="#EXTINF:6.000,\n#EXT-X-BYTERANGE:3000000@"+(i*3000000)+"\nmovie.ts\n";
  s+="#EXT-X-ENDLIST\n";
  if(exact!==undefined){
    const padding=exact-Buffer.byteLength(s);assert(padding>=2);
    // Pad via short HLS comments without affecting the media timeline.
    let comments="",n=padding;
    while(n>=82){comments+="#"+ "x".repeat(78)+"\n";n-=80;}
    if(n){assert(n>=2);comments+="#"+ "x".repeat(n-2)+"\n";}
    s=s.replace("#EXT-X-ENDLIST",comments+"#EXT-X-ENDLIST");assert.equal(Buffer.byteLength(s),exact);
  }
  return s;
}
async function run(entries,expected,opts={}){
  const requests=[];let reads=0,cancels=0;
  ctx.fetch=async (url,options)=>{
    requests.push(url);assert.equal(options.mode,"cors");assert.equal(options.credentials,"omit");assert.equal(options.redirect,"error");assert.equal(options.cache,"no-store");assert(!("headers" in options));
    assert(entries.has(url),"Unexpected segment/key/origin request: "+url);
    const bytes=Buffer.from(entries.get(url));let pos=0;
    return {ok:true,status:200,type:opts.type||"cors",redirected:false,url,
      headers:{get:n=>n==="content-type"?"application/vnd.apple.mpegurl":n==="content-length"&&opts.header?String(bytes.length):null},
      body:{getReader:()=>({read:async()=>{reads++;if(pos===bytes.length)return {done:true};const end=Math.min(pos+4093,bytes.length),value=bytes.subarray(pos,end);pos=end;return {done:false,value}},cancel:()=>{cancels++}})}};
  };
  const result=await ctx.KLVodRetry.verify(src,undefined,opts.automatic===true,opts.diagnostic===true);
  assert.equal(result.ok,expected===true);
  if(expected!==true)assert.equal(result.reason,expected);
  return {requests,reads,cancels,result};
}
(async()=>{
  for(const hours of [3,4,5]){
    const body=movie(hours);
    assert.equal((body.match(/#EXTINF:6\.000,/g)||[]).length,hours*600);
    assert(Buffer.byteLength(body)<limit);
    const r=await run(new Map([[src,body]]),true,{diagnostic:true});
    assert.deepEqual(r.requests,[src]);assert.equal(r.cancels,0);
    assert.equal(r.result.maxDurationSeconds,hours*3600);assert.equal(r.result.maxSegmentCount,hours*600);
    console.log("PASS finite",hours,"hours,",Buffer.byteLength(body),"bytes");
  }
  for(const size of [132019,limit]){
    const body=movie(3,size);
    for(const header of [true,false])assert.deepEqual((await run(new Map([[src,body]]),true,{header})).requests,[src]);
    console.log("PASS exact manifest boundary",size,"bytes (declared and streamed)");
  }
  for(const size of [131072,131073,132019]){
    const body=movie(3,size);
    for(const header of [true,false]){
      const r=await run(new Map([[src,body]]),size===131072?true:"manual-long",{header,automatic:true});
      if(size>131072)assert.equal(r.cancels,header?0:1);
    }
    const r=await run(new Map([[src,body]]),true);
    assert.equal(r.result.maxManifestBytes,size);assert.equal(r.result.byteRanges,true);
  }
  // Metadata is optional and cannot change authorization, including extreme
  // syntactically valid duration values whose numerical sum is unrepresentable.
  let short="#EXTM3U\n#EXTINF:2.5,\na.ts\n#EXTINF:3.75,\nb.ts\n#EXT-X-ENDLIST\n";
  let meta=await run(new Map([[src,short]]),true,{diagnostic:true});
  assert.equal(meta.result.maxDurationSeconds,6);assert.equal(meta.result.maxSegmentCount,2);
  assert(!("maxDurationSeconds" in (await run(new Map([[src,short]]),true)).result));
  let huge=short.replace("2.5","9".repeat(400));
  meta=await run(new Map([[src,huge]]),true,{diagnostic:true});
  assert.equal(meta.result.maxDurationSeconds,null);assert.equal(meta.result.maxSegmentCount,2);
  const rootList="#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=200000\na.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=400000\nb.m3u8\n";
  meta=await run(new Map([[src,rootList],[root+"a.m3u8",movie(3)],[root+"b.m3u8",movie(4)]]),true,{diagnostic:true});
  assert.equal(meta.result.maxDurationSeconds,14400);assert.equal(meta.result.maxSegmentCount,2400);
  assert.deepEqual(meta.requests,[src,root+"a.m3u8",root+"b.m3u8"]);
  // An init range can be declared separately from media byte-ranges.
  let summary=await run(new Map([[src,"#EXTM3U\n#EXT-X-MAP:URI=\"init.mp4\",BYTERANGE=\"100@0\"\n#EXTINF:6,\nseg.m4s\n#EXT-X-ENDLIST\n"]]),true);
  assert.equal(summary.result.byteRanges,true);
  summary=await run(new Map([[src,"#EXTM3U\n#EXTINF:6,\nseg.ts\n#EXT-X-ENDLIST\n"]]),true);
  assert.equal(summary.result.byteRanges,false);
  console.log("PASS exact auto/manual boundary and non-sensitive range evidence");
  const big=movie(3,limit+1);
  let r=await run(new Map([[src,big]]),"limit",{header:true});assert.equal(r.reads,0);
  r=await run(new Map([[src,big]]),"limit");assert.equal(r.cancels,1);
  const a=root+"a.m3u8",b=root+"b.m3u8",c=root+"c.m3u8";
  const master="#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=200000\na.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=400000\nb.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=800000\nc.m3u8\n";
  const before=Buffer.byteLength(master),x=180000,y=total-before-2*x;
  const entries=new Map([[src,master],[a,movie(3,x)],[b,movie(3,x)],[c,movie(3,y)]]);
  assert.deepEqual((await run(entries,true)).requests,[src,a,b,c]);
  entries.set(c,movie(3,y+1));r=await run(entries,"limit");assert.equal(r.cancels,1);
  const long=movie(3,132019);
  await run(new Map([[src,long.replace("#EXT-X-ENDLIST","").replace("#EXT-X-PLAYLIST-TYPE:VOD\n","")]]),"not-vod");
  await run(new Map([[src,long.replace("TYPE:VOD","TYPE:EVENT")]]),"not-vod");
  await run(new Map([[src,long.replace("#EXTINF:6.000,","#EXT-X-KEY:METHOD=AES-128,URI=\"key\"\n#EXTINF:6.000,")]]),"protected");
  await run(new Map([[src,long]]),"cors",{type:"opaque"});
  console.log("PASS long VOD: exact limit, aggregate limit, abort reader, long live/event/DRM/CORS rejected; no segment/key requests");
})().catch(e=>{console.error(e);process.exit(1)});
