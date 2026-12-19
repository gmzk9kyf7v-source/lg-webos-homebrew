const assert=require("node:assert/strict"),fs=require("fs"),path=require("path"),vm=require("vm");
const base=path.join(__dirname,"../overlay/ext/tvtools");
const read=f=>fs.readFileSync(path.join(base,f),"utf8");
const html=read("popup.html");
const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],{textContent:"",disabled:false,focus(){}}]));
const document={getElementById:id=>nodes[id]||null,body:{},activeElement:null};
const response={running:true,started:Date.now()-60000,summary:{samples:1},last:{mb:600,swapUsed:487,swapTotal:600,cpu:20,pressure:"normal",loaded:1,mode:"stable"},health:{storageReadsFailed:1,storageWritesFailed:0,monitorErrors:0,invalidRam:0,recoveryAllowed:1,recoveryDenied:2,pendingKeys:0}};
const ctx=vm.createContext({document,chrome:{runtime:{sendMessage:async()=>response}},Date,URL,Blob,setTimeout});
for(const f of ["summary.js","report.js","monitor.js"])vm.runInContext(read(f),ctx);
setImmediate(async()=>{
  assert(nodes.healthOut.textContent.includes("lecturas fallidas: 1"));
  assert(nodes.monitorOut.textContent.includes("En marcha"));
  assert(!nodes.monitorToggle.disabled&&!nodes.monitorRefresh.disabled);
  await nodes.exportReport.onclick();
  assert(nodes.reportText.value.includes('"internalHealth"'));
  console.log("PASS: actual popup IDs, monitor refresh, health text and export fallback");
});
