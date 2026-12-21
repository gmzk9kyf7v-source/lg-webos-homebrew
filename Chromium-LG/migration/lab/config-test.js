"use strict";
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const E=path.join(process.argv[2],"overlay/ext/tvtools");
const c=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(E,"lab-config.js"),"utf8"),c);
const variants=vm.runInContext("Object.keys(LAB_EXPERIMENTS)",c);
assert.equal(variants.length,14);
const allowed=/^(?:maintenance=adaptive|startpage=lite|newtab=(?:lite|home)|memprofile=(?:auto|full|medium|saver)|storage=in-process|navtrim=on|cachetrim=saver|hdr=on|dolby=on)\n$/;
const seen=new Set();
for(const k of variants){
 const text=c.labExperimentText(k);
 assert(text.length<=255);
 assert(k==="base"?text==="":allowed.test(text),k);
 assert(!seen.has(text));seen.add(text);
}
for(const k of ["__proto__","constructor","guard=off","mempressure=off","storage=in-process\nmempressure=off","lab-config.js",null,[]])assert.equal(c.labExperimentText(k),null);
const nodes={labExperimentChoice:{children:[],appendChild(v){this.children.push(v)}},labExperimentText:{},labExperimentNote:{},labExperimentDownload:{}},downloads=[];
c.labConfigInit({getElementById:id=>nodes[id],createElement:()=>({})},t=>downloads.push(t));
assert.equal(downloads.length,0);assert.equal(nodes.labExperimentText.value,"");assert.equal(nodes.labExperimentChoice.children.length,14);
nodes.labExperimentChoice.value="hdr";nodes.labExperimentChoice.onchange();assert.equal(nodes.labExperimentText.value,"hdr=on\n");assert.equal(downloads.length,0);
nodes.labExperimentDownload.onclick();assert.deepEqual(downloads,["hdr=on\n"]);assert.match(nodes.labExperimentNote.textContent,/No se ha aplicado/);
nodes.labExperimentChoice.value="guard=off";nodes.labExperimentChoice.onchange();assert.equal(nodes.labExperimentDownload.disabled,true);nodes.labExperimentDownload.onclick();assert.equal(downloads.length,1);
console.log("PASS LAB config: one opt-in per file, base rollback, all 14 variants bounded, no ambient download or unsafe override");
