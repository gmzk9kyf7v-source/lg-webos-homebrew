"""Exact LAB-only capability update, with a stale-read guard."""
def options_delta(s):
    old='''  chrome.storage.onChanged.addListener(function (c, area) {
    if (area === "local" && c.settings && state) {
      state.settings=tvNormalizeSettings(c.settings.newValue);
      render();
    }
  });'''
    new='''  var capabilitySeq=0;
  chrome.storage.onChanged.addListener(function (c, area) {
    if(area!=="local"||!state)return;
    if(c.settings){
      state.settings=tvNormalizeSettings(c.settings.newValue);
      render();
    }
    if(!["hardware","hwH264","lowMem","freeMB"].some(k=>Object.prototype.hasOwnProperty.call(c,k)))return;
    var seq=++capabilitySeq;
    tvLoad().then(function(r){
      if(seq!==capabilitySeq||!state)return;
      for(var key of ["hardware","hwH264","lowMem","freeMB"])state[key]=r[key];
      render();
    }).catch(()=>{});
  });'''
    assert s.count(old)==1
    return s.replace(old,new,1)
