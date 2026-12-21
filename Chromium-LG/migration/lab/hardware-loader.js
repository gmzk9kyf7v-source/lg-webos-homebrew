// LAB: an unavailable or malformed hardware sample must not authorize HD/VP9
// software decoding. Limit the boot read; a late response cannot overwrite
// the fallback. No periodic polling or extra network requests.
function klHardwareValues(j) {
  j=j&&typeof j==="object"&&!Array.isArray(j)?j:{};
  var hw=j.hardware===true&&typeof j.h264==="boolean";
  return {hardware:hw,hwH264:!hw||j.h264===true,
          lowMem:j.lowmem===true,freeMB:Number.isFinite(j.freeMB)&&j.freeMB>=0?j.freeMB:null};
}
async function klLoadHardwareFlags(){
  var controller=typeof AbortController==="function"?new AbortController():null;
  var result=await deadline(Promise.resolve().then(()=>fetch(chrome.runtime.getURL("hw.json"),{
    cache:"no-store",...(controller?{signal:controller.signal}:{})
  })).then(r=>{if(r.ok===false)throw Error("hardware sample unavailable");return r.json();}),1500);
  if(!result.ok&&controller)controller.abort();
  if(typeof klSetMaintenanceMode==="function")klSetMaintenanceMode(result.ok&&result.value&&typeof result.value.hardware==="boolean"&&typeof result.value.h264==="boolean"&&result.value.labMaintenance==="adaptive"?"adaptive":"classic");
  return klStoreHardwareFlags(klHardwareValues(result.ok?result.value:null));
}
klLoadHardwareFlags().catch(function(e){console.warn("TV Tools: hardware flags",e);});

