'use strict';
const fs=require('fs'),assert=require('assert'),path=require('path');
const app='com.local.epicplus.tv.lite.compatservice.longplay',nonce='a'.repeat(32);
const packed=path.join(__dirname,'packed'),source=fs.readFileSync(path.join(packed,'service/early-script.js'),'utf8'),make=require(path.join(packed,'service/controller')).makeController;
const buffer=fs.readFileSync(path.join(packed,'service/buffer-script.js'),'utf8');
assert.strictEqual(buffer,fs.readFileSync(path.join(packed,'app/webOSUserScripts/bufferScript.js'),'utf8'));assert(buffer.length<=98304);
assert.strictEqual(source,fs.readFileSync(path.join(packed,'app/webOSUserScripts/userScript.js'),'utf8'));
(async()=>{let maximum=0,count=0;
for(const profile of ['auto','compact','balanced','large'])for(const resource of ['lean','standard']){
let actual='',closed=false;
const ctl=make({appId:app,port:9998,localUrl:'file:///apps/'+app+'/index.html',portal:'https://example.test/',script:source,bufferScript:buffer,userAgent:'test',createActivity:async()=>({id:1}),completeActivity:()=>{},attach:async cfg=>{assert.equal(cfg.bufferScript,buffer);actual=cfg.script;return {session:{closed:false,close(){closed=true;this.closed=true;},mainFrameUrl:()=>Promise.resolve('https://example.test/')}}}});
let msg={sender:app,payload:profile==="auto"?{nonce,resource}:{nonce,profile,resource},respond(v){this.reply=v;}};await ctl.prepare(msg);assert(msg.reply.returnValue,JSON.stringify(msg.reply));assert(actual.endsWith(source));assert(actual.length<=98304);maximum=Math.max(maximum,actual.length);ctl.shutdown();assert(closed);count++;
}console.log('PASS',count,'configurations real packed script plus controller prefix:',maximum,'UTF-16 units, margin',98304-maximum);})().catch(e=>{console.error(e);process.exitCode=1;});
