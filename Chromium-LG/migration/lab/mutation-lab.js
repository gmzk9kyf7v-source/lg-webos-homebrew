"use strict";
// A deadline bounds the caller, not the native mutation. Keep the gate
// occupied until the actual API settles, even if the caller has timed out.
var klMutationPending=null,KL_MUTATION_MS=5000;
function klMutationBusy(){return klMutationPending!==null;}
async function klMutation(action){
  if(klMutationBusy()){klFault("mutationBlocked");return {ok:false,busy:true};}
  var token={};klMutationPending=token;
  var completion=Promise.resolve().then(action).then(
    value=>({ok:true,value}),()=>({ok:false})
  ).finally(()=>{if(klMutationPending===token)klMutationPending=null;});
  var result=await deadline(completion,KL_MUTATION_MS);
  if(!result.ok){klFault("mutationTimeouts");return {ok:false,timedOut:true};}
  return result.value;
}
// This is an inter-worker journal, not a local fallback. Once the marker
// exists, never interpret a failed/ambiguous read as permission.
var KL_DISCARD_JOURNAL="klDiscardJournal";
function klJournalClear(value){return value===undefined||value===null;}
async function klJournalReady(){
  if(klMutationBusy())return false;
  var read=await sessionReadResult([KL_DISCARD_JOURNAL]);
  return read.ok&&klJournalClear(read.values[KL_DISCARD_JOURNAL]);
}
// Explicit, read-only status check from our settings page. No alarms,
// history, sites, persistent diagnostics or external telemetry.
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(!msg||msg.type!=="kl-lab-health")return;
  if(!sender||typeof chrome.runtime.id!=="string"||sender.id!==chrome.runtime.id||sender.url!==chrome.runtime.getURL("options.html")){
    reply({ok:false});return false;
  }
  (async()=>{
    var r=await sessionReadResult([KL_DISCARD_JOURNAL]);
    return {ok:true,mode:klMaintenanceMode,pending:klMutationBusy(),
      journal:!r.ok?"unknown":klJournalClear(r.values[KL_DISCARD_JOURNAL])?"clear":"blocked",
      timeouts:klHealth.mutationTimeouts,coalesced:klHealth.recoveryCoalesced,
      decoder:klDecoderFailed?"fallback":klHardwareDesired&&klHardwareDesired.hardware?"available":"conservative",
      decoderPending:!!klHardwarePending,decoderUnconfirmed:JSON.stringify(klHardwareApplied)!==JSON.stringify(klHardwareDesired)};
  })().then(reply,()=>reply({ok:false}));
  return true;
});
