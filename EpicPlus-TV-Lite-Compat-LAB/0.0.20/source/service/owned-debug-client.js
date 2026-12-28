"use strict";const http=require("http"),WebSocket=require("ws"),URL=require("url").URL;function list(port,signal){return new Promise((resolve,reject)=>{
  let request=null,done=false,off=()=>{};
  function finish(err,value){if(done)return;done=true;off();err?reject(err):resolve(value);}
  if(signal)off=signal.onCancel(()=>{if(request)request.destroy();finish(new Error("Inspector list cancelled"));});
  if(done)return;
  request=http.get({hostname:"127.0.0.1",port:port,path:"/json/list",timeout:2000,headers:{Host:"127.0.0.1:"+port}},response=>{
    if(response.statusCode!==200){response.resume();return finish(new Error("Inspector unavailable"));}
    let body="",size=0;response.on("data",chunk=>{size+=chunk.length;if(size>131072)request.destroy(new Error("Target listing too large"));else body+=chunk.toString();});
    response.on("error",finish);response.on("end",()=>{try{const data=JSON.parse(body);if(!Array.isArray(data))throw new Error("Invalid target list");finish(null,data);}catch(err){finish(err);}});
  });
  request.on("timeout",()=>request.destroy(new Error("Inspector timeout")));request.on("error",finish);
});}
function choose(e,t,r){const o=e.filter(function(e){return"page"===e.type&&e.url===t&&/^[a-zA-Z0-9_-]+$/.test(e.id||"")});if(1!==o.length)throw new Error("Expected exactly one owned app target");const n=o[0],s=new URL(n.webSocketDebuggerUrl);if("ws:"!==s.protocol||!["127.0.0.1","localhost"].includes(s.hostname)||Number(s.port)!==r||s.username||s.password||s.search||s.hash||s.pathname!=="/devtools/page/"+n.id)throw new Error("Unexpected nonlocal inspector endpoint");return{id:n.id,ws:"ws://127.0.0.1:"+r+"/devtools/page/"+n.id}}class Session{constructor(e){this.ws=e,this.id=0,this.pending=new Map,this.closed=!1,this.onEvent=null,this.onClosed=null;const t=this;e.on("message",function(e){try{const r=JSON.parse(e.toString());if(r.id){const e=t.pending.get(r.id);if(!e)return;t.pending.delete(r.id),clearTimeout(e.timer),r.error?e.reject(new Error(r.error.message)):e.resolve(r.result)}else t.onEvent&&t.onEvent(r)}catch(e){t.close()}}),e.on("error",function(){t.close()}),e.on("close",function(){t.close()})}command(e,t){const r=this;return new Promise(function(o,n){if(r.closed||r.pending.size>=4)return void n(new Error("Session closed or busy"));const s=++r.id,i=setTimeout(function(){r.pending.delete(s);const failure=new Error("Inspector command timeout");if(e==="Page.getFrameTree"){failure.code="EPIC_HEALTH_TIMEOUT";n(failure)}else{n(failure);r.close()}},2500);r.pending.set(s,{timer:i,resolve:o,reject:n});try{r.ws.send(JSON.stringify({id:s,method:e,params:t||{}}),function(e){e&&r.close()})}catch(e){r.close()}})}async mainFrameUrl(){const e=await this.command("Page.getFrameTree");if(!e||!e.frameTree||!e.frameTree.frame||"string"!=typeof e.frameTree.frame.url)throw new Error("Inspector frame unavailable");return e.frameTree.frame.url}close(){if(!this.closed&&(this.closed=!0,this.pending.forEach(function(e){clearTimeout(e.timer),e.reject(new Error("Inspector closed"))}),this.pending.clear(),this.ws.readyState!==WebSocket.OPEN&&this.ws.readyState!==WebSocket.CONNECTING||this.ws.terminate(),this.onClosed)){const e=this.onClosed;this.onClosed=null,e()}}}async function prepare(e){
  if(typeof e.localUrl!=="string"||!e.localUrl.startsWith("file:///")||!e.localUrl.includes("#")||typeof e.script!=="string"||e.script.length>98304)throw new Error("Invalid trusted configuration");
  const signal=e.signal,target=choose(await list(e.port,signal),e.localUrl,e.port);
  if(signal&&signal.cancelled)throw new Error("Inspector preparation cancelled");
  const ws=await new Promise((resolve,reject)=>{
    const socket=new WebSocket(target.ws,{handshakeTimeout:2000,maxPayload:1048576,perMessageDeflate:false});
    let off=()=>{},done=false;
    function finish(err){if(done)return;done=true;off();err?reject(err):resolve(socket);}
    socket.once("open",()=>finish());socket.on("error",finish);socket.once("close",()=>finish(new Error("Inspector closed before open")));
    if(signal)off=signal.onCancel(()=>{socket.terminate();finish(new Error("Inspector handshake cancelled"));});
  });
  const session=new Session(ws);
  const off=signal?signal.onCancel(()=>session.close()):()=>{};
  try{
    if(signal&&signal.cancelled)throw new Error("Inspector preparation cancelled");
    const result=await session.command("Runtime.evaluate",{expression:"location.href",returnByValue:true});
    if(result.exceptionDetails||result.result.value!==e.localUrl)throw new Error("Owned app target changed before attach");
    await session.command("Page.enable");
    await session.command("Network.setUserAgentOverride",{userAgent:e.userAgent});
    const registration=await session.command("Page.addScriptToEvaluateOnNewDocument",{source:e.script});
    if(!registration.identifier||signal&&signal.cancelled)throw new Error("Early script registration failed or cancelled");
    return {session:session,identifier:registration.identifier,targetId:target.id};
  }catch(err){session.close();throw err;}finally{off();}
}
module.exports={list:list,choose:choose,prepare:prepare};