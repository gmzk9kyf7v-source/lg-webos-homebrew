"""Exact LAB-only capability update, with startup and stale-read guards."""
def options_delta(s):
    def edit(old,new):
        nonlocal s
        assert s.count(old)==1
        s=s.replace(old,new,1)
    edit('  var state;', '  var state,capabilitySeq=0,capabilityDirty=false,earlySettings=null;')
    edit('''    state = r;
    render();''','''    state = r;
    if(earlySettings!==null){state.settings=earlySettings;earlySettings=null;}
    render();
    if(capabilityDirty)refreshCapabilities();''')
    edit('''  chrome.storage.onChanged.addListener(function (c, area) {
    if (area === "local" && c.settings && state) {
      state.settings=tvNormalizeSettings(c.settings.newValue);
      render();
    }
  });''','''  function refreshCapabilities(){
    if(!state){capabilityDirty=true;return;}
    capabilityDirty=false;
    var seq=++capabilitySeq;
    tvLoad().then(function(r){
      if(seq!==capabilitySeq||!state)return;
      for(var key of ["hardware","hwH264","lowMem","freeMB"])state[key]=r[key];
      render();
    }).catch(()=>{});
  }
  chrome.storage.onChanged.addListener(function (c, area) {
    if(area!=="local")return;
    if(c.settings){
      var next=tvNormalizeSettings(c.settings.newValue);
      if(state){state.settings=next;render();}
      else earlySettings=next;
    }
    if(["hardware","hwH264","lowMem","freeMB"].some(k=>Object.prototype.hasOwnProperty.call(c,k)))refreshCapabilities();
  });''')
    return s
