"use strict";
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const E=path.join(process.argv[2],"overlay/ext/tvtools"),c=vm.createContext({URL});
for(const f of ["home-policy.js","lab-home.js"])vm.runInContext(fs.readFileSync(path.join(E,f),"utf8"),c);
const els={},events={},doc={getElementById:id=>els[id],createElement:()=>({
  addEventListener(){},prepend(img){this.img=img;}
})};
for(const name of ["entry","chromiumTools","toolsStatus","showSites","forgetTools","defaultSearch"])els[name]={hidden:true};
const items=[];els.sites={get childElementCount(){return items.length;},append(x){items.push(x)},replaceChildren(){items.length=0;}};
let manifest={},granted=false,accepted=[],requests=0,reads=0,searches=[],resolveRead;
const runtime={getManifest:()=>manifest,getURL:p=>"chrome-extension://test/"+p};
const api={runtime,permissions:{request:async({permissions})=>{
  requests++;if(granted)accepted=[...new Set([...accepted,...permissions])];return granted;},
  getAll:async()=>({permissions:["tabs",...accepted]}),
  remove:async({permissions})=>{assert(!permissions.includes("tabs"));accepted=accepted.filter(n=>!permissions.includes(n));events.remove();return true;},
  onRemoved:{addListener:fn=>events.remove=fn}},
  search:{query:async q=>searches.push(q)},topSites:{get:async()=>{
    reads++;return [{url:"https://first.test/watch?id=secret#film",title:"secret"},{url:"https://first.test/path"},
      {url:"https://user:pass@example.test/"},{url:"javascript:alert(1)"},{url:"http://old.test/"},null,
      ...Array.from({length:10},(_,i)=>({url:"https://other"+i+".test/"}))];
  }}};
const init=()=>c.labChromiumTools(doc,api,{addEventListener:(n,fn)=>events[n]=fn});
(async()=>{
  init();assert(els.chromiumTools.hidden);assert.equal(requests,0);
  manifest=JSON.parse(fs.readFileSync(path.join(E,"../../bin/lab-newtab.json"),"utf8"));
  const created=[],changes=[];
  let current;
  const tabs={onCreated:{addListener:fn=>created.push(fn)},get:async()=>current,
    update:async(id,option)=>changes.push([id,option.url])};
  runtime.onMessage={addListener(){}};
  const worker=vm.createContext({chrome:{runtime,tabs}});
  const load=()=>vm.runInContext(fs.readFileSync(path.join(E,"home-worker.js"),"utf8"),worker);
  vm.runInContext(fs.readFileSync(path.join(E,"home-policy.js"),"utf8"),worker);
  const variant=manifest;manifest={};load();assert.equal(created.length,0);
  manifest=variant;load();assert.equal(created.length,1);assert(!manifest.chrome_url_overrides);
  const tab={id:11,active:true,windowId:5,url:"",pendingUrl:"chrome://newtab/"};
  for(const delta of [{url:"https://site.test"},{pendingUrl:"https://site.test"},{url:"about:blank"},
      {incognito:true},{pinned:true},{active:false},{id:-1},{audible:true},{discarded:true},{openerTabId:4}]){
    current=tab;await created[0]({...tab,...delta});
    current={...tab,...delta};await created[0](tab);
  }
  for(const delta of [{pendingUrl:""},{windowId:6},{id:42}]){
    current={...tab,...delta};await created[0](tab);
  }
  current=null;await created[0](tab);
  assert.equal(changes.length,0);
  current=tab;await created[0](tab);
  current={...tab,url:tab.pendingUrl,pendingUrl:""};await created[0]({...tab,pendingUrl:""});
  assert.deepEqual(changes,[[11,runtime.getURL("home.html")],[11,runtime.getURL("home.html")]]);
  tabs.get=async()=>{throw Error("closed");};await created[0](tab);
  assert.equal(changes.length,2);
  init();assert(!els.chromiumTools.hidden);assert.equal(reads+requests,0);
  await els.showSites.onclick();assert.equal(reads,0);assert.equal(items.length,0);
  for(const input of ["https://user:secret@example.test/","//bad.test","token@localhost","a.test/key?token=redacted","javascript:bad","https ://example.test",""]){
    els.entry.value=input;await els.defaultSearch.onclick();
    assert.equal(searches.length,0);assert.equal(requests,1);
  }
  els.entry.value="películas de aventuras";await els.defaultSearch.onclick();assert.equal(searches.length,0);
  granted=true;await els.defaultSearch.onclick();assert.equal(searches[0].text,els.entry.value);
  assert.equal(searches[0].disposition,"CURRENT_TAB");
  await els.showSites.onclick();assert.equal(reads,1);assert.equal(items.length,6);
  assert.equal(items[0].textContent,"first.test");assert.equal(items[0].href,"https://first.test/");
  assert(!JSON.stringify(items).includes("secret"));assert(items.every(x=>x.img.src.startsWith("chrome-extension://test/_favicon/")));
  await els.showSites.onclick();assert.equal(reads,1);assert.equal(items.length,0);
  await els.showSites.onclick();await els.forgetTools.onclick();assert.deepEqual(accepted,[]);assert.equal(items.length,0);
  api.topSites.get=()=>new Promise(r=>resolveRead=r);
  for(const event of ["remove","pagehide"]){
    const pending=els.showSites.onclick();await new Promise(r=>setImmediate(r));events[event]();
    resolveRead([{url:"https://stale.test/"}]);await pending;assert.equal(items.length,0);
  }
  console.log("PASS LAB opt-in new tab: dormant by default, denied grants, origin-only links, local icons, native search, revocation and stale responses");
})().catch(e=>{console.error(e);process.exit(1)});
