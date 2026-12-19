"use strict";
// Explicit field allowlists. No arbitrary settings, web addresses, event URLs, cookies, or extension identifiers.
function klReportNumbers(value,keys){
  var out={};value=value||{};
  for(var k of keys)out[k]=Number.isFinite(value[k])?value[k]:null;
  return out;
}
function klBuildReport(m,now){
  var end=m.running?now:m.ended||now,summary=klSummary(m,m.eventBuckets,end),trend=klMemoryTrend(m,end),last=m.last,p=m.playback,q=m.qualitySummary;
  var report={format:"KhronLive-stability",formatVersion:1,appVersion:"0.6.0",exportedAt:new Date(now).toISOString(),
    sessionMinutes:Number.isFinite(m.started)?Math.max(0,Math.floor((end-m.started)/60000)):null,
    monitorRunning:m.running===true,
    coverage:"Solo muestras observadas; 24 h redondeadas a intervalos de cinco minutos. FPS estimados mediante diferencias de contadores. El tiempo de cambio de fuente no equivale al tiempo desde la selección del canal.",
    resources:klReportNumbers(summary,["samples","span","ramMin","ramMax","cpuMean","cpuMax","swapMax","pressure","liveSamples","playing","stalled","discards","stable","watch","recoveries","interruptions","frames","offline","resumed"]),
    memoryTrend:{state:["unknown","watch","ram-down","swap-up","normal"].includes(trend.state)?trend.state:"unknown",...klReportNumbers(trend,["ramDrop","swapRise"])},
    quality:klReportNumbers(q,["total","dropped","observedMs","intervals","dropPercent","fps","degradedReports","dropReports","starts","startMeanMs","startMaxMs","changes","changeMeanMs","changeMaxMs"]),
    latestResources:last?{...klReportNumbers(last,["mb","swapUsed","swapTotal","cpu","loaded"]),pressure:["normal","watch","low","critical","unknown"].includes(last.pressure)?last.pressure:"unknown"}:null,
    latestPlayback:p?{...klReportNumbers(p,["width","height","buffer","frames","dropped","playedMs","rtt","downlink"]),live:p.live===true,online:p.online===true,status:["playing","waiting","buffering","stalled","frame-watch","paused","seeking"].includes(p.status)?p.status:"unknown"}:null};
  return JSON.stringify(report,null,2)+"\n";
}
function klQualityText(s,p){
  if(!s)return "Sin datos de fluidez. Esperando directo confirmado.";
  var out=s.total>0?"Calidad observada · "+Math.round(s.observedMs/60000*10)/10+" min válidos · FPS presentados estimados (media): "+s.fps+" · perdidos: "+s.dropped+" / "+s.total+" ("+s.dropPercent+" %). ":"Sin fotogramas válidos observados todavía. ";
  if(p&&p.quality&&p.quality.ms>0){var q=p.quality;out+="Último lote: "+Math.round((q.total-q.dropped)*1000/q.ms*10)/10+" FPS estimados, "+Math.round(q.dropped/q.total*10000)/100+" % perdidos. ";}
  if(s.degradedReports)out+="Degradación observada en "+s.degradedReports+" informes; puede deberse al contenido o a la reproducción. ";
  else if(s.dropReports)out+="Pérdida elevada en "+s.dropReports+" informes. ";
  else if(s.total)out+="Sin avisos de pérdida elevada en los intervalos observados. ";
  if(s.starts)out+="Inicios observados: "+s.starts+" · media "+(s.startMeanMs/1000).toFixed(1)+" s · máx. "+(s.startMaxMs/1000).toFixed(1)+" s. ";
  if(s.changes)out+="Cambios de fuente observados: "+s.changes+" · media "+(s.changeMeanMs/1000).toFixed(1)+" s · máx. "+(s.changeMaxMs/1000).toFixed(1)+" s. ";
  if(!s.starts&&!s.changes)out+="No hay tiempos de inicio/cambio de fuente medibles.";
  return out;
}
// Keep focus only if the asynchronous action displaced it; never take it from another control.
function klRestoreFocus(doc,button,hadFocus){
  if(hadFocus&&button&&!button.disabled&&(doc.activeElement===button||!doc.activeElement||doc.activeElement===doc.body||doc.activeElement===doc.documentElement))button.focus();
}
