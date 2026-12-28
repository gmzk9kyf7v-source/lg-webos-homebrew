"use strict";
const URL = require("url").URL;
function makeController(cfg) {
  let owned = null, draining = null;
  const origin = new URL(cfg.portal).origin;
  const reply = (m, value) => { try { m.respond(value); } catch (_) {} };
  const authorized = m => m && m.sender === cfg.appId;
  function nonce(m, prepare) {
    const p = m.payload;
    if (!p || typeof p !== "object" || Array.isArray(p) || typeof p.nonce !== "string" || !/^[a-f0-9]{32}$/.test(p.nonce)) return null;
    const keys = Object.keys(p);
    if (keys.length === 1 && keys[0] === "nonce") return p.nonce;
    if (!prepare || keys.some(k => k !== "nonce" && k !== "profile" && k !== "resource")) return null;
    if (keys.indexOf("profile") >= 0 && ["compact","balanced","large"].indexOf(p.profile) < 0) return null;
    if (keys.indexOf("resource") >= 0 && ["lean","standard"].indexOf(p.resource) < 0) return null;
    return p.nonce;
  }
  function finishActivity(activity) { try { cfg.completeActivity(activity); } catch (_) {} }
  function cleanup(job) {
    if (!job || job.done) return;
    job.done = true;
    if (job.reply && !job.replied) job.reply({returnValue:false,errorText:"Preparation cancelled"});
    clearTimeout(job.timer); clearTimeout(job.watchdog);
    if (job.session) {
      job.session.onClosed = null; job.session.onEvent = null;
      try { job.session.close(); } catch (_) {}
    }
    if (job.activity) { const act = job.activity; job.activity = null; finishActivity(act); }
    if (owned === job) owned = null;
    // Do not release the preparation gate here. A pending native attach/activity
    // must settle and clean up before any new preparation is admitted.
  }
  function allowed(url, job) {
    if (url === job.local) return true;
    try { return new URL(url).origin === origin; } catch (_) { return false; }
  }
  function watchdog(job, delay, retry) {
    if (job.done) return;
    job.watchdog = setTimeout(() => {
      job.watchdog = null;
      if (job.done) return;
      if (job.session.closed) return cleanup(job);
      job.session.mainFrameUrl().then(url => {
        if (job.done) return;
        if (!allowed(url,job)) return cleanup(job);
        watchdog(job,cfg.watchdogMs||60000,false);
      }, error => {
        if (job.done) return;
        if (!retry && !job.session.closed && error && error.code === "EPIC_HEALTH_TIMEOUT") watchdog(job,cfg.healthRetryMs||1000,true);
        else cleanup(job);
      });
    },delay);
  }
  return {
    prepare: async function(m) {
      if (!authorized(m)) return reply(m,{returnValue:false,errorText:"Caller is not the owning app"});
      const token=nonce(m,true);
      if (!token) return reply(m,{returnValue:false,errorText:"Invalid request"});
      if (owned) return reply(m,{returnValue:false,errorText:"An owned session is already starting or active"});
      if (draining) return reply(m,{returnValue:false,errorText:"Previous preparation is finishing"});
      const job={nonce:token,local:cfg.localUrl+"#"+token,done:false,activity:null,session:null,timer:null,watchdog:null,replied:false,phase:"preparing"};
      job.reply = value => { if (!job.replied) { job.replied=true; reply(m,value); } };
      owned=job; draining=job;
      job.timer=setTimeout(() => { job.reply({returnValue:false,errorText:"Compatibility preparation timed out"}); cleanup(job); },cfg.prepareTimeoutMs||12000);
      try {
        const activity=await cfg.createActivity("epicCompatOwnedSession");
        if (!activity) throw new Error("ActivityManager did not grant activity");
        if (job.done) { finishActivity(activity); return; }
        job.activity=activity;
        const p=m.payload.profile, resource=m.payload.resource;
        const prefix=(p?"Object.defineProperty(window,'__epicTVProfile008',{value:"+JSON.stringify(p)+"});":"")+
          (resource?"Object.defineProperty(window,'__epicTVResource009',{value:"+JSON.stringify(resource)+"});":"");
        const setup=prefix?"try{if(window.top===window&&location.origin==="+JSON.stringify(origin)+"){"+prefix+"if(window.__epicTV004&&window.__epicTV004.refreshProfile)window.__epicTV004.refreshProfile();}}catch(e){}\n":"";
        const script=setup+cfg.script;
        if (typeof script!=="string" || script.length>98304) throw new Error("Compatibility script exceeds preparation limit");
        const attached=await cfg.attach({port:cfg.port,localUrl:job.local,script,userAgent:cfg.userAgent});
        if (job.done) { try { attached.session.close(); } catch (_) {} return; }
        job.session=attached.session;
        if (job.session.closed) throw new Error("Inspector session already closed");
        job.session.onClosed=()=>cleanup(job);
        job.session.onEvent=event=>{
          if (job.done) return;
          if (event.method==="Inspector.detached"||event.method==="Inspector.targetCrashed") return cleanup(job);
          if (event.method==="Page.frameNavigated"&&event.params&&event.params.frame&&!event.params.frame.parentId) {
            const url=event.params.frame.url;
            if (!allowed(url,job)) return cleanup(job);
            job.phase=url===job.local?"prepared":"document-navigation";
          }
          // Page events alone are not proof of catalogue, authorization or playable media.
          else if (event.method==="Page.domContentEventFired"&&job.phase==="document-navigation") job.phase="document-ready";
        };
        clearTimeout(job.timer);job.timer=null;job.phase="prepared";
        watchdog(job,cfg.watchdogMs||60000,false);
        const result={returnValue:true,prepared:true};
        try { const uptime=cfg.readSystemUptime&&cfg.readSystemUptime(); if(Number.isFinite(uptime)&&uptime>=0&&uptime<1e10)result.systemUptime=uptime; } catch (_) {}
        job.reply(result);
      } catch (_) {
        job.reply({returnValue:false,errorText:"Could not prepare the owned engine session"});
        cleanup(job);
      } finally {
        if (draining===job) draining=null;
      }
    },
    stop:function(m) {
      const token=authorized(m)&&nonce(m,false);
      if(token&&owned&&owned.nonce===token) { cleanup(owned); reply(m,{returnValue:true}); }
      else reply(m,{returnValue:false,errorText:"No matching owned session"});
    },
    shutdown:function(){cleanup(owned);},
    state:function(){return owned?{active:!!owned.session,preparing:!owned.session,phase:owned.phase}:null;}
  };
}
module.exports={makeController};
