const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
// Run from the migration branch; this reads the frozen Epic source only.
const ext=process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(__dirname,'../../khronlive/overlay/ext/tvtools');
const now=1766300000000; // synthetic clock, never a TV timestamp
const ctx=vm.createContext({Date:{now:()=>now}});
for(const f of ['memory.js','settings.js'])vm.runInContext(fs.readFileSync(path.join(ext,f),'utf8'),ctx);
function clone(v){return JSON.parse(JSON.stringify(v))}
// Model of upstream C++ patch 0080, not execution of its native code.
function gate(s){if(Buffer.byteLength(s)>128)return true;try{const j=JSON.parse(s);return (Number.isInteger(j.availMB)?j.availMB:0)<100}catch{return true}}
const detail=(a,ts=now)=>({sampledAt:ts,availMB:a,totalMB:1838,swapTotalMB:600,swapFreeMB:390,cpuPercent:null,gpu:'enabled'});
const originalStyle=JSON.stringify({availMB:250});
const detailed=JSON.stringify(detail(250));
const detailedPretty='{'+Object.entries(detail(250)).map(([k,v])=>JSON.stringify(k)+': '+JSON.stringify(v)).join(', ')+'}\n';
assert.equal(ctx.readLiveMemory(JSON.parse(originalStyle)).mb,null);
assert.equal(ctx.readLiveMemory(detail(250)).mb,250);
assert.equal(ctx.readLiveMemory(detail(250,now-20001)).mb,null);
assert.equal(gate(JSON.stringify({availMB:250,sampledAt:now-60000})),false);
assert.equal(gate(JSON.stringify({availMB:0})),true);
let state=ctx.liveMemoryState(90);state=ctx.liveMemoryState(90,state);
assert.equal(state.state,'low');
assert.equal(ctx.liveMemoryState(110,state).state,'low');
assert.equal(ctx.liveMemoryState(125,state).state,'normal');
assert.equal(gate(JSON.stringify({availMB:125})),false);
// The previous low state is retained if the only maintenance event is filtered.
assert.equal(state.state,'low');
const cfg=clone(ctx.TV_DEFAULTS);assert.equal(cfg.tabLimit,3);
assert.deepEqual(clone(ctx.tvDiscard(cfg,false)),{minutes:15,onLowMemory:true});
assert.deepEqual(clone(ctx.tvDiscard(cfg,true)),{minutes:10,onLowMemory:true});
const qual={...cfg};ctx.tvApplyProfile(qual,'quality');assert.equal(qual.lite,'off');assert.equal(qual.maxBitrate,0);
const p=ctx.tvEffective(cfg,true,'valid.example',false,false);
assert.equal(p.maxHeight,1080);assert.equal(p.maxFps,60);assert.equal(p.maxBitrate,8000000);
console.log(JSON.stringify({originalMemory:{validForEpic:ctx.readLiveMemory(JSON.parse(originalStyle)).mb},detailedSample:{compactBytes:Buffer.byteLength(detailed),shellStyleBytes:Buffer.byteLength(detailedPretty),passesNativeSizeGuard:Buffer.byteLength(detailedPretty)<=128},staleHighSnapshotNativeGate:gate(JSON.stringify({availMB:250,sampledAt:now-60000})),recoveryHysteresis:{lowState:state.state,110:ctx.liveMemoryState(110,state).state,125:ctx.liveMemoryState(125,state).state,nativeWakeAt125:gate(JSON.stringify({availMB:125}))},defaultPolicy:{tabLimit:cfg.tabLimit,discard:clone(ctx.tvDiscard(cfg,false)),liteDiscard:clone(ctx.tvDiscard(cfg,true)),maxHeight:p.maxHeight,maxFps:p.maxFps,maxBitrate:p.maxBitrate},qualityProfile:{lite:qual.lite,maxBitrate:qual.maxBitrate}},null,2));
