'use strict';
// Experimental local-only helper. This is not a generic proxy or remote debugger.
// Config is compiled from trusted app constants; no URLs/scripts are accepted from users or LS2 callers.
const http = require('http'), WebSocket = require('ws'), URL = require('url').URL;
function list(port) {
  return new Promise(function(resolve,reject){
    const req=http.get({hostname:'127.0.0.1',port:port,path:'/json/list',timeout:2000,headers:{Host:'127.0.0.1:'+port}},function(res){
      if(res.statusCode!==200){res.resume();reject(new Error('Inspector unavailable'));return;}
      let body='',size=0;res.on('data',function(chunk){size+=chunk.length;if(size>131072)req.destroy(new Error('Target listing too large'));else body+=chunk.toString();});
      res.on('error',reject);res.on('end',function(){try{const value=JSON.parse(body);if(!Array.isArray(value))throw new Error('Invalid target list');resolve(value);}catch(e){reject(e);}});
    });req.on('timeout',function(){req.destroy(new Error('Inspector timeout'));});req.on('error',reject);
  });
}
function choose(targets,localUrl,port){
  const matching=targets.filter(function(t){return t.type==='page' && t.url===localUrl && /^[a-zA-Z0-9_-]+$/.test(t.id||'');});
  if(matching.length!==1)throw new Error('Expected exactly one owned app target');
  const target=matching[0], address=new URL(target.webSocketDebuggerUrl);
  if(address.protocol!=='ws:'||!['127.0.0.1','localhost'].includes(address.hostname)||Number(address.port)!==port||address.username||address.password||address.search||address.hash||address.pathname!=='/devtools/page/'+target.id)throw new Error('Unexpected nonlocal inspector endpoint');
  return {id:target.id,ws:'ws://127.0.0.1:'+port+'/devtools/page/'+target.id};
}
class Session {
  constructor(ws){this.ws=ws;this.id=0;this.pending=new Map();this.closed=false;this.onEvent=null;this.onClosed=null;const self=this;
    ws.on('message',function(buf){try{const m=JSON.parse(buf.toString());if(m.id){const p=self.pending.get(m.id);if(!p)return;self.pending.delete(m.id);clearTimeout(p.timer);if(m.error)p.reject(new Error(m.error.message));else p.resolve(m.result);}else if(self.onEvent)self.onEvent(m);}catch(e){self.close();}});
    ws.on('error',function(){self.close();});ws.on('close',function(){self.close();});
  }
  command(method,params){const self=this;return new Promise(function(resolve,reject){if(self.closed||self.pending.size>=4){reject(new Error('Session closed or busy'));return;}const id=++self.id;const timer=setTimeout(function(){self.pending.delete(id);reject(new Error('Inspector command timeout'));self.close();},2500);self.pending.set(id,{timer:timer,resolve:resolve,reject:reject});try{self.ws.send(JSON.stringify({id:id,method:method,params:params||{}}),function(e){if(e)self.close();});}catch(e){self.close();}});}
  // A CDP health check avoids reliance on legacy inspector WebSocket pong support.
  async mainFrameUrl(){const r=await this.command('Page.getFrameTree');if(!r||!r.frameTree||!r.frameTree.frame||typeof r.frameTree.frame.url!=='string')throw new Error('Inspector frame unavailable');return r.frameTree.frame.url;}
  close(){if(this.closed)return;this.closed=true;this.pending.forEach(function(p){clearTimeout(p.timer);p.reject(new Error('Inspector closed'));});this.pending.clear();if(this.ws.readyState===WebSocket.OPEN||this.ws.readyState===WebSocket.CONNECTING)this.ws.terminate();if(this.onClosed){const notify=this.onClosed;this.onClosed=null;notify();}}
}
async function prepare(config){
  if(typeof config.localUrl!=='string'||!config.localUrl.startsWith('file:///')||!config.localUrl.includes('#')||typeof config.script!=='string'||config.script.length>65536)throw new Error('Invalid trusted configuration');
  const target=choose(await list(config.port),config.localUrl,config.port);
  const ws=await new Promise(function(resolve,reject){const socket=new WebSocket(target.ws,{handshakeTimeout:2000,maxPayload:1048576,perMessageDeflate:false});socket.once('open',function(){resolve(socket);});socket.once('error',reject);});
  const s=new Session(ws);
  try{
    const found=await s.command('Runtime.evaluate',{expression:'location.href',returnByValue:true});
    if(found.exceptionDetails||found.result.value!==config.localUrl)throw new Error('Owned app target changed before attach');
    await s.command('Page.enable'); // Network.enable would stream every request/response/chunk, unnecessary for UA override.
    await s.command('Network.setUserAgentOverride',{userAgent:config.userAgent});
    const registered=await s.command('Page.addScriptToEvaluateOnNewDocument',{source:config.script});
    if(!registered.identifier)throw new Error('Early script registration failed');
    return {session:s,identifier:registered.identifier,targetId:target.id};
  }catch(e){s.close();throw e;}
}
module.exports={list:list,choose:choose,prepare:prepare};
