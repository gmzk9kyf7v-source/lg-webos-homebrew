const assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),path=require("path");
const ctx=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(__dirname,"../overlay/ext/tvtools/live-policy.js"),"utf8"),ctx);
function scenario(modify,enabled=true){
 let state=null,requests=0;
 for(let i=0;i<24;i++){
   let s={id:1,position:i<5?i*10:40,frames:i<5?i*300:1200,infinite:true,start:0,visible:true,paused:false,seeking:false,ended:false,error:false,recent:false,buffer:3,ready:3,seekRoom:20,online:true};
   s=modify(s,i)||s;
   state=ctx.klAdvance(state,s,100000+i*10000,enabled);if(state.request)requests++;
 }
 return {state,requests};
}
assert.equal(scenario(s=>s).requests,2);
assert.equal(scenario((s,i)=>({...s,position:i*10,frames:i*300})).requests,0);
assert.equal(scenario(s=>({...s,infinite:false})).requests,0);
assert.equal(scenario(s=>({...s,position:0,frames:0})).requests,0);
assert.equal(scenario((s,i)=>({...s,paused:i>=5})).requests,0);
assert.equal(scenario((s,i)=>({...s,seeking:i>=5})).requests,0);
assert.equal(scenario((s,i)=>({...s,visible:i<5})).requests,0);
assert.equal(scenario((s,i)=>({...s,recent:i>=5})).requests,0);
assert.equal(scenario((s,i)=>({...s,error:i>=5})).requests,0);
assert.equal(scenario(s=>s,false).requests,0);
assert.equal(scenario((s,i)=>({...s,position:i*10,frames:12})).requests,0);
assert.equal(scenario((s,i)=>({...s,position:i*10})).requests,0);
assert.equal(scenario((s,i)=>({...s,id:i<5?1:2})).requests,0);
assert.equal(ctx.klSafeNudge({position:100,ready:3,buffer:2,seekRoom:4}),true);
assert.equal(ctx.klSafeNudge({position:100,ready:3,buffer:0,seekRoom:4}),false);
assert.equal(ctx.klSafeNudge({position:100,ready:3,buffer:2,seekRoom:0}),false);
console.log("PASS: confirmed live, pause/seek/hidden/VOD/startup, two attempts, continuous playback, no unbuffered seek.");
