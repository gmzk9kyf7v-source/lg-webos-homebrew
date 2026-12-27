'use strict';
// no privileged Luna calls, no listener, no arbitrary URL, script, target or command from bus callers.
const URL=require('url').URL;
function makeController(cfg) {
  let current=null;
  const allowedOrigin=new URL(cfg.portal).origin;
  const answer=(msg,result)=>{try{msg.respond(result);}catch(e){/* client may already be gone */}};
  function valid(msg){return msg && msg.sender===cfg.appId;}
  function nonceOf(msg,profileAllowed){const p=msg.payload;if(!p||typeof p!=='object'||Array.isArray(p)||typeof p.nonce!=='string'||!/^[a-f0-9]{32}$/.test(p.nonce))return null;
    const keys=Object.keys(p);if(keys.length===1&&keys[0]==='nonce')return p.nonce;
    if(!profileAllowed||keys.some(k=>k!=='nonce'&&k!=='profile'&&k!=='resource'))return null;
    if(keys.indexOf('profile')>=0&&['compact','balanced','large'].indexOf(p.profile)<0)return null;
    if(keys.indexOf('resource')>=0&&['lean','standard'].indexOf(p.resource)<0)return null;
    return p.nonce;
  }
  function finish(state){
    if(!state||state.done)return;state.done=true;
    if(state.reply&&!state.replied)state.reply({returnValue:false,errorText:'Preparation cancelled'});
    if(state.timer)clearTimeout(state.timer);if(state.watchdog)clearInterval(state.watchdog);
    if(state.session){state.session.onClosed=null;state.session.onEvent=null;state.session.close();}
    if(state.activity){const activity=state.activity;state.activity=null;try{cfg.completeActivity(activity);}catch(e){/* ActivityManager will reclaim failed processes */}}
    if(current===state)current=null;
  }
  function safeMainUrl(url,state){
    if(url===state.local)return true;
    try{const u=new URL(url);return u.origin===allowedOrigin;}catch(e){return false;}
  }
  function beginWatchdog(s){
    // Do not keep a service alive after the owning target disappears. This is a low-frequency health check of an existing socket, not an external network request.
    let waiting=false;
    s.watchdog=setInterval(function(){
      if(s.done)return;
      if(waiting){finish(s);return;}
      waiting=true;
      s.session.mainFrameUrl().then(function(url){waiting=false;if(!safeMainUrl(url,s))finish(s);},function(){finish(s);});
    },cfg.watchdogMs||60000);
  }
  async function prepare(msg){
    if(!valid(msg)){answer(msg,{returnValue:false,errorText:'Caller is not the owning app'});return;}
    const nonce=nonceOf(msg,true);if(!nonce){answer(msg,{returnValue:false,errorText:'Invalid request'});return;}
    if(current){answer(msg,{returnValue:false,errorText:'An owned session is already starting or active'});return;}
    const s={nonce:nonce,local:cfg.localUrl+'#'+nonce,done:false,activity:null,session:null,timer:null,watchdog:null,replied:false};current=s;
    function reply(result){if(!s.replied){s.replied=true;answer(msg,result);}}s.reply=reply;
    s.timer=setTimeout(function(){reply({returnValue:false,errorText:'Compatibility preparation timed out'});finish(s);},cfg.prepareTimeoutMs||12000);
    try{
      const activity=await cfg.createActivity('epicCompatOwnedSession');
      if(!activity)throw new Error('ActivityManager did not grant activity');
      if(s.done){cfg.completeActivity(activity);return;}
      s.activity=activity;
      // Optional view profile is one of three fixed constants, not a caller-provided script or model.
      const profile=msg.payload.profile, resource=msg.payload.resource;
      const props=(profile?"Object.defineProperty(window,'__epicTVProfile008',{value:"+JSON.stringify(profile)+"});":'')+(resource?"Object.defineProperty(window,'__epicTVResource009',{value:"+JSON.stringify(resource)+"});":'');
      const prefix=props?"try{if(window.top===window&&location.origin==="+JSON.stringify(allowedOrigin)+"){"+props+"if(window.__epicTV004&&window.__epicTV004.refreshProfile)window.__epicTV004.refreshProfile();}}catch(e){}\n":'';
      const prepared=await cfg.attach({port:cfg.port,localUrl:s.local,script:prefix+cfg.script,userAgent:cfg.userAgent});
      if(s.done){prepared.session.close();return;}
      s.session=prepared.session;
      if(s.session.closed)throw new Error('Inspector session already closed');
      s.session.onClosed=function(){finish(s);};
      s.session.onEvent=function(event){
        if(event.method==='Inspector.detached'||event.method==='Inspector.targetCrashed'){finish(s);return;}
        if(event.method==='Page.frameNavigated'&&event.params&&event.params.frame&&!event.params.frame.parentId&&!safeMainUrl(event.params.frame.url,s)){finish(s);}
      };
      // Acknowledge only after the fixed script is registered and the activity exists.
      clearTimeout(s.timer);s.timer=null;beginWatchdog(s);reply({returnValue:true,prepared:true});
    }catch(e){reply({returnValue:false,errorText:'Could not prepare the owned engine session'});finish(s);}
  }
  function stop(msg){if(!valid(msg)||!nonceOf(msg)||!current||current.nonce!==nonceOf(msg)){answer(msg,{returnValue:false,errorText:'No matching owned session'});return;}finish(current);answer(msg,{returnValue:true});}
  return {prepare:prepare,stop:stop,shutdown:function(){finish(current);},state:function(){return current?{active:!!current.session,preparing:!current.session}:null;}};
}
module.exports={makeController:makeController};
