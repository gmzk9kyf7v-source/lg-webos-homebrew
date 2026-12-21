"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const E=path.join(process.argv[2],"overlay/ext/tvtools"),c=vm.createContext({});
for(const n of ["settings.js","ui.js"])vm.runInContext(fs.readFileSync(path.join(E,n),"utf8"),c);
const initial=c.tvNormalizeSettings({settingsVersion:8,profile:"live",disabledSites:["blocked.example"],autoVodRetry:false,pageDark:true});
const set=(s,key,value)=>c.tvApplyChange(s,{kind:"set",key,value});
const policy=s=>JSON.stringify(c.tvEffective(s,true,"test.example",false,false));
// Every valid housekeeping option leaves all video and recovery values identical.
for(const [k,values] of [["tabLimit",[0,2,3,5,8,10]],["discardMinutes",["auto",0,5,15,30,60]]]){
 for(const v of values){
  const n=set(initial,k,v);assert.equal(n[k],v);assert.equal(n.profile,"live");
  assert.equal(policy(n),policy(initial));
  for(const key of Object.keys(initial))if(key!==k)assert.deepEqual(n[key],initial[key],key);
  assert.equal(c.tvEffective(n,true,"blocked.example",false,false).autoRecovery,false);
  assert.equal(c.tvEffective({...n,autoRecovery:false},true,"test.example",false,false).autoRecovery,false);
  assert.equal(c.tvDiscard(n,false).onLowMemory,n.discardMinutes==="auto");
 }
}
const changed=set(set(initial,"tabLimit",2),"discardMinutes",5);
assert.equal(c.tvDiscard(changed,false).minutes,5);
assert.equal(c.tvDiscard(set(changed,"discardMinutes","auto"),false).minutes,15);
assert.equal(c.tvDiscard(set(changed,"discardMinutes","auto"),true).minutes,10);
for(const [k,v] of [["maxRes",720],["maxFps",30],["maxBitrate",5],["codec","h264"],["lite","on"],["pauseHidden",true]]){
 assert.equal(set(changed,k,v).profile,"custom");
}
for(const profile of ["custom","quality","performance","economy"]){
 const s=c.tvNormalizeSettings({settingsVersion:8,profile});
 assert.equal(set(s,"tabLimit",8).profile,"custom");
 assert.equal(c.tvEffective(set(s,"tabLimit",8),true,"test.example",false,false).autoRecovery,false);
}
const off=set({...initial,autoRecovery:false},"tabLimit",2);
assert.equal(off.autoRecovery,false);
const restored=c.tvRestoreRecommended(changed);
assert.equal(restored.tabLimit,3);assert.equal(restored.discardMinutes,"auto");
const ui=c.TV_GROUPS.find(g=>g.id==="discardMinutes");assert(ui.help.includes("conserva el perfil"));
console.log("PASS LAB memory profiles: all tab limits and discard intervals preserve live recovery and exact effective video policy; custom, disabled and restore behavior unchanged");
