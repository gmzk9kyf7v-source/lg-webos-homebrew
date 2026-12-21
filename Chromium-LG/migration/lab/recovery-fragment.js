  // Refuse to mutate a failed movie when other media is playing in a shadow
  // tree or frame. Keep the read-only diagnostic available and bounded.
  function shadowMedia(env,media,nested=false){
    const inner={querySelectorAll:s=>s==="video"?media.filter(x=>x.tagName==="VIDEO"):s==="audio"?media.filter(x=>x.tagName==="AUDIO"):[]};
    const root=nested?{querySelectorAll:()=>[],firstElementChild:{shadowRoot:inner}}:inner;
    if(nested)root.firstElementChild.parentNode=root;
    env.doc.firstElementChild={shadowRoot:root,parentNode:env.doc};
  }
  for(const kind of ["shadow-video","nested-audio","same-origin-frame","unknown-frame","oversized"]){
    let protectedEnv=await environment(),failed=protectedEnv.video();protectedEnv.setVideos([failed]);
    if(kind==="shadow-video")shadowMedia(protectedEnv,[protectedEnv.video({paused:false,error:null,duration:Infinity})]);
    if(kind==="nested-audio")shadowMedia(protectedEnv,[{tagName:"AUDIO",paused:false}],true);
    if(kind==="same-origin-frame")protectedEnv.setFrames([{contentDocument:{querySelectorAll:s=>s==="video"?[{paused:false}]:[]}}]);
    if(kind==="unknown-frame")protectedEnv.setFrames([{contentDocument:null}]);
    if(kind==="oversized"){
      let parent=protectedEnv.doc;
      for(let i=0;i<12001;i++){
        const node={parentNode:parent};parent.firstElementChild=node;parent=node;
      }
    }
    protectedEnv.err(failed);protectedEnv.click();await wait();
    assert.equal(protectedEnv.requests.length,0,kind);assert.equal(failed.loads,0,kind);assert.equal(failed.plays,0,kind);
    const t=protectedEnv.stats().corsTicket;
    // Accessible playing iframe already suppressed both actions on 0.1.12.
    if(kind==="same-origin-frame"){assert.equal(t,null);continue;}
    assert(t,kind);
    assert.equal((await protectedEnv.manual(t)).reason,kind==="unknown-frame"||kind==="oversized"?"unverified-context":"playing");
    assert.equal(protectedEnv.requests.length,0,kind);assert.equal(failed.loads,0,kind);
    assert.equal((await protectedEnv.manual(protectedEnv.stats().corsTicket,true)).checked,true,kind);
    assert.deepEqual(protectedEnv.requests,[src],kind);assert.equal(failed.loads,0,kind);assert.equal(failed.plays,0,kind);
    assert(!failed.hasAttribute("crossorigin"));
  }
  // An accessible paused shadow video is not an active playback veto.
  let quiet=await environment(),candidate=quiet.video();quiet.setVideos([candidate]);
  shadowMedia(quiet,[quiet.video({paused:true,error:null,duration:40,currentTime:20})]);
  quiet.err(candidate);quiet.click();await wait();assert.equal(candidate.loads,1);assert.equal(candidate.plays,1);
  // New playback discovered after the asynchronous playlist read cancels the
  // load/play, including manual retry. Revalidate at the actual mutation point.
  for(const manualMode of [false,true]){
    let race=await environment(),candidate=race.video(),release;
    race.setVideos([candidate]);race.setDefer(()=>new Promise(r=>release=r));
    let result=null;
    if(manualMode)result=race.manual(race.stats().corsTicket);
    else{race.err(candidate);race.click();}
    await wait();assert.equal(race.requests.length,1);
    shadowMedia(race,[race.video({paused:false,error:null,duration:Infinity})]);
    release();if(result)assert.equal((await result).reason,"playing");await wait();
    assert.equal(candidate.loads,0);assert.equal(candidate.plays,0);assert(!candidate.hasAttribute("crossorigin"));
  }
  // Only the exact extension popup can use the one-use action ticket.
  let auth=await environment(),failed=auth.video();auth.setVideos([failed]);
  let ticket=auth.stats().corsTicket;assert(ticket);
  for(const sender of [{id:"test-extension"},{id:"test-extension",url:"chrome-extension://test-extension/options.html"},{id:"test-extension",url:"chrome-extension://test-extension/popup.html",tab:{id:5}}]){
    assert.equal((await auth.manual(ticket,false,sender)).started,false);assert.equal(auth.requests.length,0);
  }
  assert.equal((await auth.manual(ticket,true)).checked,true);assert.equal(failed.loads,0);
  console.log("PASS LAB VOD mutation guard: bounded shadow/iframe/unknown protection, no network on blocked retry, read-only still available, in-flight recheck, exact popup");
  // Malformed byte ranges cannot authorize a reload. No segment/key access.
  for(const manualMode of [true,false]){
    const rejected=await environment(),failed=rejected.video();
    rejected.setVideos([failed]);rejected.setBody(vod.replace("segment.ts","#EXT-X-BYTERANGE:40\nsegment.ts"));
    if(manualMode)assert.equal((await rejected.manual(rejected.stats().corsTicket)).reason,"invalid-range");
    else{rejected.err(failed);rejected.click();await wait();assert.equal(rejected.stats().autoVod.reason,"invalid-range");}
    assert.deepEqual(rejected.requests,[src]);assert.equal(failed.loads,0);assert.equal(failed.plays,0);
    assert(!failed.hasAttribute("crossorigin"));
  }
