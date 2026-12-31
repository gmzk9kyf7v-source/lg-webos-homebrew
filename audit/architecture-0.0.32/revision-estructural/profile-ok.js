'use strict';
// Attribution only: traced results never enter the uninstrumented acceptance gate.
const fs=require('fs'),path=require('path'),assert=require('assert'),zlib=require('zlib'),{Browser}=require('../lite-compat-lab/harness'),{fixture,flags}=require('./fixture-base');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const service=v=>v==='C04'?path.join(__dirname,'../root-c04/packed/service'):v==='C01R'?path.join(__dirname,'../root-structure-final/packed/service'):path.join(__dirname,'../root-audit/032/data/usr/palm/services/com.local.epicplus.tv.lite.compatservice.longplay.bridge');
const v=process.argv[2]||'032',run=process.env.RUN_ID||'one';
const prep=`(()=>{let a=null,seq=0;window.armOK=section=>{a={id:++seq,section,down:null,click:null,raf:null};return a.id};window.readOK=()=>a;window.addEventListener('keydown',e=>{if(a&&a.down===null&&e.isTrusted&&e.key==='Enter'){a.down=performance.now();performance.mark('audit-ok-down-'+a.id+'-'+a.section);for(let i=0;i<8;i++){let x=gridPelis.children[(i+a.id)%gridPelis.children.length];x.classList.toggle('stress-change');x.querySelector('.pn-n').textContent='Prueba '+a.id+' '+i;}}},true);window.addEventListener('click',e=>{if(a&&a.down!==null&&a.click===null){let x=a;x.click=performance.now();performance.mark('audit-ok-click-'+x.id+'-'+x.section);requestAnimationFrame(()=>{x.raf=performance.now();performance.mark('audit-ok-raf-'+x.id+'-'+x.section)})}},true)})();`;
(async()=>{let b=new Browser('profile-ok-'+v+'-'+run+'-'+Date.now(),flags);try{
 const t=await b.tab({source:prep+'\n'+fs.readFileSync(path.join(service(v),'buffer-script.js'),'utf8')+'\n'+fs.readFileSync(path.join(service(v),'early-script.js'),'utf8'),fixture});
 await t.nav('https://epictvparaiphone.top/iphone/');await sleep(800);await t.cmd('Emulation.setCPUThrottlingRate',{rate:2});await t.ev("go('pelis');for(let i=0;i<180;i++)gridPelis.appendChild(make(30000+i));");await sleep(900);
 await t.cmd('Profiler.enable');await t.cmd('Profiler.setSamplingInterval',{interval:1000});await t.cmd('Profiler.start');
 let trace=[],done=false;b.listeners.push(m=>{if(m.method==='Tracing.dataCollected')trace.push(...m.params.value);if(m.method==='Tracing.tracingComplete')done=true;});
 await b.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing,v8,disabled-by-default-devtools.timeline,disabled-by-default-v8.gc',options:'record-as-much-as-possible',transferMode:'ReportEvents'});
 let rows=[];
 for(let k=0;k<12;k++)for(const section of ['pelis','buscar']){
   await t.ev(`go('${section}');document.querySelector('${section==='pelis'?'#pelisTodas':'#buscarPelis'} .pn-carta').focus()`);await sleep(60);
   let before=await t.ev('clicks.length');let id=await t.ev(`armOK('${section}')`);
   await t.cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13});await t.cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13});
   let r;for(let i=0;i<40;i++){r=await t.ev('readOK()');if(r.raf!==null)break;await sleep(10)}assert.equal(r.id,id);assert(r.click!==null&&r.raf!==null);assert.equal(await t.ev('clicks.length'),before+1);rows.push(r);await sleep(60);
 }
 await b.send('Tracing.end');for(let i=0;i<100&&!done;i++)await sleep(40);assert(done,'trace incomplete');const profile=(await t.cmd('Profiler.stop')).profile;assert(!t.errors.length,JSON.stringify(t.errors));
 const dest=path.join(__dirname,'logs','oktrace-'+v+'-'+run);fs.writeFileSync(dest+'.json',JSON.stringify({v,run,rows,errors:t.errors,traceEvents:trace.length,profileSamples:profile.samples.length}));fs.writeFileSync(dest+'.trace.json.gz',zlib.gzipSync(JSON.stringify({traceEvents:trace})));fs.writeFileSync(dest+'.cpuprofile.gz',zlib.gzipSync(JSON.stringify(profile)));console.log(v,'PASS',rows.length,'exact OK activations, trace events',trace.length,'samples',profile.samples.length,'max click',Math.max(...rows.map(r=>r.click-r.down)).toFixed(3));
 }finally{b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
