"use strict";
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),assert=require("node:assert/strict");
const {spawnSync}=require("node:child_process");
const {replay,verifier}=require("./hls-offline.js");
const root=fs.mkdtempSync(path.join(os.tmpdir(),"epic-local-"));
function save(name,text){
  const p=path.join(root,name);fs.writeFileSync(p,text);return p;
}
function cli(...files){
  const r=spawnSync(process.execPath,[path.join(__dirname,"hls-offline.js"),...files],{encoding:"utf8",timeout:15000});
  assert.equal(r.stderr,"");assert(!/PRIVATE|token|localhost|\.m3u8|https?:|\.ts|epic-local/.test(r.stdout));
  const result=JSON.parse(r.stdout);
  assert(result.offline&&!result.httpVerified&&!result.playbackVerified);
  assert.equal(r.status,result.diagnostic?.accepted?0:2);return result;
}
(async()=>{
  assert.equal(verifier(),fs.readFileSync(path.join(process.argv[2],"overlay/ext/tvtools/vod-retry.js"),"utf8"));
  const head="#EXTM3U\n#EXT-X-TARGETDURATION:6\n";
  const media=head+"#EXTINF:6,PRIVATE\n#EXT-X-BYTERANGE:10@0\nhttps://localhost/a.ts?token=PRIVATE\n#EXT-X-ENDLIST\n";
  const file=save("PRIVATE.m3u8",media);
  const a=cli(file);assert(a.diagnostic.accepted&&a.automaticListCheck.accepted);
  assert.equal(a.diagnostic.maxDurationSeconds,6);assert(a.diagnostic.byteRanges);
  const master=save("master.m3u8","#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=400000\nPRIVATE.m3u8\n");
  assert.equal(cli(master).diagnostic.reason,"missing_offline_variant");
  assert.equal(cli(master,file).diagnostic.manifestCount,2);
  assert.equal(cli(file,file).issue,"invalid_or_duplicate_name");
  const bad=save("bad.m3u8",media.replace("10@0","10"));
  assert.equal(cli(bad).diagnostic.reason,"invalid-range");
  const large=save("long.m3u8",head+Array.from({length:3000},(_,i)=>"#EXTINF:6,\n#EXT-X-BYTERANGE:3000000@"+(i*3000000)+"\nvideo.ts\n").join("")+"#EXT-X-ENDLIST\n");
  const encoding=save("encoding.m3u8",Buffer.concat([Buffer.from(head),Buffer.from([0xe2,0x82])]));
  assert.equal(cli(encoding).diagnostic.reason,"encoding");
  const long=cli(large);assert.equal(long.diagnostic.maxDurationSeconds,18000);
  assert.equal(long.automaticListCheck.reason,"manual-long");
  assert.equal(cli(save("size.m3u8",Buffer.alloc(262145))).diagnostic.reason,"limit");
  assert.equal(cli(save("live.m3u8",media.replace("#EXT-X-ENDLIST",""))).diagnostic.reason,"not-vod");
  assert.equal(cli(save("protected.m3u8",media.replace("#EXTINF",'#EXT-X-KEY:METHOD=AES-128,URI="PRIVATE"\n#EXTINF'))).diagnostic.reason,"protected");
  const link=path.join(root,"link.m3u8");fs.symlinkSync(file,link);
  assert.equal(cli(link).issue,"unreadable_local_file");
  assert.equal((await replay(Array(9).fill(file))).issue,"supply_1_to_8_files");
  console.log("PASS offline: packaged verifier, explicit variants, no URL or title in JSON, 5h, byte ranges, limits, live and protected cases");
})().finally(()=>fs.rmSync(root,{recursive:true,force:true})).catch(e=>{console.error(e);process.exitCode=1;});
