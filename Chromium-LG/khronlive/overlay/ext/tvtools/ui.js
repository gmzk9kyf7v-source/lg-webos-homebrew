// TV Tools: the settings UI, shared by the popup and the options page. Big buttons, visible focus, remote friendly.
"use strict";

var TV_GROUPS = [
  { id: "profile", title: "Perfil de reproducción", section: "browsing",
    help: "Directo estable: hasta 8 Mbps y recuperación automática. Rendimiento: 720p, 30 fps y dos pestañas cargadas. Calidad: sin límite adicional de bitrate. Ahorro: 720p, 30 fps y preferencia H.264. Personalizado: ajustes manuales.",
    options: [["live","Directo estable"],["performance","Rendimiento"],["quality","Calidad"],["economy","Ahorro"],["custom","Personalizado"]] },
  {id:"browserLanguage",title:"Idioma de Epic Live",section:"browsing",help:"Español de España o inglés. Cierra y vuelve a abrir el navegador para aplicar el idioma.",options:[["es","Español"],["en-US","English"]]},
  {id:"autoHidePointer",title:"Ocultar puntero al ver vídeo",section:"browsing",help:"Oculta el puntero tras 4 s en pantalla completa. Mueve el Magic Remote o pulsa un botón para mostrarlo.",options:[[true,"Sí"],[false,"No"]]},
  {id:"immersive",title:"Pantalla completa inmersiva",section:"browsing",help:"Oculta las barras de desplazamiento de las webs en pantalla completa. El desplazamiento sigue disponible; al salir, las barras vuelven.",options:[[true,"Sí"],[false,"No"]]},
  {id:"pageDark",title:"Modo oscuro compatible",section:"browsing",help:"Solicita colores oscuros a controles y fondos compatibles; no fuerza el motor ni cambia todas las páginas.",options:[[false,"No"],[true,"Sí"]]},
  {id:"autoVodRetry",title:"Recuperación automática bajo demanda",section:"automation",help:"Tras intentar reproducir, comprueba HLS finalizado si falla. Respeta CORS; no cambia el directo. Si Play automático no se admite, pulsa Play.",options:[[true,"Sí"],[false,"No"]]},
  {id:"autoRecovery",title:"Recuperación automática en Directo estable",section:"automation",help:"Solo tras confirmar avance previo y una interrupción de vídeo en vivo. No recarga páginas ni cambia de canal. Solo interviene si hay datos en el búfer y no se detecta desconexión. Máximo dos intentos cada diez minutos.",options:[[true,"Sí"],[false,"No"]]},
  { id: "maxBitrate", title: "Bitrate máximo preferido", section: "video",
    help: "Solo listas HLS/DASH legibles por el reproductor web. Si ninguna variante encaja se conserva una alternativa; no es un límite de tráfico.",
    options: [[0,"Auto"],[3,"3 Mbps"],[5,"5 Mbps"],[8,"8 Mbps"],[12,"12 Mbps"]] },
  {
    id: "lite", title: "Modo ligero", section: "browsing",
    help: "Páginas más ligeras fuera del perfil Directo. " +
      "JavaScript puede usar menos memoria y ser más lento. Auto se activa con menos de 200 MB libres al iniciar. " +
      "Los cambios de JavaScript requieren reiniciar el navegador.",
    options: [["auto", "Auto"], ["off", "No"], ["on", "Sí"]]
  },
  {
    id: "uaMode", title: "Versión de las webs", section: "browsing",
    help: "Elige la presentación solicitada a las webs. iPhone es el valor inicial; TV y Escritorio están disponibles. Recarga la página tras cambiarlo.",
    options: [["iphone", "iPhone"], ["tv", "TV"], ["desktop", "Escritorio"], ["custom", "Personalizado"]]
  },
  {
    id: "maxRes", title: "Resolución máxima de vídeo", section: "video",
    help: "Una resolución inferior consume menos memoria y datos. 4K puede causar tirones; " +
      "si ocurre, vuelve a Auto o 1080p.",
    options: [["auto", "Auto"], [2160, "4K"], [1080, "1080p"], [720, "720p"], [480, "480p"], [360, "360p"]]
  },
  {
    id: "maxFps", title: "Fotogramas por segundo", section: "video",
    options: [["auto", "Auto"], [60, "60 fps"], [30, "30 fps"]]
  },
  {
    id: "codec", title: "Códec de vídeo", section: "video",
    help: "H.264 suele ser la opción más compatible.",
    options: [["auto", "Auto"], ["h264", "Solo H.264"]]
  },
  {
    id: "screenSaver", title: "Salvapantallas", section: "video",
    help: "Auto mantiene el salvapantallas habitual salvo durante la reproducción. Desactivado lo impide " +
      "mientras el navegador está en primer plano. En OLED, una imagen fija " +
      "puede provocar retenciones; conserva Auto.",
    options: [["auto", "Auto"], ["off", "No"]]
  },
  {
    id: "discardMinutes", title: "Descargar pestañas en segundo plano", section: "memory",
    help: "Libera memoria. La pestaña vuelve a cargar al abrirla. Auto: 15 min en Directo, 30 en Calidad y 10 en Rendimiento o modo ligero, " +
      "o antes si falta memoria de forma sostenida.",
    options: [["auto", "Auto"], [0, "Nunca"], [5, "5 min"], [15, "15 min"], [30, "30 min"], [60, "1 hora"]]
  },
  {
    id: "tabLimit", title: "Pestañas cargadas (límite flexible)", section: "memory",
    help: "Descarga una pestaña inactiva cada vez, sin cerrarla. Protege las activas, fijadas, con sonido o que estén reproduciendo vídeo detectable.",
    options: [[0, "Sin límite"], [2, "2"], [3, "3"], [5, "5"], [8, "8"], [10, "10"]]
  },
  {
    id: "pauseHidden", title: "Pausar vídeo en segundo plano", section: "memory",
    options: [[false, "No"], [true, "Sí"]]
  }
];

// Hide rarely used presets in the compact menu without modifying saved profiles.
function tvVisibleOptions(group,settings,opts){
  if(!opts.compact||group.id!=="profile")return group.options;
  return group.options.filter(o=>["live","economy","custom",settings.profile].includes(o[0]));
}
function tvAutoText(id, hw, h264hw, lowMem, freeMB, settings) {
  h264hw = hw && h264hw === true;
  if (id === "discardMinutes") {
    return settings && tvLiteOn(settings, lowMem) ? "Auto: 10 min (modo ligero) o poca memoria"
                                                  : "Auto: " + (settings && settings.profile === "live" ? 15 : settings && settings.profile === "performance" ? 10 : 30) + " min o poca memoria";
  }
  if (id === "lite") {
    var mb = typeof freeMB === "number" ? " (" + freeMB + " MB libres al inicio)" : "";
    return (lowMem ? "Auto = Sí" : "Auto = No") + mb;
  }
  if (id === "screenSaver") return "Auto: no interrumpe vídeo o sonido";
  if (id === "maxRes") return hw ? "Auto = 1080p" : "Auto = 720p";
  if (id === "maxFps") return hw && !h264hw ? "Auto = 60 fps" : "Auto = 30 fps";
  if (id === "codec") return hw && !h264hw ? "Auto: códecs compatibles" : "Auto = H.264";
  return "";
}

function tvEl(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

// Do not mutate UI settings until the worker confirms the merged write.
async function tvCommitUI(state,change,button,after,status){
  if(state.saving)return false;
  state.saving=true;button.disabled=true;
  if(status)status.textContent="Guardando…";
  try{
    state.settings=await tvChange(change);
    if(after)after();
    if(status)status.textContent="Ajustes guardados.";
    return true;
  }catch(e){if(status)status.textContent="No se pudieron guardar los ajustes. Vuelve a intentarlo.";return false;}
  finally{state.saving=false;button.disabled=false;}
}
function tvSettingsStatus(){return typeof document.getElementById==="function"?document.getElementById("settingsStatus"):null;}

// Renders the setting groups into `root`. `opts.compact` hides help texts (popup).
function tvRender(root, state, opts) {
  opts = opts || {};
  root.textContent = "";
  var sections = { browsing: "Navegación", automation: "Automatización", video: "Vídeo", memory: "Memoria" };
  Object.keys(sections).forEach(function (sec) {
    var card = tvEl("section", "card");
    card.appendChild(tvEl("h2", "", sections[sec]));
    var groups=TV_GROUPS.filter(function (g) { return g.section === sec&&(!opts.compact||["profile","uaMode","autoRecovery","autoVodRetry"].includes(g.id)); });
    if(!groups.length)return;
    groups.forEach(function (g) {
      var row = tvEl("div", "group");
      var label = tvEl("div", "label", g.title);
      row.appendChild(label);
      var seg = tvEl("div", "seg");
      seg.setAttribute("role", "radiogroup");
      seg.setAttribute("aria-label", g.title);
      tvVisibleOptions(g,state.settings,opts).forEach(function (o) {
        var b = tvEl("button", "opt", o[1]);
        var selected = String(state.settings[g.id]) === String(o[0]);
        b.setAttribute("role", "radio");
        b.setAttribute("aria-checked", selected ? "true" : "false");
        if (selected) b.classList.add("on");
        b.addEventListener("click", function () {
          if (String(state.settings[g.id])===String(o[0])) return;
          return tvCommitUI(state,{kind:"set",key:g.id,value:o[0]},b,function(){tvRender(root,state,opts);refocus(g.id,o[0]);},tvSettingsStatus());
        });
        b.dataset.group = g.id;
        b.dataset.value = String(o[0]);
        seg.appendChild(b);
      });
      row.appendChild(seg);
      var note = tvAutoText(g.id, state.hardware, state.hwH264, state.lowMem, state.freeMB, state.settings);
      if (note && String(state.settings[g.id]) === "auto") row.appendChild(tvEl("div", "hint", note));
      if (g.id === "screenSaver" && state.settings.screenSaver === "off")
        row.appendChild(tvEl("div", "hint", "Salvapantallas desactivado; riesgo de retención en OLED."));
      if (g.id === "maxRes" && String(state.settings.maxRes) === "2160")
        row.appendChild(tvEl("div", "hint", "4K puede producir tirones al iniciar."));
      if (g.id === "uaMode" && state.settings.uaMode === "custom") row.appendChild(tvCustomUA(state, opts));
      if (!opts.compact && g.help) row.appendChild(tvEl("div", "help", g.help));
      card.appendChild(row);
    });
    root.appendChild(card);
  });

  function refocus(group, value) {
    var b = root.querySelector('button[data-group="' + group + '"][data-value="' + String(value) + '"]');
    if (b) b.focus();
  }
}

function tvStatusText(hw, h264hw) {
  if (hw && h264hw === true) return "Decodificación por hardware habilitada (H.264)";
  return hw ? "Decodificación por hardware habilitada" : "Decodificación por software";
}

// Custom user agent: a text field and Save (OK on the field opens the TV's keyboard).
function tvCustomUA(state, opts) {
  var box = tvEl("div", "custom");
  if (opts.compact) {
    box.appendChild(tvEl("div", "hint", state.settings.customUA ? "Personalizado: " + state.settings.customUA
                                                                : "Configura el agente en Todos los ajustes"));
    return box;
  }
  var input = tvEl("input");
  input.type = "text";
  input.value = state.settings.customUA || "";
  input.placeholder = "Mozilla/5.0 (...)";
  input.setAttribute("aria-label", "Agente de usuario personalizado");
  var save = tvEl("button", "", "Guardar");
  input.maxLength=1024;
  save.onclick=function(){
    var value=input.value.trim(),status=tvSettingsStatus();
    try{klBackupValue("customUA",value);}catch(e){if(status)status.textContent="Agente de usuario no válido.";return;}
    return tvCommitUI(state,{kind:"set",key:"customUA",value},save,null,status);
  };
  box.appendChild(input);
  box.appendChild(save);
  if (!input.value) box.appendChild(tvEl("div", "hint", "Sin un valor guardado se usa la versión de escritorio. Recarga la página tras cambiarlo."));
  return box;
}
