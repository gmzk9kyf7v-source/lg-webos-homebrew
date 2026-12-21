"use strict";
// Replay only explicitly supplied local manifests through the LAB verifier.
// No HTTP client, player, credential input, implicit file lookups or URL logs.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const {createHash}=require("node:crypto");
const {execFileSync}=require("node:child_process");
const expected="c8a778d644229617d03fc6ad3c816091298186e18b4d68514284f8efba5b2b3e";
const origin="https://hls.example.invalid/";
const accepted=new Set(["invalid-range","not-playlist","not-vod","protected","limit","manual-long","encoding","timeout"]);
const base={lab:"0.1.15",offline:true,httpVerified:false,playbackVerified:false};
const fail=issue=>({...base,issue});

function verifier(){
  const code=execFileSync("python3",["-B","-c",
    'from pathlib import Path\nfrom vod_delta import vod_delta\nimport sys\n'+
    'sys.stdout.buffer.write(vod_delta(Path("../../khronlive/overlay/ext/tvtools/vod-retry.js").read_text(encoding="utf-8")).encode("utf-8"))'],
    {cwd:path.resolve(__dirname,"../lab"),stdio:["ignore","pipe","pipe"],timeout:10000});
  if(createHash("sha256").update(code).digest("hex")!==expected)throw Error("unexpected build");
  return code.toString("utf8");
}

function readFile(name){
  if(!fs.lstatSync(name).isFile())throw Error("regular files only");
  const fd=fs.openSync(name,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
  try{
    if(!fs.fstatSync(fd).isFile())throw Error("regular files only");
    const buffer=Buffer.alloc(262145);
    let at=0;
    while(at<buffer.length){
      const size=fs.readSync(fd,buffer,at,buffer.length-at,null);
      if(!size)break;
      at+=size;
    }
    return buffer.subarray(0,at);
  }finally{fs.closeSync(fd);}
}

async function replay(paths){
  if(paths.length<1||paths.length>8)return fail("supply_1_to_8_files");
  const files=new Map();
  for(const name of paths){
    const leaf=path.basename(name);
    if(!/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.m3u8$/i.test(leaf)||files.has(origin+leaf))return fail("invalid_or_duplicate_name");
    try{files.set(origin+leaf,readFile(name));}catch{return fail("unreadable_local_file");}
  }
  const main=files.keys().next().value;
  let missing=false;
  async function localResponse(url){
    const data=files.get(url);
    if(!data){missing=true;throw Error("offline");}
    return {ok:true,status:200,type:"cors",url,redirected:false,
      headers:{get:field=>field==="content-type"?"application/vnd.apple.mpegurl":field==="content-length"?String(data.length):null},
      body:new Response(data).body};
  }
  const ctx=vm.createContext({location:{origin:"https://player.example.invalid"},URL,AbortController,TextDecoder,
    setTimeout,clearTimeout,fetch:localResponse});
  vm.runInContext(verifier(),ctx);
  async function check(automatic){
    missing=false;
    const r=await ctx.KLVodRetry.verify(main,undefined,automatic,!automatic);
    if(!r.ok)return {accepted:false,reason:missing?"missing_offline_variant":accepted.has(r.reason)?r.reason:"unreadable_manifest"};
    if(automatic)return {accepted:true};
    const {manifestCount,maxManifestBytes,totalManifestBytes,byteRanges,maxDurationSeconds,maxSegmentCount}=r;
    return {accepted:true,manifestCount,maxManifestBytes,totalManifestBytes,byteRanges,maxDurationSeconds,maxSegmentCount};
  }
  return {...base,diagnostic:await check(false),automaticListCheck:await check(true)};
}
if(require.main===module){
  replay(process.argv.slice(2)).catch(()=>fail("verifier_unavailable")).then(result=>{
    console.log(JSON.stringify(result,null,2));
    if(!result.diagnostic?.accepted)process.exitCode=2;
  });
}
module.exports={replay,verifier};
