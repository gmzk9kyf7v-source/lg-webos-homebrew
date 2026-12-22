"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const E=path.join(process.argv[2],"overlay/ext/tvtools"),read=f=>fs.readFileSync(path.join(E,f),"utf8");
let store={settings:{profile:"live"},labHomeV1:[]},listeners=[],writes=0,fail=false,hold=null;
const runtime={id:"test",getURL:n=>"chrome-extension://test/"+n,onMessage:{addListener:f=>listeners.push(f)}};
const c=vm.createContext({URL,console,setTimeout,clearTimeout,chrome:{runtime,storage:{local:{get:async k=>({[k]:store[k]}),set:async delta=>{if(fail)throw Error("disk");writes++;if(hold){let h=hold;hold=null;await h;}Object.assign(store,delta);}}}},klReadOnly:async f=>f()});
for(const f of ["trust-lab.js","home-policy.js","home-worker.js","lab-home.js"])vm.runInContext(read(f),c);
const sender={id:"test",url:runtime.getURL("lab-home.html")};
const msg=(operation,s=sender)=>new Promise(resolve=>listeners[0]({type:"kl-lab-home-change",operation},s,resolve));
const normalize=obj=>JSON.parse(JSON.stringify(obj));
(async()=>{
 for(const bad of ["javascript:alert(1)","data:text/html,test","file:///etc/passwd","chrome://settings","http://example.test","https://name:secret@example.test","https://example.test\\@evil.test","https://exa mple.test","x".repeat(2050),"https://"])assert.equal(c.labHomeAddress(bad),null,bad.slice(0,100));
 assert.equal(c.labHomeAddress("example.test"),"https://example.test/");
 assert.equal(c.labHomeDestination("duck","https://secret:pass@example.test"),null);
 for(const bad of ["https:user:pass@example.test","//user:pass@example.test","mailto:secret@example.test","custom:secret"])assert.equal(c.labHomeDestination("duck",bad),null,bad);
 assert.equal(c.labHomeDestination("duck","https://example.test/a"),"https://example.test/a");
 assert.equal(new URL(c.labHomeDestination("duck","películas y series")).searchParams.get("q"),"películas y series");
 assert.equal(c.labHomeSearch("__proto__","test"),null);
 assert.equal(c.labHomeItems(Array.from({length:50},(_,i)=>({name:"x",url:"https://site"+i+".test"}))).length,6);
 assert.equal((await msg({kind:"add",name:"bad",url:"https://a.test"},{id:"test",url:"https://site.test"})).ok,false);
 assert.equal(writes,0);
 const native={...sender,url:runtime.getURL("home.html"),tab:{id:42},frameId:0};
 assert.equal((await msg({kind:"add",name:"Nativa",url:"https://start.test"},native)).ok,true);
 assert.equal((await msg({kind:"remove",url:"https://start.test"},{...native,frameId:1})).ok,false);
 assert.equal((await msg({kind:"remove",url:"https://start.test"},native)).ok,true);
 const results=await Promise.all([msg({kind:"add",name:"Primero",url:"https://a.test"}),msg({kind:"add",name:"Segundo",url:"https://b.test"})]);
 assert(results.every(x=>x.ok));assert.equal(store.labHomeV1.length,2);
 assert.equal((await msg({kind:"add",name:"duplicate",url:"https://a.test/"})).ok,false);
 fail=true;const previous=JSON.stringify(store.labHomeV1);assert.equal((await msg({kind:"remove",url:"https://a.test/"})).ok,false);assert.equal(JSON.stringify(store.labHomeV1),previous);fail=false;
 assert.equal((await msg({kind:"remove",url:"https://a.test/"})).ok,true);
 assert.equal(store.settings.profile,"live");
 // A slow write gets a timely, honest response without permitting another
 // mutation or replaying a queued write after the first one completes.
 c.KL_HOME_WRITE_MS=30;
 let release;hold=new Promise(r=>release=r);
 const beforeLate=writes;
 assert.equal((await msg({kind:"add",name:"Tardío",url:"https://late.test"})).ok,false);
 assert.equal((await msg({kind:"add",name:"No",url:"https://no.test"})).ok,false);
 assert.equal(writes,beforeLate+1);
 release();await new Promise(r=>setImmediate(r));
 assert(store.labHomeV1.some(x=>x.url==="https://late.test/"));
 assert.equal((await msg({kind:"remove",url:"https://late.test/"})).ok,true);
 // Minimal DOM harness for actual home script: no remote request or auto
 // navigation, direct address, chosen provider and persistence controls.
 const nodes={},navigations=[],docEvents={},storeEvents=[];
 class Element{
   constructor(tag="DIV"){this.tagName=tag;this.listeners={};this.children=[];this.value="";this.textContent="";this.className="";this.disabled=false;this.attrs={};this.parent=null;}
   addEventListener(name,fn){this.listeners[name]=fn;}
   setAttribute(k,v){this.attrs[k]=v;}
   append(...children){for(const x of children){x.parent=this;this.children.push(x);}}
   remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}
   querySelectorAll(selector){return selector===".shortcut"?this.children.filter(x=>x.className==="shortcut"):[];}
   getClientRects(){return [1];}
   focus(){doc.activeElement=this;}
 }
 for(const id of ["status","links","go","entry","provider","searchForm","addForm","label","address"])nodes[id]=new Element();
 nodes.provider.value="duck";
 const doc={getElementById:id=>nodes[id],createElement:tag=>new Element(tag.toUpperCase()),addEventListener:(k,f)=>docEvents[k]=f,querySelectorAll:()=>[nodes.go,nodes.entry],activeElement:nodes.go};
 nodes.entry.tagName="INPUT";nodes.go.tagName="BUTTON";
 const storage={get:async k=>({[k]:store[k]})};
 await c.labHomeInit(doc,storage,url=>navigations.push(url),msg,listener=>storeEvents.push(listener));
 assert.deepEqual(navigations,[]);assert.equal(nodes.links.children.length,1);
 nodes.entry.value="example.test";nodes.go.listeners.click();assert.equal(navigations.at(-1),"https://example.test/");
 nodes.entry.value="películas";nodes.searchForm.listeners.submit({preventDefault(){}});assert.equal(new URL(navigations.at(-1)).searchParams.get("q"),"películas");
 nodes.entry.value="https://user:pass@example.test";let count=navigations.length;nodes.searchForm.listeners.submit({preventDefault(){}});assert.equal(navigations.length,count);
 nodes.label.value="<img src=x>";nodes.address.value="https://c.test";await nodes.addForm.listeners.submit({preventDefault(){}});
 const added=nodes.links.children.find(row=>row.children[0].textContent==="<img src=x>");assert(added);
 assert.equal(added.children[0].href,"https://c.test/");
 storeEvents[0]([{name:"Nuevo",url:"https://new.test/"}]);assert.equal(nodes.links.children[0].children[0].textContent,"Nuevo");
 let prevented=0;docEvents.keydown({key:"ArrowDown",preventDefault(){prevented++}});assert.equal(doc.activeElement,nodes.entry);docEvents.keydown({key:"ArrowDown",preventDefault(){prevented++}});assert.equal(prevented,1);
 const first={name:"Primero",url:"https://first.test/"},second={name:"Segundo",url:"https://second.test/"};
 storeEvents[0]([first,second]);
 nodes.links.children[0].children[1].focus();
 storeEvents[0]([second,first]);
 assert.equal(doc.activeElement,nodes.links.children[1].children[1],"reordering must keep focus on the same shortcut");
 storeEvents[0]([second]);
 assert.equal(doc.activeElement,nodes.links.children[0].children[0],"removing the focused shortcut must focus a neighboring link");
 storeEvents[0]([]);
 assert.equal(doc.activeElement,nodes.go,"removing the last shortcut must leave focus in the page controls");
 nodes.entry.focus();
 storeEvents[0]([first]);
 assert.equal(doc.activeElement,nodes.entry,"updates must not steal focus from the address field");
 const html=read("lab-home.html");assert(!/(?:src|href)=["']https?:\/\/[^"']+\.(?:png|css|js)/i.test(html));
 assert(!/<script[^>]+https?:\/\//i.test(html));
 console.log("PASS LAB home: safe navigation, no ambient traffic, local shortcut validation, serialized edits, sender isolation, storage failure and late writes, malformed URI rejection, focus/IME handling");
})().catch(e=>{console.error(e);process.exit(1)});
