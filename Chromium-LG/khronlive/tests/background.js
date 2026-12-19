const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const base=path.join(__dirname,'../overlay/ext/tvtools');
const read=f=>fs.readFileSync(path.join(base,f),'utf8');
let discarded=[],settingsData={},queried=[],current=new Map();
const event={addListener(){}};
const chrome={
 runtime:{getURL:n=>n,onMessage:event,onStartup:event},storage:{local:{get:async()=>settingsData,set:async()=>{}},onChanged:event},
 tabs:{query:async()=>queried,get:async id=>current.get(id),discard:async id=>discarded.push(id),onCreated:event},
 windows:{onFocusChanged:event},alarms:{create(){},onAlarm:event},declarativeNetRequest:{updateDynamicRules:async()=>{}}
};
const ctx=vm.createContext({chrome,console,fetch:async()=>({json:async()=>({})}),importScripts(){vm.runInContext(read('settings.js'),ctx)},Date,URL});
vm.runInContext(read('bg.js'),ctx);
(async()=>{
settingsData={settings:{settingsVersion:3,uaMode:"tv"}};
assert.equal((await ctx.tvLoad()).settings.uaMode,"iphone");
settingsData={settings:{settingsVersion:4,uaMode:"tv",darkMode:"off",blockAds:"off"}};
const old=(await ctx.tvLoad()).settings;assert.equal(old.uaMode,"tv");assert.equal(old.darkMode,"off");assert.equal(old.blockAds,"off");
const now=Date.now();
queried=[{id:1,active:true,lastAccessed:now},{id:2,pinned:true,lastAccessed:now-120000},{id:3,audible:true,lastAccessed:now-120000},{id:4,lastAccessed:now-180000},{id:5,lastAccessed:now-2000}];
current=new Map(queried.map(t=>[t.id,t]));
ctx.enforceTabLimit({tabLimit:3},5);await new Promise(r=>setImmediate(r));
assert.deepEqual(discarded,[4]);
discarded=[];current.set(4,{...queried[3],active:true});
ctx.enforceTabLimit({tabLimit:3},5);await new Promise(r=>setImmediate(r));assert.deepEqual(discarded,[]);
console.log("PASS: user-agent migration, explicit settings, tab preservation and post-query active protection");
})().catch(err=>{console.error(err);process.exit(1)});
