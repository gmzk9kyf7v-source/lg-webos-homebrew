const assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),path=require("path");
let full=false,classes=new Set(),listeners={};
const doc={visibilityState:"visible",fullscreenElement:null,documentElement:{classList:{toggle(n,on){if(on)classes.add(n);else classes.delete(n)}}},querySelectorAll(){return []},addEventListener(n,f){listeners[n]=f}};
const win={innerWidth:1920,innerHeight:950,addEventListener(n,f){listeners[n]=f}};win.top=win;
const ctx=vm.createContext({document:doc,window:win,screen:{width:1920,height:1080},chrome:{runtime:{sendMessage:async()=>({fullscreen:full})}},setTimeout,clearTimeout,Date});
vm.runInContext(fs.readFileSync(path.join(__dirname,"../overlay/ext/tvtools/live-policy.js"),"utf8"),ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,"../overlay/ext/tvtools/quality.js"),"utf8"),ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,"../overlay/ext/tvtools/live-view.js"),"utf8"),ctx);
function cfg(immersive,dark=false){ctx.KLView.configure({immersive,pageDark:dark,autoRecovery:false,autoMonitor:false})}
const wait=()=>new Promise(r=>setImmediate(r));
(async()=>{
 cfg(true);await wait();assert.equal(classes.size,0);
 full=true;cfg(true);await wait();assert(classes.has("kl-immersive-030"));const css=fs.readFileSync(path.join(__dirname,"../overlay/ext/tvtools/live-view.css"),"utf8");assert.match(css,/scrollbar-width:\s*none/);assert(!/overflow:\s*hidden/.test(css));
 full=false;cfg(true);await wait();assert.equal(classes.size,0);
 doc.fullscreenElement={};cfg(true);await wait();assert(classes.has("kl-immersive-030"));
 cfg(false);await wait();assert.equal(classes.size,0);
 cfg(false,true);await wait();assert(classes.has("kl-dark-030"));
 cfg(false,false);await wait();assert.equal(classes.size,0);
 console.log("PASS immersive fullscreen exit, scrolling preserved, dark reversible");
})().catch(err=>{console.error(err);process.exit(1)});
