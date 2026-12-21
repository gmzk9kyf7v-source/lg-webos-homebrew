"""Small, explicit profile/UI delta: tab housekeeping never changes playback policy."""
def replace(s,old,new):
    assert s.count(old)==1,old
    return s.replace(old,new,1)

def settings(s):
    return replace(s,'else{next[key]=value;if(Object.prototype.hasOwnProperty.call(TV_PROFILES.live,key))next.profile="custom";}',
        '''else{
      next[key]=value;
      // Memory-only adjustments must not silently disable the live recovery policy.
      var liveMemoryOnly=next.profile==="live"&&(key==="tabLimit"||key==="discardMinutes");
      if(!liveMemoryOnly&&Object.prototype.hasOwnProperty.call(TV_PROFILES.live,key))next.profile="custom";
    }''')

def ui(s):
    return replace(s,'o antes si falta memoria de forma sostenida.",',
        'o antes si falta memoria de forma sostenida. En Directo estable, cambiar este tiempo o el límite de pestañas conserva el perfil. Un tiempo manual desactiva la descarga por presión de memoria.",')
