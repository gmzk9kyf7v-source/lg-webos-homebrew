'use strict';
const assert=require('assert'),make=require('./service/controller').makeController;
const appId='com.local.epicplus.tv.lite.compatservice.longplay',nonce='a'.repeat(32),sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;
function check(label,ok){console.log(ok?'PASS':'FAIL',label);if(ok)pass++;else fail++;}
function msg(sender,payload){return {sender:sender===undefined?appId:sender,payload:payload===undefined?{nonce}:payload,replies:[],respond:function(r){this.replies.push(r);}};}
function fakeSession(){return {closed:false,onClosed:null,onEvent:null,mainFrameUrl:()=>Promise.resolve('https://example.test/fixture'),close:function(){if(this.closed)return;this.closed=true;if(this.onClosed)this.onClosed();}};}
function fixture(extra){let created=0,completed=0,attached=0;const sess=fakeSession();let cfg={appId,port:9998,localUrl:'file:///apps/'+appId+'/index.html',portal:'https://example.test/fixture',script:'/* fixed test source */',userAgent:'test',prepareTimeoutMs:80,watchdogMs:500,createActivity:async()=>({id:++created}),completeActivity:()=>completed++,attach:async c=>{attached++;assert.strictEqual(c.localUrl,cfg.localUrl+'#'+nonce);return {session:sess,identifier:'1'};}};Object.assign(cfg,extra||{});return {ctl:make(cfg),sess,counts:()=>[created,completed,attached]};}
(async()=>{
 let f,m;
 f=fixture();m=msg('other.app');await f.ctl.prepare(m);check('wrong sender denied before any activity or connection',m.replies[0].returnValue===false&&f.counts().join(',')==='0,0,0');
 m=msg(appId,{nonce:'bad'});await f.ctl.prepare(m);check('malformed token denied',!m.replies[0].returnValue&&f.counts()[0]===0);
 m=msg(appId,{nonce,script:'unsafe arbitrary script'});await f.ctl.prepare(m);check('caller cannot provide source or other parameters',!m.replies[0].returnValue&&f.counts()[0]===0);
 m=msg();await f.ctl.prepare(m);check('ack only after activity and early injection ready',m.replies.length===1&&m.replies[0].prepared===true&&f.ctl.state().active&&f.counts().join(',')==='1,0,1');
 f.ctl.shutdown();
 f=fixture({readSystemUptime:()=>321});m=msg();await f.ctl.prepare(m);check('validated optional system uptime in owned reply',m.replies[0].systemUptime===321);f.ctl.shutdown();
 f=fixture({readSystemUptime:()=>{throw Error('not available')}});m=msg();await f.ctl.prepare(m);check('missing uptime does not prevent launch',m.replies[0].prepared===true&&!('systemUptime' in m.replies[0]));f.ctl.shutdown();
 f=fixture({readSystemUptime:()=>-1});m=msg();await f.ctl.prepare(m);check('invalid uptime is omitted',m.replies[0].prepared===true&&!('systemUptime' in m.replies[0]));f.ctl.shutdown();
 f=fixture();m=msg();await f.ctl.prepare(m);
 let duplicate=msg();await f.ctl.prepare(duplicate);check('single owned session, duplicate refused',!duplicate.replies[0].returnValue&&f.counts()[2]===1);
 f.sess.onEvent({method:'Page.frameNavigated',params:{frame:{url:'https://other.example/',parentId:'main'}}});check('foreign child-frame navigation does not close main session',!!f.ctl.state());
 f.sess.onEvent({method:'Page.frameNavigated',params:{frame:{url:'https://example.test/fixture?mode=1'}}});check('same-origin main navigation keeps session alive',!!f.ctl.state());
 let wrong=msg(appId,{nonce:'b'.repeat(32)});f.ctl.stop(wrong);check('wrong token cannot close session',!wrong.replies[0].returnValue&&!!f.ctl.state());
 let foreign=msg('other.app');f.ctl.stop(foreign);check('foreign app cannot close owned session',!foreign.replies[0].returnValue&&!!f.ctl.state());
 f.sess.onEvent({method:'Page.frameNavigated',params:{frame:{url:'https://other.example/'}}});check('foreign top-level navigation releases session and activity',!f.ctl.state()&&f.sess.closed&&f.counts()[1]===1);
 f.ctl.shutdown();check('cleanup idempotent',f.counts()[1]===1);
 f=fixture();m=msg();await f.ctl.prepare(m);f.sess.close();check('socket closure releases activity',!f.ctl.state()&&f.counts()[1]===1);
 f=fixture({createActivity:async()=>null});m=msg();await f.ctl.prepare(m);check('activity refusal prevents debugger attach',!m.replies[0].returnValue&&!f.ctl.state()&&f.counts()[2]===0);
 f=fixture({attach:async()=>{throw new Error('test unavailable')}});m=msg();await f.ctl.prepare(m);check('attach failure completes activity and rejects launch',!m.replies[0].returnValue&&!f.ctl.state()&&f.counts()[1]===1);
 let release;f=fixture({createActivity:()=>new Promise(r=>release=r),prepareTimeoutMs:15});m=msg();let pending=f.ctl.prepare(m);await sleep(35);check('activity timeout responds and releases state',m.replies.length===1&&!m.replies[0].returnValue&&!f.ctl.state());release({id:1});await pending;check('late activity result is completed once',f.counts()[1]===1&&m.replies.length===1);
 let resolveAttach;f=fixture({attach:()=>new Promise(r=>resolveAttach=r)});m=msg();pending=f.ctl.prepare(m);await sleep(10);f.ctl.stop(msg());check('stop during preparation returns cancelled and releases activity',m.replies.length===1&&!m.replies[0].returnValue&&!f.ctl.state()&&f.counts()[1]===1);resolveAttach({session:f.sess});await pending;check('late attach result is closed without reopening state',f.sess.closed&&!f.ctl.state());
 f=fixture({watchdogMs:10});f.sess.mainFrameUrl=()=>Promise.reject(new Error('lost'));await f.ctl.prepare(msg());await sleep(30);check('watchdog health check failure closes session and activity',!f.ctl.state()&&f.counts()[1]===1);
 let checks=0;const timeout=()=>Object.assign(new Error('health timeout'),{code:'EPIC_HEALTH_TIMEOUT'});
 f=fixture({watchdogMs:15,healthRetryMs:5});f.sess.mainFrameUrl=()=>++checks===1?Promise.reject(timeout()):Promise.resolve('https://example.test/fixture');await f.ctl.prepare(msg());await sleep(42);check('one transient health timeout rechecked on same session',f.ctl.state()&&checks>=2&&f.counts()[2]===1&&f.counts()[1]===0);f.ctl.shutdown();
 checks=0;f=fixture({watchdogMs:15,healthRetryMs:5});f.sess.mainFrameUrl=()=>{checks++;return Promise.reject(timeout())};await f.ctl.prepare(msg());await sleep(45);check('second health timeout closes with exactly one retry',!f.ctl.state()&&checks===2&&f.counts()[1]===1);
 checks=0;f=fixture({watchdogMs:15,healthRetryMs:40});f.sess.mainFrameUrl=()=>{checks++;return Promise.reject(timeout())};await f.ctl.prepare(msg());await sleep(23);f.sess.onEvent({method:'Page.frameNavigated',params:{frame:{url:'https://foreign.example/'}}});await sleep(50);check('foreign navigation terminates before health retry',!f.ctl.state()&&checks===1&&f.counts()[1]===1);
 checks=0;f=fixture({watchdogMs:15,healthRetryMs:5});f.sess.mainFrameUrl=()=>++checks===1?Promise.reject(timeout()):Promise.resolve('https://foreign.example/');await f.ctl.prepare(msg());await sleep(45);check('foreign URL on health retry closes session',!f.ctl.state()&&checks===2&&f.counts()[1]===1);
 f=fixture();m=msg(appId,{nonce,profile:'<arbitrary script>'});await f.ctl.prepare(m);check('invalid profile rejected',!m.replies[0].returnValue&&f.counts()[0]===0);
 let injected='';f=fixture({attach:async c=>{injected=c.script;return {session:fakeSession()};}});m=msg(appId,{nonce,profile:'compact'});await f.ctl.prepare(m);check('finite enumerated profile only appended to fixed source',m.replies[0].prepared===true&&injected.includes('__epicTVProfile008')&&injected.includes('"compact"')&&injected.endsWith('/* fixed test source */'));let badStop=msg(appId,{nonce,profile:'compact'});f.ctl.stop(badStop);check('stop remains nonce only',!badStop.replies[0].returnValue&&!!f.ctl.state());f.ctl.shutdown();
 f=fixture();for(const payload of [{nonce,resource:'<code>'},{nonce,resource:'lean',ram:2},{nonce,resource:null},{nonce,profile:'large',resource:'bad'}]){m=msg(appId,payload);await f.ctl.prepare(m);check('invalid resource data rejected',!m.replies[0].returnValue&&f.counts()[0]===0);}
 f=fixture({attach:async c=>{injected=c.script;return {session:fakeSession()};}});m=msg(appId,{nonce,profile:'large',resource:'lean'});await f.ctl.prepare(m);check('only fixed profile and resource enum embedded',m.replies[0].prepared===true&&injected.includes('__epicTVResource009')&&injected.includes('"lean"')&&injected.endsWith('/* fixed test source */'));f.ctl.stop(msg(appId,{nonce,resource:'lean'}));check('stop denies extra resource field',!!f.ctl.state());f.ctl.shutdown();
 f=fixture();await f.ctl.prepare(msg());let stop=msg();f.ctl.stop(stop);check('matching owner stop succeeds',stop.replies[0].returnValue&&!f.ctl.state()&&f.counts()[1]===1);
 // Cancellation must not free native preparation gate prematurely.
 let lateAttach;let nativeCalls=0;f=fixture({attach:()=>{nativeCalls++;return nativeCalls===1?new Promise(r=>lateAttach=r):Promise.resolve({session:fakeSession()});}});
 let first=msg(),second=msg(appId,{nonce:'b'.repeat(32)});let job=f.ctl.prepare(first);await sleep(10);f.ctl.stop(msg());await f.ctl.prepare(second);
 check('cancelled attach holds gate until actual settlement',nativeCalls===1&&!second.replies[0].returnValue&&second.replies[0].errorText==="Previous preparation is finishing"&&!f.ctl.state());
 lateAttach({session:f.sess});await job;let third=msg(appId,{nonce:'b'.repeat(32)});await f.ctl.prepare(third);
 check('gate releases after old session cleanup; retry prepares once',nativeCalls===2&&third.replies[0].prepared&&f.sess.closed);f.ctl.shutdown();
 let lateActivity;nativeCalls=0;f=fixture({prepareTimeoutMs:15,createActivity:()=>new Promise(r=>lateActivity=r),attach:()=>{nativeCalls++;return Promise.resolve({session:fakeSession()});}});
 first=msg();job=f.ctl.prepare(first);await sleep(30);second=msg(appId,{nonce:'b'.repeat(32)});await f.ctl.prepare(second);
 check('activity timeout also retains gate while native operation pending',nativeCalls===0&&second.replies[0].errorText==="Previous preparation is finishing");
 lateActivity({id:9});await job;check('late native activity cleaned only once',f.counts()[1]===1);
 f=fixture();await f.ctl.prepare(msg());check('prepared phase does not imply remote document ready',f.ctl.state().phase==='prepared');
 f.sess.onEvent({method:'Page.frameNavigated',params:{frame:{url:'https://example.test/fixture'}}});check('main document navigation phase tracked',f.ctl.state().phase==='document-navigation');
 f.sess.onEvent({method:'Page.domContentEventFired',params:{}});check('document ready phase tracked separately from motor readiness',f.ctl.state().phase==='document-ready');f.ctl.shutdown();
 f=fixture({script:'x'.repeat(98300)});m=msg(appId,{nonce,profile:'large'});await f.ctl.prepare(m);check('oversized combined source blocked before inspector attach',m.replies[0].returnValue===false&&f.counts()[2]===0&&f.counts()[1]===1);
 console.log('TOTAL',pass,'PASS',fail,'FAIL');if(fail)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
