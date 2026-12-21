var klAlarmPending=false, KL_START_GRACE_MS=90000;
chrome.alarms.onAlarm.addListener(function (alarm) {
  if (alarm.name !== "tvtools-discard") return;
  if(klAlarmPending){klFault("alarmCoalesced");return;}
  klAlarmPending=true;
  klQueueHardware();
  return queueMemory(async function(){
    var r;
    try{r=await klReadOnly(()=>tvLoad());}catch(e){klInvalidateMaintenance();klFault("monitorErrors");if(klDecoderWatch)await tvMemorySample();return;}
    syncScreenSaver(r.settings);
    var d=tvDiscard(r.settings,r.lowMem),limit=Number(r.settings.tabLimit)||0;
    var protection=d.minutes>0||d.onLowMemory||limit>0;
    var recovery=r.settings.autoRecovery!==false&&r.settings.profile==="live";
    if(!protection&&!recovery){klInvalidateMaintenance();if(klDecoderWatch)await tvMemorySample();return;}
    var read=await sessionReadResult(["liveMemoryState","klBootStarted"]),snapshot=read.values,verified=read.ok;
    // The classic path still queries in parallel. Adaptive always samples RAM
    // before deciding whether a tab snapshot can safely be deferred.
    var generation=klMaintenanceGeneration,adaptive=klMaintenanceMode==="adaptive";
    var res=await Promise.all([
      protection&&!adaptive?klReadOnly(()=>chrome.tabs.query({})).catch(()=>null):Promise.resolve(null),
      tvMemorySample()
    ]);
    var tabs=res[0],mem=res[1],mb=mem.mb,prior=snapshot.liveMemoryState,state=liveMemoryState(mb,verified?prior:null);
    var pressureChanged=!prior||state.state!==prior.state||state.low!==prior.low;
    var now=Date.now(),boot=snapshot.klBootStarted,bootValid=Number.isFinite(boot)&&boot>=0&&boot<=now;
    var bootGrace=!verified||!bootValid||now-boot<KL_START_GRACE_MS;
    var extra={};if(pressureChanged)extra.liveMemoryState=state;
    if(verified&&!bootValid)extra.klBootStarted=now;
    var policy=bootGrace?{...d,minutes:0}:d;
    var healthy=klMaintenanceHealthy(verified,bootGrace,state,prior,mb),key=klMaintenanceKey(d,limit);
    var skip=protection&&adaptive&&klSkipTabs(healthy,key,now);
    if(protection&&!skip&&adaptive){
      generation=klMaintenanceGeneration;
      try{tabs=await klReadOnly(()=>chrome.tabs.query({}));}catch(e){tabs=null;}
    }
    if(protection&&!skip&&Array.isArray(tabs)){
      // Candidates and destructive actions are always based on a fresh query.
      var candidates=liveCandidates(tabs,{discard:policy,tabLimit:r.settings.tabLimit},now,state.state,-1);
      if(verified&&bootGrace&&d.minutes>0&&!candidates.length&&tabs.some(t=>canDiscard(t)&&now-t.lastAccessed>d.minutes*60000))klFault("bootDeferred");
      klRememberTabs(healthy,key,now,tabs,d,limit,generation,candidates);
      if(verified)await discardOne(candidates);
    }else if(protection&&!skip){
      klInvalidateMaintenance();klFault("monitorErrors");
    }
    // A failed tab query cannot suppress current pressure/recovery state.
    if(Object.keys(extra).length)await sessionWriteMany(extra);
  }).finally(()=>{klAlarmPending=false;});
});
