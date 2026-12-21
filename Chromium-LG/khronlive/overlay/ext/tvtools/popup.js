"use strict";
(function () {
  var state;
  var host = "";

  // Adds or removes `host` in the settings list `key`, saves, and refocuses `btn`.
  function changeSite(change,btn){
    return tvCommitUI(state,change,document.getElementById(btn),function(){renderSite();document.getElementById(btn).focus();},tvSettingsStatus());
  }
  function toggle(key,add,btn){return changeSite({kind:"site",key,host,add,google:add&&tvIsGoogle(host)},btn);}

  function renderSite() {
    var card = document.getElementById("sitecard");
    if (!host) { card.hidden = true; return; }
    card.hidden = false;
    document.getElementById("host").textContent = host;
    var off=tvHostIn(host,state.settings.disabledSites),parent=tvHostMatch(host,state.settings.disabledSites,true);
    document.getElementById("sitesub").textContent=parent?"Límites desactivados por "+parent+" · Gestiona la excepción en Todos los ajustes":off?"Límites de vídeo desactivados aquí":"Límites de vídeo activos aquí";
    var b=document.getElementById("sitebtn");
    b.textContent=off?"Activar":"Desactivar";b.disabled=!!parent;
    b.onclick=parent?null:function(){toggle("disabledSites",!off,"sitebtn");};

    var row = document.getElementById("uarow");
    var ua = tvUserAgent(state.settings);
    row.hidden = !ua;  // the global setting is already "Desktop"
    if (ua) {
      var google = tvIsGoogle(host) && state.settings.googleDesktop !== false;
      var inherited=tvHostMatch(host,state.settings.desktopSites,true);
      var desk=google||tvHostIn(host,state.settings.desktopSites);
      document.getElementById("uasub").textContent=inherited?"Versión de escritorio por "+inherited+" · Gestiona la excepción en Todos los ajustes":desk?"Versión de escritorio"
        : (state.settings.uaMode === "tv" ? "Versión TV" : state.settings.uaMode === "iphone" ? "Versión iPhone" : "Agente personalizado");
      var u = document.getElementById("uabtn");
      u.textContent = desk ? (state.settings.uaMode === "tv" ? "Usar TV" : state.settings.uaMode === "iphone" ? "Usar iPhone" : "Usar personalizado") : "Usar escritorio";
      u.disabled=!!inherited;
      u.onclick = inherited?null:google&&!tvHostIn(host,state.settings.desktopSites) ? function () {  // Google's built-in desktop default: switch it off for all Google sites
        return changeSite({kind:"set",key:"googleDesktop",value:false},"uabtn");
      } : function () {
        return toggle("desktopSites",!desk,"uabtn");
      };
    }
  }

  document.getElementById("fullscreen").onclick=async function(){
    var b=this,out=document.getElementById("fullscreenStatus");
    b.disabled=true;out.textContent="";
    try{
      var tab=(await chrome.tabs.query({active:true,currentWindow:true}))[0];
      if(!tab)throw Error();
      var w=await chrome.windows.update(tab.windowId,{state:"fullscreen"});
      if(!w||w.state!=="fullscreen")throw Error();
      window.close();
    }catch(e){out.textContent="Usa ⋮ → Zoom → Pantalla completa.";b.disabled=false;}
  };
  Promise.all([tvLoad(), chrome.tabs.query({ active: true, currentWindow: true })]).then(function (r) {
    state = r[0];
    state.settings.disabledSites = (state.settings.disabledSites || []).slice();
    state.settings.desktopSites = (state.settings.desktopSites || []).slice();
    var tab = r[1] && r[1][0];
    try {
      var url = new URL(tab && tab.url);
      if (url.protocol === "http:" || url.protocol === "https:") host = url.hostname;
    } catch (e) {}
    var st = document.getElementById("status");
    st.textContent = tvStatusText(state.hardware, state.hwH264);
    if (state.hardware) st.classList.add("on");
    renderSite();
    tvRender(document.getElementById("groups"), state, { compact: true });
    document.getElementById("more").onclick = function () { chrome.runtime.openOptionsPage(); window.close(); };
    var first = document.querySelector('button[data-group="profile"].on');
    if (first) first.focus();
  }).catch(()=>{tvSettingsStatus().textContent="No se pudieron cargar los ajustes. Vuelve a abrir el menú.";});
  chrome.storage.onChanged.addListener(function(c,area){
    if(area==="local"&&c.settings&&state){
      state.settings=tvNormalizeSettings(c.settings.newValue);
      renderSite();tvRender(document.getElementById("groups"),state,{compact:true});
    }
  });
})();
