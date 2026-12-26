"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const E=path.join(__dirname,"../overlay/ext/tvtools"),read=f=>fs.readFileSync(path.join(E,f),"utf8");
const els={};for(const id of ["corsTrial","corsRetry","corsCheck","statsout","stats"])els[id]={disabled:false,hidden:false,textContent:"",addEventListener(n,f){this[n]=f},focus(){}};
let calls=[],answer={checked:true,manifestCount:2,maxManifestBytes:132019,totalManifestBytes:132150,byteRanges:true,maxDurationSeconds:18000,maxSegmentCount:3000};
const sample={videoId:1,width:0,height:0,paused:true,ready:0,networkState:3,errorCode:4,rangeOriginError:true,corsTicket:"ticket",buffer:0,position:0,total:null,dropped:null};
const ctx=vm.createContext({document:{getElementById:id=>els[id],activeElement:els.stats},chrome:{runtime:{getURL:n=>n},tabs:{query:async()=>[{id:1}],sendMessage:async(id,msg)=>{assert.equal(id,1);if(msg.type==="khronlive-stats")return sample;calls.push(msg);return answer}}},fetch:async()=>({json:async()=>({sampledAt:Date.now(),totalMB:1800,availMB:200})}),AbortController,Date,setTimeout,clearTimeout});
for(const f of ["memory.js","diagnostics.js"])vm.runInContext(read(f),ctx);
(async()=>{
 await els.stats.click();assert(!els.corsTrial.hidden);await els.corsCheck.click();assert.equal(calls.length,1);assert.equal(calls[0].diagnoseOnly,true);assert.match(els.statsout.textContent,/132019 bytes/);assert.match(els.statsout.textContent,/Rangos declarados: sí/);assert.match(els.statsout.textContent,/Mayor duración declarada por lista: 5 h 0 min 0 s/);assert.match(els.statsout.textContent,/Mayor número de segmentos por lista: 3000/);assert.match(els.statsout.textContent,/No confirma que se pueda reproducir/);assert(!els.stats.disabled);
 await els.corsCheck.click();assert.equal(calls.length,1);
 answer={checked:true,manifestCount:999,maxManifestBytes:132019,totalManifestBytes:132150,byteRanges:true};await els.stats.click();await els.corsCheck.click();assert.match(els.statsout.textContent,/Diagnóstico no confirmado/);
 answer={checked:true,manifestCount:1,maxManifestBytes:49,totalManifestBytes:49,byteRanges:false,maxDurationSeconds:"<invalid>",maxSegmentCount:3};await els.stats.click();await els.corsCheck.click();assert.match(els.statsout.textContent,/Duración declarada no cuantificable/);assert(!els.statsout.textContent.includes("<invalid>"));
 answer={started:true};await els.stats.click();await els.corsRetry.click();assert(!("diagnoseOnly" in calls.at(-1)));assert.match(els.statsout.textContent,/pulsa Play/);
 sample.corsTicket=null;sample.diagnosticTicket="observe";sample.sourceKind="hls";sample.hevcFile=true;sample.hevcMse=false;sample.policyH264=false;sample.hardware=true;
 answer={checked:true,manifestCount:2,maxManifestBytes:132019,totalManifestBytes:132150,byteRanges:true,maxDurationSeconds:15786,maxSegmentCount:789,details:{hlsVersion:7,maps:1,rangeSegments:789,imageSegments:789,discontinuities:0,audioRenditions:1,subtitleRenditions:1,maxTargetDuration:27,hevc:true,avc:false,aac:true}};
 await els.stats.click();assert.equal(els.corsRetry.hidden,true);assert.match(els.statsout.textContent,/HEVC archivo\/MSE: sí\/no/);const count=calls.length;await els.corsRetry.click();assert.equal(calls.length,count);await els.stats.click();await els.corsCheck.click();assert.equal(calls.at(-1).ticket,"observe");assert.match(els.statsout.textContent,/Extensión \.image: 789/);assert.match(els.statsout.textContent,/HEVC, AAC-LC/);
 console.log("PASS read-only diagnostic UI: no recovery claim, malformed metadata denied, manual separate");
})().catch(e=>{console.error(e);process.exit(1);});
