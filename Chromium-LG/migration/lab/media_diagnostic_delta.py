"""LAB 0.1.16: bounded, explicit diagnostics for stalled active video.
No additional request, timer, codec override or media mutation during playback.
"""
from duration_delta import change


def vod(s):
    # Reuse the same URL/visibility policy as recovery, but never use this
    # function to authorize a reload. Early failures still use inspect().
    a=s.index('      function visible(el){')
    b=s.index('      if(!visible(v))',a)
    visibility=s[a:b].replace('      function visible','  function visible',1)
    s=s[:a]+s[b:]
    s=change(s,'  function inspect(v){',visibility+'''  function diagnosticSource(v){
    try{
      if(!v||v.tagName!=="VIDEO"||!v.isConnected||v.ownerDocument.visibilityState!=="visible"||
         v.srcObject||v.mediaKeys||v.duration===Infinity||!visible(v))return null;
      var frame=v.ownerDocument.defaultView.frameElement;
      if(frame&&!visible(frame))return null;
      var declared=declaredResource(v);
      if(!declared||v.currentSrc!==declared)return null;
      var url=new URL(declared);
      return ["http:","https:"].includes(url.protocol)&&!url.username&&!url.password&&!url.hash&&/\\.m3u8$/i.test(url.pathname)?url.href:null;
    }catch(e){return null;}
  }
  function inspect(v){''')
    # Collect structural evidence from the existing manifest pass only.
    s=change(s,'    var master=lines.some(','''    var details=diagnostic?{hlsVersion:0,maps:0,rangeSegments:0,imageSegments:0,discontinuities:0,hevc:false,avc:false,aac:false,audioRenditions:0,subtitleRenditions:0,maxTargetDuration:0}:null;
    if(details){
      for(var l of lines){
        var ver=/^#EXT-X-VERSION:([0-9]{1,3})$/.exec(l),target=/^#EXT-X-TARGETDURATION:([0-9]{1,6})$/.exec(l);
        if(ver)details.hlsVersion=Math.max(details.hlsVersion,+ver[1]);
        if(target)details.maxTargetDuration=Math.max(details.maxTargetDuration,+target[1]);
        if(l.startsWith("#EXT-X-MAP:"))details.maps++;
        if(l.startsWith("#EXT-X-BYTERANGE:"))details.rangeSegments++;
        if(l==="#EXT-X-DISCONTINUITY")details.discontinuities++;
        if(l.startsWith("#EXT-X-STREAM-INF:")||l.startsWith("#EXT-X-I-FRAME-STREAM-INF:")){
          var codec=attributes(l).get("CODECS")||"";
          for(var c of codec.replace(/^"|"$/g,"").split(",")){
            c=c.trim().toLowerCase();
            if(/^(hvc1|hev1)(\\.|$)/.test(c))details.hevc=true;
            if(/^(avc1|avc3)(\\.|$)/.test(c))details.avc=true;
            if(/^mp4a\\.40\\.2$/.test(c))details.aac=true;
          }
        }
        if(l.startsWith("#EXT-X-MEDIA:")){
          var type=attributes(l).get("TYPE");
          if(type==="AUDIO")details.audioRenditions++;
          if(type==="SUBTITLES")details.subtitleRenditions++;
        }
      }
    }
    var master=lines.some(''')
    s=change(s,'          previous=range===null?', '''          if(details&&/\\.image$/i.test(line.split(/[?#]/,1)[0]))details.imageSegments++;
          previous=range===null?''')
    s=change(s,'byteRanges:hasRanges};','byteRanges:hasRanges,details:details};')
    s=change(s,'return {kind:"master",refs:refs};','return {kind:"master",refs:refs,details:details};')
    s=change(s,'var ctrl=new AbortController()', 'var summary=null;\n    var ctrl=new AbortController()')
    s=change(s,'        if(diagnostic===true&&info.kind==="vod"){','''        if(diagnostic===true&&info.details){
          if(!summary)summary={...info.details};
          else for(var key of Object.keys(summary)){
            var value=info.details[key];
            summary[key]=typeof value==="boolean"?summary[key]||value:
              key==="hlsVersion"||key==="maxTargetDuration"?Math.max(summary[key],value):summary[key]+value;
          }
        }
        if(diagnostic===true&&info.kind==="vod"){''')
    s=change(s,'maxSegmentCount:maxSegments}', 'maxSegmentCount:maxSegments,details:summary}')
    s=change(s,'return {source,inspect,rangeError,verify,retry,isCurrent};','return {source,inspect,rangeError,verify,retry,isCurrent,diagnosticSource};')
    return s


def bridge(s):
    s=change(s,'nextVideoId=0,retryCandidate=null,retryBusy=false','nextVideoId=0,retryCandidate=null,diagnosticCandidate=null,retryBusy=false')
    s=change(s,'var candidate=retryCandidate;retryCandidate=null;', '''var readOnly=msg.diagnoseOnly===true&&diagnosticCandidate&&msg.ticket===diagnosticCandidate.ticket;
      var candidate=readOnly?diagnosticCandidate:retryCandidate;retryCandidate=null;diagnosticCandidate=null;''')
    s=change(s,'          canRetry(video,candidate.src,scan));','''          (readOnly?navigator.onLine!==false&&document.visibilityState==="visible"&&
            scan.videos.includes(video)&&KLVodRetry.diagnosticSource(video)===candidate.src:
            canRetry(video,candidate.src,scan)));''')
    s=change(s,'maxSegmentCount:verified.maxSegmentCount}', 'maxSegmentCount:verified.maxSegmentCount,details:verified.details}')
    s=change(s,'    retryCandidate=null;\n    var scan=', '    retryCandidate=null;diagnosticCandidate=null;\n    var scan=')
    s=change(s,'    if(!videoIds.has(v))videoIds.set(v,++nextVideoId);','''    var identity=videoIds.get(v),source=v.currentSrc||v.src||"";
    if(!identity||identity.source!==source){identity={source:source,id:++nextVideoId};videoIds.set(v,identity);}''')
    s=change(s,'    var trackCount=null;', '''    // Separate one-shot read-only ticket for a visible, direct HLS video
    // without an HTML5 error (including a black screen with Play still active).
    var diagnosticTicket=null,checkSource=!ticket&&!retryBusy&&KLVodRetry.diagnosticSource(v);
    if(checkSource){
      scan=scan||scanMedia();
      if(scan.videos.filter(x=>KLVodRetry.diagnosticSource(x)).length===1&&typeof WeakRef==="function"){
        diagnosticTicket=retryTicket();if(diagnosticTicket)diagnosticCandidate={video:new WeakRef(v),src:checkSource,ticket:diagnosticTicket,at:Date.now()};
      }
    }
    // These are claims by the browser or TV Tools, not proof of decoding.
    var hevcFile=null,hevcMse=null,sourceKind="unknown";
    try{var type='video/mp4; codecs="hvc1.1.6.L93.90"';
      if(typeof v.canPlayType==="function")hevcFile=["maybe","probably"].includes(v.canPlayType(type));
      if(typeof MediaSource!=="undefined"&&typeof MediaSource.isTypeSupported==="function")hevcMse=MediaSource.isTypeSupported(type)===true;
      if(v.srcObject)sourceKind="stream";else if(source.startsWith("blob:"))sourceKind="blob";
      else if(/\\.m3u8(?:[?#]|$)/i.test(source))sourceKind="hls";
      else if(/^https?:/i.test(source))sourceKind="http";
    }catch(e){}
    var trackCount=null;''')
    s=change(s,'reply({videoId:videoIds.get(v),', 'reply({videoId:identity.id,diagnosticTicket:diagnosticTicket,sourceKind:sourceKind,hevcFile:hevcFile,hevcMse:hevcMse,policyH264:current?current.h264Only===true:null,hardware:current?current.hardware===true:null,')
    return s


def diagnostics(s):
    s=change(s,'ticket:pending.ticket,...(diagnoseOnly?', 'ticket:diagnoseOnly?pending.diagnosticTicket||pending.ticket:pending.ticket,...(diagnoseOnly?')
    s=change(s,'      out.textContent=valid?', '''      var d=r&&r.details;
      var counts=["hlsVersion","maps","rangeSegments","imageSegments","discontinuities","audioRenditions","subtitleRenditions","maxTargetDuration"];
      if(valid&&d&&counts.every(k=>Number.isSafeInteger(d[k])&&d[k]>=0&&d[k]<=1000000)&&["hevc","avc","aac"].every(k=>typeof d[k]==="boolean")){
        extra+=" · HLS: "+(d.hlsVersion||"sin versión declarada")+" · MAP: "+d.maps+" · Rangos de segmentos: "+d.rangeSegments+" · Extensión .image: "+d.imageSegments+" · Discontinuidades: "+d.discontinuities+" · Audio/subtítulos declarados: "+d.audioRenditions+"/"+d.subtitleRenditions+" · Duración objetivo máxima: "+d.maxTargetDuration+" s";
        extra+=" · Códecs anunciados: "+([d.hevc?"HEVC":null,d.avc?"H.264":null,d.aac?"AAC-LC":null].filter(Boolean).join(", ")||"sin identificar");
      }
      out.textContent=valid?''')
    s=change(s,'    var state = "Estado no confirmado";', '    var state = "Estado no confirmado",frames="";')
    s=change(s,'        v=n;', '''        if(Number.isSafeInteger(v.total)&&Number.isSafeInteger(n.total)&&n.total>=v.total){
          frames=" · Incremento del contador HTML5: "+(n.total-v.total)+" en 1,5 s (no confirma presentación NDL)";
        }
        v=n;''')
    s=change(s,'    if(v&&typeof v.corsTicket==="string"&&tabs.length){klCorsPending={tabId:tabs[0].id,ticket:v.corsTicket};klCorsTrial.hidden=false;}','''    if(v&&tabs.length&&(typeof v.corsTicket==="string"||typeof v.diagnosticTicket==="string")){
      klCorsPending={tabId:tabs[0].id,ticket:v.corsTicket,diagnosticTicket:v.diagnosticTicket};klCorsTrial.hidden=false;
      klCorsRetry.hidden=typeof v.corsTicket!=="string";
    }
    var path=v?" · Fuente: "+({hls:"HLS directa",blob:"blob/MSE posible",stream:"MediaStream",http:"HTTP(S)",unknown:"sin identificar"}[v.sourceKind]||"sin identificar")+" · HEVC archivo/MSE: "+[v.hevcFile,v.hevcMse].map(x=>x===true?"sí":x===false?"no":"?").join("/")+" (capacidad anunciada, no prueba de hardware)"+(typeof v.policyH264==="boolean"?" · Política H.264 exclusiva: "+(v.policyH264?"sí":"no"):"")+(typeof v.hardware==="boolean"?" · Hardware informado: "+(v.hardware?"sí":"no"):""):"";''')
    s=change(s,'+detail+audio+autoText','+detail+audio+autoText+frames+path')
    # Reject direct calls to the test/reload action when only a diagnostic ticket exists.
    s=change(s,'  if(!pending)return;', '  if(!pending||(!diagnoseOnly&&typeof pending.ticket!=="string"))return;')
    return s


def page(s):
    # XHR often exposes a large .m3u8 as ArrayBuffer. Media playlists are
    # never rewritten: a TARGETDURATION tag is already a fail-open condition
    # for filterHls. Avoid allocating the full decoded string in this case.
    s=change(s,'          var s = new TextDecoder("utf-8",{fatal:true}).decode(buf), g = filterManifest(s);', '''          var prefix;
          try{prefix=new TextDecoder("utf-8",{fatal:true}).decode(new Uint8Array(buf,0,Math.min(8192,buf.byteLength)),{stream:true});}catch(e){return;}
          if(/^\\s*#EXTM3U\\r?\\n/.test(prefix)&&/(?:^|\\n)#EXT-X-TARGETDURATION:[0-9]+\\r?\\n/.test(prefix))return;
          var s = new TextDecoder("utf-8",{fatal:true}).decode(buf), g = filterManifest(s);''')
    return s
