"use strict";
// Observed samples, not assumptions of continuous playback. Oldest five-minute bucket rounds the window.
function klSummary(mon,eventBuckets,end){
  var cut=Math.floor(end/MONITOR_BUCKET_MS)*MONITOR_BUCKET_MS-MONITOR_WINDOW_MS;
  var a=((mon&&mon.buckets)||[]).filter(b=>b.start>=cut&&b.start<=end&&b.last<=end).sort((a,b)=>a.start-b.start);
  var ev=(eventBuckets||[]).filter(b=>b.start>=cut&&b.start<=end);
  var sum=(k,list=a)=>list.reduce((n,b)=>n+(b[k]||0),0);
  var min=k=>{var v=a.map(b=>b[k]).filter(Number.isFinite);return v.length?Math.min(...v):null;};
  var max=k=>{var v=a.map(b=>b[k]).filter(Number.isFinite);return v.length?Math.max(...v):null;};
  var n=sum("cpuN");
  return {samples:sum("n"),span:a.length?Math.floor((a[a.length-1].last-a[0].first)/60000):0,ramMin:min("ramMin"),ramMax:max("ramMax"),
    cpuMean:n?Math.round(sum("cpuSum")/n):null,cpuMax:max("cpuMax"),swapMax:max("swapMax"),
    pressure:sum("pressure"),liveSamples:sum("live"),playing:sum("playing"),stalled:sum("stalled"),discards:sum("unloads"),
    stable:sum("stable"),watch:sum("watch"),recoveries:sum("recovery",ev),interruptions:sum("interruption",ev),frames:sum("frames",ev),offline:sum("offline",ev),resumed:sum("resumed",ev)};
}
// A conservative signal across two 15-minute windows separated by at least 30 minutes.
// Requires three adjacent, adequately sampled buckets at either end. No automatic cleanup.
function klMemoryTrend(mon,end) {
  var start=Math.floor(end/MONITOR_BUCKET_MS)*MONITOR_BUCKET_MS;
  var a=((mon&&mon.buckets)||[]).filter(b=>b.start>=start-3600000&&b.start<start&&b.ramN>=2).sort((a,b)=>a.start-b.start);
  if(a.length<6)return {state:"unknown"};
  var first=a.slice(0,3),last=a.slice(-3);
  var contiguous=x=>x[2].start-x[0].start===2*MONITOR_BUCKET_MS&&x[1].start-x[0].start===MONITOR_BUCKET_MS;
  if(!contiguous(first)||!contiguous(last)||last[0].start-first[0].start<1800000||start-last[2].start>600000)return {state:"unknown"};
  var mean=(arr,total,n)=>{var count=arr.reduce((v,b)=>v+(b[n]||0),0);return count?arr.reduce((v,b)=>v+(b[total]||0),0)/count:null;};
  var r0=mean(first,"ramSum","ramN"),r1=mean(last,"ramSum","ramN"),s0=mean(first,"swapSum","swapN"),s1=mean(last,"swapSum","swapN");
  var ramDrop=Math.round(r0-r1),swapRise=s0===null||s1===null?null:Math.round(s1-s0);
  var drop=ramDrop>=Math.max(64,r0*.20),rise=swapRise!==null&&swapRise>=32&&first.every(b=>b.swapN>=2)&&last.every(b=>b.swapN>=2);
  return {state:drop&&rise?"watch":drop?"ram-down":rise?"swap-up":"normal",ramDrop:ramDrop,swapRise:swapRise};
}
function klSummaryText(s){
  if(!s.samples)return "Resumen de 24 h: esperando muestras.";
  return "Últimas 24 h (intervalos de 5 min) · "+s.span+" min entre muestras · "+s.samples+" muestras. "+
    "RAM mínima: "+(s.ramMin??"—")+" MiB · CPU media/máx. de muestras: "+(s.cpuMean??"—")+"/"+(s.cpuMax??"—")+" % · swap máx.: "+(s.swapMax??"—")+" MiB. "+
    "Presión baja/crítica: "+s.pressure+" muestras · pestañas descargadas: "+s.discards+". "+
    "Directo: "+s.playing+" muestras avanzando de "+s.liveSamples+" observadas; "+s.stalled+" detenidas. "+
    "Interrupciones: "+s.interruptions+" · posibles congelaciones: "+s.frames+" · desconexiones detectadas: "+s.offline+" · recuperaciones autorizadas: "+s.recoveries+".";
}
function klMemoryTrendText(t){
  if(t.state==="unknown")return "Tendencia RAM/swap: esperando datos suficientes (hasta una hora).";
  var label={watch:"Descenso de RAM y aumento de swap", "ram-down":"Descenso de RAM disponible", "swap-up":"Aumento de swap ocupada",normal:"Sin tendencia importante detectada"}[t.state];
  return "Tendencia RAM/swap: "+label+". RAM "+(t.ramDrop>0?"−":"+")+Math.abs(t.ramDrop)+" MiB; swap "+(t.swapRise===null?"sin dato":(t.swapRise>=0?"+":"−")+Math.abs(t.swapRise)+" MiB")+". Orientativo; no implica una fuga ni activa reinicios.";
}
function klCoverageText(c){
  if(!c||c.lastSampleAgeMs===null)return "Cobertura: esperando muestras.";
  var out="Cobertura: última muestra hace "+Math.round(c.lastSampleAgeMs/1000)+" s respecto al final de la consulta. ";
  out+=c.gapCount?c.gapCount+" intervalos de más de 3 min entre muestras; mayor intervalo "+Math.round(c.gapMaxMs/60000*10)/10+" min. ":"No se observaron intervalos de más de 3 min entre muestras. ";
  if(c.partial)out+="El diagnóstico de huecos cubre solo el período posterior a la actualización del monitor. ";
  if(c.clockBack)out+="Se detectó un cambio hacia atrás del reloj. ";
  return out+"Los períodos sin datos no demuestran un corte de vídeo.";
}
