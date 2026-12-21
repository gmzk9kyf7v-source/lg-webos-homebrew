"""Optional bounded metadata from the already-read VOD playlists; no extra I/O."""
def change(s,a,b):
    assert s.count(a)==1,(a[:120],s.count(a))
    return s.replace(a,b,1)

def vod(s):
    s=change(s,'function classify(text){','function classify(text,diagnostic){')
    s=change(s,'var pending=false,segments=0,endListSeen=false;','var pending=false,segments=0,endListSeen=false,duration=0;')
    s=change(s,'          pending=true;\n        }else if(!line.startsWith("#")){','''          if(diagnostic)duration+=Number(line.slice(8,line.indexOf(",")));
          pending=true;
        }else if(!line.startsWith("#")){''')
    s=change(s,'return {kind:"vod",byteRanges:','return {kind:"vod",...(diagnostic?{durationSeconds:Number.isSafeInteger(Math.round(duration))?Math.round(duration):null,segmentCount:segments}:{}),byteRanges:')
    s=change(s,'async function verify(src,external,automatic){','async function verify(src,external,automatic,diagnostic=false){')
    s=change(s,'var fileLimit=automatic===true?AUTO_MAX_FILE:MAX_FILE,maxBytes=0,byteRanges=false;','var fileLimit=automatic===true?AUTO_MAX_FILE:MAX_FILE,maxBytes=0,byteRanges=false,maxDuration=0,maxSegments=0,durationKnown=true;')
    s=change(s,'var info=classify(out+decoder.decode());','''var info=classify(out+decoder.decode(),diagnostic===true);
        if(diagnostic===true&&info.kind==="vod"){
          maxSegments=Math.max(maxSegments,info.segmentCount);
          if(info.durationSeconds===null)durationKnown=false;
          else maxDuration=Math.max(maxDuration,info.durationSeconds);
        }''')
    s=change(s,'totalManifestBytes:total,byteRanges:byteRanges};','totalManifestBytes:total,byteRanges:byteRanges,...(diagnostic===true?{maxDurationSeconds:durationKnown?maxDuration:null,maxSegmentCount:maxSegments}:{})};')
    return s

def bridge(s):
    s=change(s,'KLVodRetry.verify(candidate.src,controller.signal);','KLVodRetry.verify(candidate.src,controller.signal,false,msg.diagnoseOnly===true);')
    return change(s,'byteRanges:verified.byteRanges});return;','byteRanges:verified.byteRanges,maxDurationSeconds:verified.maxDurationSeconds,maxSegmentCount:verified.maxSegmentCount});return;')

def diagnostics(s):
    a='      out.textContent=valid?"Listas VOD accesibles con CORS: "'
    b='''      var extra="";
      if(valid&&Number.isSafeInteger(r.maxSegmentCount)&&r.maxSegmentCount>0&&r.maxSegmentCount<=262144){
        extra+=" · Mayor número de segmentos por lista: "+r.maxSegmentCount;
        if(Number.isSafeInteger(r.maxDurationSeconds)&&r.maxDurationSeconds>=0){
          var sec=r.maxDurationSeconds;
          extra+=" · Mayor duración declarada por lista: "+Math.floor(sec/3600)+" h "+Math.floor(sec%3600/60)+" min "+sec%60+" s";
        }else extra+=" · Duración declarada no cuantificable";
      }
      out.textContent=valid?"Listas VOD accesibles con CORS: "'''
    s=change(s,a,b)
    return change(s,'+(r.byteRanges?"sí":"no detectados")+". No se han leído segmentos','+(r.byteRanges?"sí":"no detectados")+extra+". No se han leído segmentos')
