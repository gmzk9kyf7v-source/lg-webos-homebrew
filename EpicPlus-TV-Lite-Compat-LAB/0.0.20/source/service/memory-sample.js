"use strict";
// Optional aggregate system sample, no root, no process inspection and no tuning.
// A short single read is attempted only at the trusted local preparation boundary.
function parse(text, now) {
  if(typeof text!=="string"||text.length>32768||!Number.isFinite(now)||now<=0)return null;
  const fields=Object.create(null),wanted=["MemTotal","MemAvailable","SwapTotal","SwapFree"];
  for(const line of text.split(/\r?\n/)){
    const m=/^(MemTotal|MemAvailable|SwapTotal|SwapFree):\s+([0-9]+)\s+kB\s*$/.exec(line);
    if(!m)continue;
    if(Object.prototype.hasOwnProperty.call(fields,m[1]))return null;
    const n=Number(m[2]);if(!Number.isSafeInteger(n)||n<0||n>1099511627776)return null;
    fields[m[1]]=n;
  }
  const t=fields.MemTotal,a=fields.MemAvailable,st=fields.SwapTotal,sf=fields.SwapFree;
  const ram=Number.isFinite(t)&&t>0&&Number.isFinite(a)&&a<=t;
  const swap=Number.isFinite(st)&&Number.isFinite(sf)&&sf<=st;
  if(!ram&&!swap)return null;
  return {sampledAt:now,ramTotalKiB:ram?t:null,ramAvailableKiB:ram?a:null,swapTotalKiB:swap?st:null,swapUsedKiB:swap?st-sf:null};
}
function valid(s,now) {
  if(!s||!Number.isFinite(s.sampledAt)||s.sampledAt<=0||s.sampledAt>now||now-s.sampledAt>20000)return null;
  const good=n=>Number.isSafeInteger(n)&&n>=0&&n<=1099511627776;
  const ram=good(s.ramTotalKiB)&&s.ramTotalKiB>0&&good(s.ramAvailableKiB)&&s.ramAvailableKiB<=s.ramTotalKiB;
  const swap=good(s.swapTotalKiB)&&good(s.swapUsedKiB)&&s.swapUsedKiB<=s.swapTotalKiB;
  if(!ram&&!swap)return null;
  return {sampledAt:s.sampledAt,ramTotalKiB:ram?s.ramTotalKiB:null,ramAvailableKiB:ram?s.ramAvailableKiB:null,swapTotalKiB:swap?s.swapTotalKiB:null,swapUsedKiB:swap?s.swapUsedKiB:null};
}
function read(fs,now,timeout){
  return new Promise(function(resolve){
    let done=false;const timer=setTimeout(()=>finish(null),timeout||120);
    function finish(v){if(done)return;done=true;clearTimeout(timer);resolve(v);}
    try{fs.readFile("/proc/meminfo","utf8",(err,data)=>{if(!done)finish(err?null:parse(data,now()));});}catch(e){finish(null);}
  });
}
module.exports={parse,valid,read};
