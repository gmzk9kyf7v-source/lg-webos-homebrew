"use strict";
// Pure state machine. Only recover a foreground, previously advancing, confirmed live video.
var KL_SAMPLE_MS=10000, KL_STALL_MS=35000, KL_COOLDOWN_MS=120000;
function klAdvance(prev,s,now,enabled) {
  var same=prev&&prev.id===s.id, adjacent=same&&now>prev.at&&now-prev.at<=22000;
  var gap=adjacent?now-prev.at:0;
  var p=same?{...prev}:{id:s.id,playedMs:0,interruptions:0,attempts:0,lastAttempt:0,live:false,progress:0,stableMs:0,stallSince:0,frameProgress:false,bufferOkay:0};
  var priorLive=!!p.live;
  p.live=s.infinite===true||(adjacent&&Number.isFinite(s.start)&&Number.isFinite(prev.start)&&s.start>prev.start+0.5)||priorLive;
  var eligible=s.visible===true&&!s.paused&&!s.seeking&&!s.ended&&!s.error&&!s.recent&&Number.isFinite(s.position);
  var advances=adjacent&&Number.isFinite(prev.position)&&s.position>prev.position+0.2&&s.position-prev.position<gap/1000*4+5;
  var frameCount=adjacent&&Number.isFinite(s.frames)&&Number.isFinite(prev.frames)&&prev.frames>0&&s.frames>=prev.frames;
  if(frameCount&&s.frames>prev.frames)p.frameProgress=true;
  var frozen=p.frameProgress&&frameCount&&s.frames===prev.frames;
  var progress=advances&&!frozen;
  p.at=now;p.position=s.position;p.start=s.start;p.frames=s.frames;p.request=false;
  if(!eligible||!adjacent){
    p.progress=0;p.stallSince=0;p.stableMs=0;p.bufferOkay=0;p.status=s.paused?"paused":s.seeking?"seeking":"waiting";
    return p;
  }
  if(progress){
    p.progress=Math.min(3,p.progress+1);p.playedMs+=gap;p.stableMs+=gap;p.stallSince=0;p.bufferOkay=0;p.status="playing";
    if(p.stableMs>=300000){p.attempts=0;p.lastAttempt=0;}
    return p;
  }
  p.stableMs=0;
  if(p.progress<2||!p.live){p.stallSince=0;p.bufferOkay=0;p.status="waiting";return p;}
  if(!p.stallSince)p.stallSince=now;
  var stalled=now-p.stallSince>=KL_STALL_MS;
  if(stalled&&prev.status!=="stalled"&&prev.status!=="frame-watch")p.interruptions++;
  p.status=stalled?(advances?"frame-watch":"stalled"):"buffering";
  p.bufferOkay=klBuffered(s)?Math.min(2,(p.bufferOkay||0)+1):0;
  if(stalled&&enabled&&!advances&&p.bufferOkay>=2&&p.attempts<2&&(!p.lastAttempt||now-p.lastAttempt>=KL_COOLDOWN_MS)){
    p.request=true;p.lastAttempt=now;p.attempts++;
  }
  return p;
}
// Only try recovery if data is already buffered and network is not reported offline.
function klBuffered(s){return s.online===true&&s.ready>=2&&s.buffer>=1.5;}
function klObservation(s,status){
  if(s.online===false)return "offline";
  if(s.error)return "media-error";
  if(status==="frame-watch")return "frames";
  if(status==="stalled"||status==="buffering")return klBuffered(s)?"buffered-stall":"buffer-starved";
  return "none";
}
function klSafeNudge(s) {
  // For a stalled video with already buffered media, move < 0.3s inside the SAME buffer and seekable range.
  // Never seek when the network is starved, jump to live edge, refresh the page, or change source.
  return s.ready>=2&&s.buffer>=1.5&&s.seekRoom>=1.0&&Number.isFinite(s.position);
}
