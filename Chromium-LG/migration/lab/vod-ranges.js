"use strict";
// Local synthetic playlists. Never contact an origin, or request any media.
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs"),vm=require("node:vm");
const code=fs.readFileSync(path.join(process.argv[2],"overlay/ext/tvtools/vod-retry.js"),"utf8");
const url="https://media.example.test/vod.m3u8?secret=private", requests=[];
let body,options;
const ctx=vm.createContext({location:{origin:"https://player.example.test"},URL,AbortController,TextDecoder,setTimeout,clearTimeout,
  fetch:async (target,init)=>{
    requests.push(target);
    assert.equal(target,url);
    assert.equal(init.mode,"cors");assert.equal(init.credentials,"omit");assert.equal(init.redirect,"error");
    return {ok:true,status:200,url:target,type:"cors",redirected:false,
      headers:{get:n=>n==="content-type"?"application/vnd.apple.mpegurl":null},body:new Response(body).body,...options};
  }});
vm.runInContext(code,ctx);
const head="#EXTM3U\n#EXT-X-VERSION:7\n#EXT-X-TARGETDURATION:6\n#EXT-X-PLAYLIST-TYPE:VOD\n";
const end="#EXT-X-ENDLIST\n",seg=(range,file="film.ts")=>"#EXTINF:6,\n"+(range===""?"":"#EXT-X-BYTERANGE:"+range+"\n")+file+"\n";
const mixed=seg("128@0")+seg("64")+seg("50@7","two.ts");
const cases=[
  ["missing predecessor",seg("40")],
  ["unranged predecessor",seg("")+seg("40")],
  ["different predecessor",seg("40@0")+seg("40","next.ts")],
  ["different query",seg("40@0","a.ts?a")+seg("40","a.ts?b")],
  ["malformed offset",seg("040@-12")],
  ["zero bytes",seg("0@0")],
  ["unsafe arithmetic",seg("500@9007199254740990")],
  ["overflow implicit",seg("5@9007199254740985")+seg("10")],
  ["duplicate",seg("1@0\n#EXT-X-BYTERANGE:2@0")],
  ["dangling",seg("1@0")+"#EXT-X-BYTERANGE:2@4\n"],
  ["bad init",'#EXT-X-MAP:URI="init.mp4",BYTERANGE="1@-9"\n'+seg("")],
  ["duplicate init attribute",'#EXT-X-MAP:URI="init",BYTERANGE="10@0",BYTERANGE="12@0"\n'+seg("")],
  ["unquoted init range",'#EXT-X-MAP:URI="init",BYTERANGE=12@0\n'+seg("")],
  ["missing init URI",'#EXT-X-MAP:BYTERANGE="10@0"\n'+seg("")]
];
async function check(text,automatic=false,diagnostic=false,overrides={}){
  body=head+text+end;options=overrides;requests.length=0;
  const r=await ctx.KLVodRetry.verify(url,undefined,automatic,diagnostic);
  assert.deepEqual(requests,[url]);assert(!JSON.stringify(r).includes("private"));return r;
}
(async()=>{
  let falsePass=[];
  for(const [name,input] of cases){
    for(const [auto,diag] of [[false,false],[true,false],[false,true]]){
      const r=await check(input,auto,diag);
      if(r.ok)falsePass.push([name,auto,diag]);else assert(["invalid-range","not-playlist"].includes(r.reason),name);
    }
  }
  assert.equal(falsePass.length,0,"unexpected VOD approvals: "+JSON.stringify(falsePass));
  for(const item of [mixed,seg("3000000@8997000000")+seg("3000000"),'#EXT-X-MAP:URI="init,a.mp4",BYTERANGE="12@0"\n'+seg(""),
      '#EXT-X-BYTERANGE:24@0\n#EXTINF:6,\nfilm.ts\n']){
    const r=await check(item,false,true);assert(r.ok);assert(r.byteRanges);
  }
  assert.equal((await check('#EXT-X-MAP:URI="init.mp4?x=3,BYTERANGE=not-a-tag"\n'+seg(""),false,true)).byteRanges,false);
  for(const [over,reason] of [[{status:206},"partial"],[{ok:false,status:404},"http"],[{headers:{get:()=>"text/html"}},"mime"]]){
    const r=await check(mixed,false,true,over);assert.equal(r.reason,reason);
  }
  // Invalid UTF-8 both during a chunk and when flushing a split sequence.
  const newline=Buffer.from(head+"#EXTINF:6,");
  for(const tail of [Buffer.from([0xff,10]),Buffer.from([0xe2,0x82])]){
    const payload=Buffer.concat([newline,tail]);
    const response={body:new Response(payload).body};
    assert.equal((await check(mixed,false,true,response)).reason,"encoding");
    assert.equal((await check(mixed,true,false,{body:new Response(payload).body})).reason,"not-playlist");
  }
  const bytes=Buffer.from(head+seg("40@0").replace("6,","6,Información")+end);
  const split=bytes.indexOf(0xc3)+1;
  const bodyStream=new ReadableStream({start(controller){
    controller.enqueue(bytes.subarray(0,split));controller.enqueue(bytes.subarray(split));controller.close();
  }});
  assert.equal((await check(mixed,false,true,{body:bodyStream})).ok,true);
  assert.equal((await check(mixed,false,true,{body:{getReader:()=>({read:()=>Promise.reject(Error("read failed"))})}})).reason,"cors");
  console.log("PASS HLS encoding: invalid bytes, incomplete sequence, valid split UTF-8 and real read failure");
  console.log("PASS HLS ranges: 14 invalid cases x 3 modes, large offsets, MAP, quoted commas, implicit offsets and diagnostics");
})().catch(e=>{console.error(e);process.exit(1)});
