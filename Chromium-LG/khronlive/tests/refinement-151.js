"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const base=path.join(__dirname,"../overlay/ext/tvtools"),read=f=>fs.readFileSync(path.join(base,f),"utf8");
(async()=>{
  let t=Date.now(),ctx=vm.createContext({Date:class extends Date{static now(){return t}}});
  vm.runInContext(read("memory.js"),ctx);
  const m={sampledAt:t,availMB:40,totalMB:1838,swapTotalMB:599,swapFreeMB:0};
  assert.equal(ctx.readLiveMemory(m).mb,40);
  assert.equal(ctx.readLiveMemory({...m,availMB:0}).mb,0);
  assert.equal(ctx.liveMemoryState(0).state,"critical");
  assert.equal(ctx.readLiveMemory({...m,availMB:-1}).mb,null);
  assert.equal(ctx.liveMemoryState(null).state,"unknown");
  t+=20001;
  assert.equal(ctx.readLiveMemory(m).mb,null);assert.equal(ctx.readLiveMemory(m).swapUsedMB,null);
  assert.equal(ctx.readLiveMemory({...m,sampledAt:t+100}).mb,null);
  assert.equal(ctx.readLiveMemory({...m,sampledAt:undefined}).mb,null);
  assert.equal(ctx.liveMemoryState(ctx.readLiveMemory(m).mb).state,"unknown");
  let writes=0;class Element{constructor(){this.children=[];this.dataset={};this.classList={add(){}}}appendChild(e){this.children.push(e)}setAttribute(){}addEventListener(n,f){this[n]=f}querySelector(){return null}}
  ctx=vm.createContext({document:{createElement:()=>new Element()},chrome:{runtime:{sendMessage:async msg=>{writes++;return {ok:true,settings:ctx.tvApplyChange(state.settings,msg.change)}}}}});
  for(const f of ["settings.js","ui.js"])vm.runInContext(read(f),ctx);
  const state={settings:{...ctx.TV_DEFAULTS},hardware:true,hwH264:false,lowMem:false},root=new Element();
  ctx.tvRender(root,state,{});
  function find(e,group,value){if(e.dataset.group===group&&e.dataset.value===value)return e;for(const c of e.children){let b=find(c,group,value);if(b)return b}}
  find(root,"maxBitrate","8").click();
  assert.equal(writes,0);assert.equal(state.settings.profile,"live");
  assert(ctx.tvEffective(state.settings,true,"example.test",false,false).autoRecovery);
  await find(root,"maxBitrate","5").click();assert.equal(writes,1);assert.equal(state.settings.profile,"custom");
  let cancelled=0,readCount=0,timeoutFn=null,timers=0;
  let res={status:200,url:"https://example.test/slow.m3u8",headers:new Headers({"content-type":"application/vnd.apple.mpegurl"}),clone:()=>({body:{getReader:()=>({read:()=>{readCount++;return new Promise(()=>{})},cancel:()=>{cancelled++;return new Promise(()=>{})}})}})};
  class Navigator{get userAgent(){return "native desktop"}get appVersion(){return "native version"}get userAgentData(){return {mobile:false}}}
  const native=Object.getOwnPropertyDescriptor(Navigator.prototype,"userAgent").get;
  ctx={console,Navigator,navigator:new Navigator(),Response,Headers,TextDecoder,TextEncoder,setTimeout(fn,ms){assert.equal(ms,1500);timeoutFn=fn;timers++;return timers},clearTimeout(){timeoutFn=null},CustomEvent:class{constructor(type,o){this.type=type;this.detail=o?.detail}},location:{hostname:"example.test",pathname:"/"},performance:{getEntriesByType:()=>[]},localStorage:{getItem:()=>JSON.stringify({ua:null})},document:{listeners:{},addEventListener(n,f){this.listeners[n]=f},dispatchEvent(e){this.listeners[e.type]?.(e)}},fetch:async()=>res,addEventListener(){}};
  ctx.window=ctx;ctx.top=ctx;vm.createContext(ctx);vm.runInContext(read("page.js"),ctx);
  function config(ua){ctx.document.dispatchEvent(new ctx.CustomEvent("tvtools-config",{detail:JSON.stringify({ua})}))}
  assert.equal(ctx.navigator.userAgent,"native desktop");config("mobile test");assert.equal(ctx.navigator.userAgent,"mobile test");assert.equal(ctx.navigator.userAgentData,undefined);
  config(null);assert.equal(ctx.navigator.userAgent,"native desktop");assert.equal(Object.getOwnPropertyDescriptor(Navigator.prototype,"userAgent").get,native);
  const p=ctx.fetch();await new Promise(r=>setImmediate(r));assert.equal(readCount,1);timeoutFn();assert.equal(await p,res);assert.equal(cancelled,1);
  res={...res,status:206};assert.equal(await ctx.fetch(),res);assert.equal(timers,1);
  res={...res,status:200,url:"https://example.test/segment.ts",headers:new Headers({"content-type":"video/mp2t"})};assert.equal(await ctx.fetch(),res);assert.equal(timers,1);
  console.log("PASS: stale/future RAM ignored, profile no-op, UA restore/sync, timed manifest clone only, 206 and segments untouched");
})().catch(e=>{console.error(e);process.exit(1)});
