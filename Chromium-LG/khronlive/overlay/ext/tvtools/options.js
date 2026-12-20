"use strict";
(function () {
  var state;

  function renderList(id, key, emptyText) {
    var ul = document.getElementById(id);
    ul.textContent = "";
    var list = state.settings[key] || [];
    if (!list.length) {
      ul.appendChild(tvEl("li", "empty", emptyText));
      return;
    }
    list.forEach(function (h) {
      var li = tvEl("li");
      li.appendChild(tvEl("span", "host", h));
      var b = tvEl("button", "", "Quitar");
      b.onclick = function () {
        state.settings[key] = list.filter(function (x) { return x !== h; });
        tvSave(state.settings).then(renderSites);
      };
      li.appendChild(b);
      ul.appendChild(li);
    });
  }

  function renderSites() {
    renderList("dsites", "desktopSites", "Ninguno.");
    renderList("sites", "disabledSites", "Ninguno. Los límites de vídeo se aplican en todas las webs.");
  }

  function render() {
    var focused=document.activeElement,group=focused&&focused.dataset&&focused.dataset.group,value=focused&&focused.dataset&&focused.dataset.value;
    var st = document.getElementById("status");
    st.textContent = tvStatusText(state.hardware, state.hwH264);
    st.classList.toggle("on", state.hardware);
    tvRender(document.getElementById("groups"), state, {});
    renderSites();
    if(group&&value!==undefined&&(!document.activeElement||document.activeElement===document.body||document.activeElement===document.documentElement)){
      var buttons=document.querySelectorAll("button[data-group]");
      for(var b of buttons)if(b.dataset.group===group&&b.dataset.value===value){b.focus();break;}
    }
  }

  tvLoad().then(function (r) {
    state = r;
    render();
    var on = document.querySelector("button.on");
    if (on) on.focus();
  });

  var pending=null,restoreStatus=document.getElementById("restoreStatus"),recommended=document.getElementById("recommended"),reset=document.getElementById("reset");
  function resetConfirmation(){
    pending=null;recommended.textContent="Restaurar Directo estable";reset.textContent="Restablecer todos los ajustes de Epic Live Tools";
  }
  async function restore(kind){
    if(!state)return;
    if(pending!==kind){resetConfirmation();pending=kind;
      if(kind==="recommended"){recommended.textContent="Confirmar Directo estable";restoreStatus.textContent="Se cambiarán solo los ajustes de rendimiento y automatización. Pulsa de nuevo para confirmar.";}
      else {reset.textContent="Confirmar restablecimiento total";restoreStatus.textContent="Se restablecerán los ajustes de Epic Live Tools, incluidas las listas de webs y el agente de usuario. No se borrarán los datos ni las extensiones del navegador. Pulsa de nuevo para confirmar.";}
      return;
    }
    resetConfirmation();recommended.disabled=reset.disabled=true;
    try{
      var current=await tvLoad();
      var next=kind==="recommended"?tvRestoreRecommended(current.settings):Object.assign({},TV_DEFAULTS,{disabledSites:[],desktopSites:[]});
      await tvSave(next);state.settings=next;render();restoreStatus.textContent="Ajustes restaurados. Reinicia Epic Live si se ha cambiado el idioma o el modo ligero.";
    }catch(e){restoreStatus.textContent="No se pudieron guardar los ajustes.";}
    finally{recommended.disabled=reset.disabled=false;}
  }
  recommended.onclick=()=>restore("recommended");
  reset.onclick=()=>restore("all");

  chrome.storage.onChanged.addListener(function (c, area) {
    if (area === "local" && c.settings && state) {
      state.settings = Object.assign({}, TV_DEFAULTS, c.settings.newValue || {});
      render();
    }
  });
})();
