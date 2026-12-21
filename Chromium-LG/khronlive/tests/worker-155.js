"use strict";
const vm=require("vm"),fs=require("fs"),path=require("path"),assert=require("node:assert/strict");
const E=path.resolve(__dirname,"../overlay/ext/tvtools"),read=f=>fs.readFileSync(path.join(E,f),"utf8"),load=(c,...files)=>{for(const f of files)vm.runInContext(read(f),c);return c},wait=()=>new Promise(r=>setImmediate(r));
const report=(case_,data)=>console.log(JSON.stringify({case:case_,...data}));
async function worker(){
 let now=1000000,session={},events=[],queries=0,block,queued=0;
 const ev={addListener(){}},chrome={runtime:{id:"test",getURL:n=>n,onStartup:ev,onMessage:ev,sendNativeMessage:async(_,x)=>x},storage:{local:{get:async()=>({settings:{settingsVersion:8}}),set:async()=>{}},session:{get:async ks=>Object.fromEntries(ks.map(k=>[k,session[k]])),set:async s=>Object.assign(session,s)},onChanged:ev},windows:{getAll:async()=>[{focused:true}],get:async()=>({focused:true}),onFocusChanged:ev},tabs:{onCreated:{addListener:f=>events.push(f)},query:async()=>{queries++;if(queries===1)await new Promise(r=>block=r);return []},get:async()=>({active:true,windowId:1})},alarms:{create(){},onAlarm:ev},declarativeNetRequest:{updateDynamicRules:async()=>{}}};
 const c=vm.createContext({chrome,console,URL,AbortController,Date:class extends Date{static now(){return now}},setTimeout,clearTimeout,fetch:async(url)=>({json:async()=>url==="mem.json"?{sampledAt:now,availMB:250,totalMB:1800}:{}}),importScripts(...files){load(c,...files)}});
 load(c,"bg.js");await wait();await c.settingsSerial;
 events[0]({id:0});await wait();assert.equal(queries,1);
 for(let i=1;i<200;i++)events[0]({id:i});
 await wait();assert.equal(queries,1);assert.equal(typeof block,'function');let fair=false;const work=c.queueMemory(()=>{fair=true;});
 block();await work;while(c.klTabLimitTask)await c.klTabLimitTask;assert.equal(queries,2);assert(fair);
 report("Tab creation backlog",{createdEvents:200,queriesBeforeRelease:1,queriesAfterRelease:queries});
 session={liveLastDiscard:now+3600000,klRecoveryBudget:[now+3600000,now+3600000],liveMemoryState:{low:0,state:"normal"}};
 const elapsed=await c.sinceDiscard();assert.equal(elapsed,0);const allowed=await c.klAuthorizeRecovery(1);assert.equal(allowed,false);assert.deepEqual(Array.from(session.klRecoveryBudget),[now,now]);
 now+=29999;assert((await c.sinceDiscard())<30000);now++;assert.equal(await c.sinceDiscard(),30000);now+=569999;assert.equal(await c.klAuthorizeRecovery(1),false);now++;assert.equal(await c.klAuthorizeRecovery(1),true);
 report("TV clock shifted backwards",{fullDiscardCooldown:true,fullRecoveryBudget:true,restoredAfterTenMinutes:true});
}
function backup(){
 const c=load(vm.createContext({}),"settings.js","backup.js");
 // Both lists independently obey the 200 entries and 253 chars limits.
 const list=i=>Array.from({length:200},(_,j)=>'a'.repeat(60)+'.'+'b'.repeat(60)+'.'+'c'.repeat(60)+'.'+i+'-'+j+'.'+'d'.repeat(55)+'.test');
 let st=c.tvNormalizeSettings({settingsVersion:8,desktopSites:list("d"),disabledSites:list("x")});
 const output=c.klBackupExport(st);assert(output.length>64000);
 let round=c.klBackupImport(output,c.TV_DEFAULTS).settings;assert.deepEqual(round.desktopSites,st.desktopSites);assert.deepEqual(round.disabledSites,st.disabledSites);
 const longer=c.tvNormalizeSettings({settingsVersion:8,desktopSites:Array.from({length:1001},(_,i)=>'site'+i+'.test')});assert.equal(longer.desktopSites.length,1001);assert.throws(()=>c.klBackupExport(longer),/íntegramente/);
 assert.throws(()=>c.tvApplyChange(longer,{kind:'site',key:'desktopSites',host:'new.test',add:true}));const reduced=c.tvApplyChange(longer,{kind:'site',key:'desktopSites',host:'site1000.test',add:false});assert.equal(reduced.desktopSites.length,1000);assert.equal(c.klBackupImport(c.klBackupExport(reduced),c.TV_DEFAULTS).settings.desktopSites.length,1000);
 report("Valid export cannot reimport",{listLengths:[st.desktopSites.length,st.disabledSites.length],exportCharacters:output.length,importLimit:c.KL_BACKUP_TEXT_LIMIT});
}
async function fileRace(){
 const els={};for(const id of ["backupText","backupStatus","backupApply","backupFile","backupPrepare","backupSave"])els[id]={value:"",textContent:"",disabled:false};const c=load(vm.createContext({document:{getElementById:id=>els[id]}}),"settings.js","backup.js","backup-ui.js");let a,b;
 els.backupFile.files=[{size:10,text:()=>new Promise(r=>a=r)}];let p=els.backupFile.onchange();
 els.backupFile.files=[{size:10,text:()=>new Promise(r=>b=r)}];let q=els.backupFile.onchange();b("SECOND");await q;a("FIRST");await p;
 assert.equal(els.backupText.value,"SECOND");report("Older backup read cannot replace newer choice",{latestFile:"SECOND",rendered:els.backupText.value});
 els.backupFile.files=[{size:10,text:()=>new Promise(r=>a=r)}];p=els.backupFile.onchange();els.backupText.value="USER EDIT";els.backupText.oninput();a("STALE");await p;assert.equal(els.backupText.value,"USER EDIT");
}
(async()=>{await worker();backup();await fileRace()})().catch(e=>{console.error(e);process.exit(1)});
