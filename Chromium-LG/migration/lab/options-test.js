"use strict";
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const E=path.join(process.argv[2],"overlay/ext/tvtools"),nodes={},reads=[],renders=[];
let changed;
function el(){return {textContent:"",classList:{toggle(){}},appendChild(){},dataset:{},focus(){}}}
const document={getElementById:id=>nodes[id]||(nodes[id]=el()),querySelector:()=>null,activeElement:null};
const c=vm.createContext({document,chrome:{storage:{onChanged:{addListener:fn=>changed=fn}}},tvLoad:()=>new Promise(resolve=>reads.push(resolve)),tvNormalizeSettings:x=>x,tvEl:el,tvStatusText:hw=>String(hw),tvRender:(_,s)=>renders.push(JSON.parse(JSON.stringify(s))),tvSettingsStatus:()=>el()});
vm.runInContext(fs.readFileSync(path.join(E,"options.js"),"utf8"),c);
const tick=()=>new Promise(r=>setImmediate(r));
const state=(profile,hardware)=>({settings:{profile},hardware,hwH264:false,lowMem:false,freeMB:300});
(async()=>{
 // Change arrives during initial snapshot; it must remain visible.
 changed({settings:{newValue:{profile:"quality"}},hardware:{newValue:false}},"local");
 reads.shift()(state("live",true));await tick();
 assert.equal(renders.at(-1).settings.profile,"quality");assert.equal(reads.length,1);
 // New event arrives before the first capability read completes.
 changed({hwH264:{newValue:true}},"local");assert.equal(reads.length,2);
 reads.pop()(state("live",false));await tick();assert.equal(renders.at(-1).hardware,false);assert.equal(renders.at(-1).settings.profile,"quality");
 reads.shift()(state("performance",true));await tick();assert.equal(renders.at(-1).hardware,false);assert.equal(renders.at(-1).settings.profile,"quality");
 changed({settings:{newValue:{profile:"performance"}}},"local");assert.equal(renders.at(-1).settings.profile,"performance");assert.equal(reads.length,0);
 changed({hardware:{newValue:true}},"session");assert.equal(reads.length,0);
 console.log("PASS LAB options UI: boot race, latest hardware event wins, preserves newer settings, ignores other storage areas");
})().catch(e=>{console.error(e);process.exitCode=1;});
