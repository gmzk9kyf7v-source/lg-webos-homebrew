"""Restrict one-shot VOD mutation while retaining read-only diagnostics."""
def change(s,a,b):
    assert s.count(a)==1,(a[:120],s.count(a))
    return s.replace(a,b,1)

def bridge(s):
    s=change(s,'''  function autoCanStart(v,src){
    return !!current&&current.autoVodRetry===true&&canRetry(v,src,scanMedia());
  }''','''  // Only for a destructive VOD trial: reuse the bounded discard probe's
  // open-shadow/iframe traversal. Unknown observable context is not permission
  // to mutate media. Read-only diagnostics retain their existing candidate scope.
  function retryBlock(v,src){
    var scan=scanMedia(true);
    if(scan.unknown)return "unverified-context";
    if(otherPlayback(scan))return "playing";
    return canRetry(v,src,scan)?null:"changed";
  }
  function autoCanStart(v,src){
    return !!current&&current.autoVodRetry===true&&!retryBlock(v,src);
  }''')
    s=change(s,'(sender.url&&sender.url!==chrome.runtime.getURL("popup.html"))','sender.url!==chrome.runtime.getURL("popup.html")')
    s=change(s,'''      if(retryBusy||!stillValid()){reply({started:false,reason:"changed"});return;}
      retryBusy=true;''','''      if(retryBusy||!stillValid()){reply({started:false,reason:"changed"});return;}
      if(msg.diagnoseOnly!==true){
        var blocked=retryBlock(video,candidate.src);
        if(blocked){reply({started:false,reason:blocked});return;}
      }
      retryBusy=true;''')
    s=change(s,'''          var started=KLVodRetry.retry(video,candidate.src);''','''          var blocked=retryBlock(video,candidate.src);
          if(blocked){reply({started:false,reason:blocked});return;}
          var started=KLVodRetry.retry(video,candidate.src);''')
    return s

def diagnostics(s):
    return change(s,'  "changed":"el vídeo cambió o dejó de cumplir las condiciones",','  "changed":"el vídeo cambió o dejó de cumplir las condiciones",\n  "unverified-context":"hay un contexto de reproducción no verificable; usa solo el diagnóstico sin recarga",')

def test_env(s):
    s=change(s,'let videos=[],audios=[],scans=0,','let videos=[],audios=[],frames=[],scans=0,')
    s=change(s,'return s==="video"?videos:s==="audio"?audios:[]','return s==="video"?videos:s==="audio"?audios:s==="iframe"?frames:[]')
    s=change(s,'function manual(ticket){return new Promise(resolve=>listener({type:"khronlive-vod-cors",ticket},{id:"test-extension",url:"chrome-extension://test-extension/popup.html"},resolve));}',
        'function manual(ticket,diagnoseOnly=false,sender={id:"test-extension",url:"chrome-extension://test-extension/popup.html"}){return new Promise(resolve=>listener({type:"khronlive-vod-cors",ticket,diagnoseOnly},sender,resolve));}')
    s=change(s,'setVideos:v=>videos=v,setAudios:a=>audios=a,','setVideos:v=>videos=v,setAudios:a=>audios=a,setFrames:f=>frames=f,')
    return s
