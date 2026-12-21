"""Explicit, fail-closed worker deltas; no edits to content scripts."""
from screen_lab import screen_delta
def change(s,old,new):
    assert s.count(old)==1, (old[:130],s.count(old))
    return s.replace(old,new,1)
def harden(s):
    s=change(s,'recoveryPressureDenied:0};','recoveryPressureDenied:0,mutationTimeouts:0,mutationBlocked:0,recoveryCoalesced:0,hardwareWritesFailed:0,screenReadsFailed:0};')
    s=change(s,'pendingKeys:memoryDirty.size};','pendingKeys:memoryDirty.size,mutationPending:klMutationBusy()};')
    s=change(s,'if(!stored||typeof stored!=="object")','if(!stored||typeof stored!=="object"||Array.isArray(stored))')
    s=change(s,'if(!memoryDirty.has(k))memoryFallback[k]=stored[k];','if(k===KL_DISCARD_JOURNAL||!memoryDirty.has(k))memoryFallback[k]=stored[k];')
    a=s.index('async function sessionWriteMany(values)');b=s.index('function sessionWrite(key',a)
    s=s[:a]+'''async function sessionWriteMany(values){
  var keys=Object.keys(values);
  if(!keys.length)return true;
  if(klMutationBusy()){klFault("mutationBlocked");return false;}
  // The journal is authoritative in storage, never speculative fallback.
  var ordinary=keys.filter(k=>k!==KL_DISCARD_JOURNAL);
  for(var k of ordinary){memoryFallback[k]=values[k];memoryDirty.add(k);}
  var result=await klMutation(async()=>{
    if(!chrome.storage.session||!chrome.storage.session.set)throw Error("session unavailable");
    await chrome.storage.session.set(values);
    // This callback runs even after a timeout, while the gate is still held.
    for(var k of ordinary)memoryDirty.delete(k);
  });
  if(!result.ok)klFault("storageWritesFailed");
  return result.ok;
}
'''+s[b:]
    s=change(s,'var read=await sessionReadResult(["liveLastDiscard"]),last=read.values.liveLastDiscard;\n  if(!read.ok)return -1;', '''if(klMutationBusy())return -1;
  var read=await sessionReadResult(["liveLastDiscard",KL_DISCARD_JOURNAL]),last=read.values.liveLastDiscard;
  if(!read.ok||!klJournalClear(read.values[KL_DISCARD_JOURNAL]))return -1;''')
    s=change(s,'async function tryDiscard(id,stillWanted=()=>true) {\n  try {', '''async function tryDiscard(id,stillWanted=()=>true) {
  var reserved=false,uncertain=false;
  try {
    if(!await klJournalReady())return "stop";''')
    s=change(s,'if(!await sessionWrite("liveLastDiscard",Date.now()))return "stop";','''if(!await sessionWriteMany({liveLastDiscard:Date.now(),[KL_DISCARD_JOURNAL]:true}))return "stop";
    reserved=true;''')
    s=change(s,'await chrome.tabs.discard(id);return "done";\n  } catch(e){return "stop";}', '''var result=await klMutation(()=>chrome.tabs.discard(id));
    // If execution might still be pending, retain the confirmed journal
    // through service worker restarts. A full browser restart clears it.
    uncertain=!!(result.timedOut||result.busy);
    return result.ok?"done":"stop";
  } catch(e){return "stop";}
  finally{
    if(reserved&&!uncertain)await sessionWrite(KL_DISCARD_JOURNAL,null);
  }''')
    s=change(s,'if(!candidates.length||!stillWanted()||await sinceDiscard()<30000)','if(klMutationBusy()||!candidates.length||!stillWanted()||await sinceDiscard()<30000)')
    s=change(s,'var klFullscreenPending=new Map();','var klFullscreenPending=new Map(),klRecoveryPending=false;')
    s=change(s,'var t=await chrome.tabs.get(tabId),w=await chrome.windows.get(t.windowId);','var t=await klReadOnly(()=>chrome.tabs.get(tabId)),w=await klReadOnly(()=>chrome.windows.get(t.windowId));')
    s=change(s,'var read=await sessionReadResult(["klRecoveryBudget","liveMemoryState"]);\n  if(!read.ok)return false;', '''if(klMutationBusy())return false;
  var read=await sessionReadResult(["klRecoveryBudget","liveMemoryState",KL_DISCARD_JOURNAL]);
  if(!read.ok||!klJournalClear(read.values[KL_DISCARD_JOURNAL]))return false;''')
    s=change(s,'  queueMemory(async function(){\n    var allow=false;', '''  // Reject duplicate recovery requests rather than queueing stale work.
  if(klRecoveryPending||klMutationBusy()){
    klFault("recoveryCoalesced");klFault("recoveryDenied");reply({recover:false});return;
  }
  klRecoveryPending=true;
  queueMemory(async function(){
    var allow=false;''')
    s=change(s,'var s=(await tvLoad()).settings;\n      if(s.profile', 'var s=(await klReadOnly(()=>tvLoad())).settings;\n      if(s.profile')
    s=change(s,'klFault(allow?"recoveryAllowed":"recoveryDenied");reply({recover:allow});','klRecoveryPending=false;klFault(allow?"recoveryAllowed":"recoveryDenied");reply({recover:allow});')
    s=change(s,'})).then(r=>r.json()).then(readLiveMemory),1500);','})).then(r=>{if(r.ok===false)throw Error("RAM sample unavailable");return r.json();}),1500);')
    s=change(s,'var mem=result.ok?result.value:readLiveMemory(null);','if(result.ok)klObserveDecoderSample(result.value);\n  var mem=readLiveMemory(result.ok?result.value:null);')
    s=change(s,'if(!sender||sender.id!==chrome.runtime.id||sender.tab||![chrome.runtime.getURL("popup.html"),chrome.runtime.getURL("options.html")].includes(sender.url))','if(!klTrustedExtensionPage(sender,["popup.html","options.html"]))')
    return screen_delta(s)
