"use strict";
function klSummary(samples,events,end){
  var cut=end-8*3600000, a=(samples||[]).filter(s=>Number.isFinite(s.at)&&s.at>=cut&&s.at<=end).sort((a,b)=>a.at-b.at);
  var ram=a.map(s=>s.mb).filter(Number.isFinite),cpu=a.map(s=>s.cpu).filter(Number.isFinite),swap=a.map(s=>s.swapUsed).filter(Number.isFinite);
  var p=a.filter(s=>s.live&&s.playback);
  var ev=(events||[]).filter(e=>e.at>=cut&&e.at<=end);
  return {samples:a.length,span:a.length>1?Math.floor((a[a.length-1].at-a[0].at)/60000):0,ramMin:ram.length?Math.min(...ram):null,
    cpuMean:cpu.length?Math.round(cpu.reduce((n,x)=>n+x,0)/cpu.length):null,cpuMax:cpu.length?Math.max(...cpu):null,swapMax:swap.length?Math.max(...swap):null,
    pressure:a.filter(s=>["low","critical"].includes(s.pressure)).length,liveSamples:p.length,playing:p.filter(s=>s.playback==="playing").length,stalled:p.filter(s=>s.playback==="stalled").length,
    discards:a.reduce((n,s)=>n+(s.unloads||0),0),recoveries:ev.filter(e=>e.kind==="recovery").length,eventsLimited:(events||[]).length>=32};
}
function klSummaryText(s){
  if(!s.samples)return "Resumen de 8 h: esperando muestras.";
  return "Últimas 8 h · "+s.span+" min entre muestras · "+s.samples+" muestras. "+
    "RAM mínima: "+(s.ramMin??"—")+" MiB · CPU media/máx.: "+(s.cpuMean??"—")+"/"+(s.cpuMax??"—")+" % · swap máx.: "+(s.swapMax??"—")+" MiB. "+
    "Presión baja/crítica: "+s.pressure+" muestras · pestañas descargadas: "+s.discards+". "+
    "Directo: "+s.playing+" muestras avanzando de "+s.liveSamples+" observadas; "+s.stalled+" detenidas. "+
    "Recuperaciones autorizadas en eventos conservados: "+s.recoveries+(s.eventsLimited?" (historial de eventos acotado).":".");
}
