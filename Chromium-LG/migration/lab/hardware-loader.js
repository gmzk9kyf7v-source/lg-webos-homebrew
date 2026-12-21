// LAB: an unavailable or malformed hardware sample must not authorize HD/VP9
// software decoding. Limit the boot read; a late response cannot overwrite
// the fallback. Use the existing RAM heartbeat to observe old NDL failures.
var klHardwareDesired=null,klHardwareApplied=null,klHardwarePending=null;
var klBootProfile=null;
var klDecoderWatch=false,klDecoderFailed=false;
function klHardwareValues(j) {
  j=j&&typeof j==="object"&&!Array.isArray(j)?j:{};
  var hw=j.hardware===true&&typeof j.h264==="boolean";
  return {hardware:hw,hwH264:!hw||j.h264===true,
          lowMem:j.lowmem===true,freeMB:Number.isFinite(j.freeMB)&&j.freeMB>=0?j.freeMB:null};
}
// Keep one actual write in flight, plus the latest desired snapshot. A
// hanging local storage call cannot block memory work or a later RAM sample.
// A failed write is retried on the ordinary alarm, not in a tight loop.
function klQueueHardware(values){
  if(values)klHardwareDesired=values;
  if(klHardwarePending||!klHardwareDesired||JSON.stringify(klHardwareApplied)===JSON.stringify(klHardwareDesired))
    return klHardwarePending||Promise.resolve();
  var target=klHardwareDesired;
  klHardwarePending=Promise.resolve().then(()=>klStoreHardwareFlags(target)).then(()=>{
    klHardwareApplied=target;
  },()=>{klFault("hardwareWritesFailed");}).finally(()=>{
    klHardwarePending=null;
    if(klHardwareDesired!==target)klQueueHardware();
  });
  return klHardwarePending;
}
async function klLoadHardwareFlags(){
  var controller=typeof AbortController==="function"?new AbortController():null;
  var result=await deadline(Promise.resolve().then(()=>fetch(chrome.runtime.getURL("hw.json"),{
    cache:"no-store",...(controller?{signal:controller.signal}:{})
  })).then(r=>{if(r.ok===false)throw Error("hardware sample unavailable");return r.json();}),1500);
  if(!result.ok&&controller)controller.abort();
  var j=result.ok?result.value:null;
  if(typeof klSetMaintenanceMode==="function")klSetMaintenanceMode(j&&typeof j.hardware==="boolean"&&typeof j.h264==="boolean"&&j.labMaintenance==="adaptive"?"adaptive":"classic");
  klBootProfile=null;
  if(j&&typeof j.hardware==="boolean"&&typeof j.h264==="boolean"&&
      ["legacy","full","medium","saver"].includes(j.labProfile)&&
      ["baseline","auto","manual","invalid-state","invalid-memory","legacy-state-write-failed",
       "manual-state-write-failed","auto-state-write-failed"].includes(j.labReason)){
    klBootProfile={level:j.labProfile,reason:j.labReason};
  }
  var values=klHardwareValues(j);
  // A fallback is one-way during this worker. No hot promotion of codecs.
  if(klDecoderFailed){values={...values,hardware:false,hwH264:true};}
  klDecoderWatch=!klDecoderFailed&&values.hardware&&values.hwH264&&j&&j.labDecoderWatch===true;
  klHardwareDesired=values;
  // A worker restarted after a failed hw.json update can still observe the
  // fresh RAM marker before publishing its capabilities. Old decoder only.
  if(klDecoderWatch&&typeof tvMemorySample==="function")await tvMemorySample();
  return klQueueHardware();
}
function klObserveDecoderSample(j){
  if(!klDecoderWatch||!klHardwareDesired||!j||j.decoderFailed!==true||!Number.isFinite(j.sampledAt)||j.sampledAt<=0)return;
  var age=Date.now()-j.sampledAt;
  if(!Number.isFinite(age)||age<0||age>20000)return;
  klDecoderWatch=false;klDecoderFailed=true;
  klQueueHardware({...klHardwareDesired,hardware:false,hwH264:true});
}
klLoadHardwareFlags().catch(function(e){console.warn("TV Tools: hardware flags",e);});
