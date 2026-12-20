"use strict";
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
let events=[],applies=[],listeners={},storageListener,stored,loads=[];
const doc={addEventListener(n,f){listeners[n]=f},dispatchEvent(e){events.push(e)},querySelectorAll(){return []}};
const win={};win.top=win;
const ctx=vm.createContext({document:doc,window:win,location:{hostname:'test.invalid'},performance:{getEntriesByType(){return []}},navigator:{},
 chrome:{runtime:{onMessage:{addListener(){}},sendMessage:async()=>{}},storage:{onChanged:{addListener(f){storageListener=f}}}},
 localStorage:{getItem(){return stored},setItem(k,v){stored=v}},CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail}},
 tvLoad:()=>new Promise(resolve=>loads.push(resolve)),tvEffective:s=>s,KLView:{configure:c=>applies.push(c)}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../overlay/ext/tvtools/bridge.js'),'utf8'),ctx);
const delay=()=>new Promise(r=>setImmediate(r));
(async()=>{
 const cfg={lite:false,immersive:true,autoMonitor:true};
 loads.shift()({settings:cfg});await delay();assert.equal(events.length,1);assert.equal(applies.length,1);
 storageListener({hardware:true},'local');loads.shift()({settings:{...cfg}});await delay();assert.equal(events.length,1);assert.equal(applies.length,1);
 listeners['tvtools-hello']();assert.equal(events.length,2);assert.equal(applies.length,1);
 // An older async preferences read must not undo newer settings.
 storageListener({settings:true},'local');storageListener({settings:true},'local');const stale=loads.shift();loads.shift()({settings:{...cfg,immersive:false}});await delay();
 stale({settings:cfg});await delay();assert.equal(applies.length,2);assert.equal(applies.at(-1).immersive,false);assert.equal(events.length,3);
 console.log('PASS: identical bridge settings do not reconfigure video, hello replay works, stale reads cannot undo newer settings.');
})().catch(e=>{console.error(e);process.exit(1)});
