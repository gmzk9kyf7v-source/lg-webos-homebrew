"use strict";
(function(){
  var file=document.getElementById("compareFile"),input=document.getElementById("compareText"),btn=document.getElementById("compareRun"),status=document.getElementById("compareStatus"),result=document.getElementById("compareResult");
  function clear(){result.textContent="";result.hidden=true;}
  input.oninput=clear;
  file.onchange=async function(){
    clear();
    try{var f=file.files&&file.files[0];if(!f)return;if(f.size>64000)throw Error("Informe demasiado grande.");input.value=await f.text();klParseComparable(input.value);status.textContent="Informe válido. Pulsa Comparar con esta sesión.";}
    catch(e){input.value="";status.textContent="No se pudo leer un informe compatible.";}
  };
  btn.onclick=async function(){
    var hadFocus=document.activeElement===btn;
    btn.disabled=true;clear();
    try{
      klParseComparable(input.value);
      var m=await chrome.runtime.sendMessage({type:"live-monitor-get"});if(!m)throw Error("Monitor no disponible.");
      var compared=klCompareReports(input.value,klBuildReport(m,Date.now()));
      var table=document.createElement("table"),thead=document.createElement("thead"),tr=document.createElement("tr"),tbody=document.createElement("tbody");
      ["Métrica",compared.previous+" (informe)",compared.current+" (actual)"].forEach(t=>{var th=document.createElement("th");th.textContent=t;tr.appendChild(th);});
      thead.appendChild(tr);table.appendChild(thead);
      for(var row of compared.rows){var line=document.createElement("tr");for(var value of [row.label,row.previous,row.current]){var td=document.createElement("td");td.textContent=value;line.appendChild(td);}tbody.appendChild(line);}
      table.appendChild(tbody);result.appendChild(table);result.hidden=false;
      status.textContent="Comparación de muestras observadas, no una prueba controlada. Comprueba duración y canal; no se asigna una puntuación automática.";
    }catch(e){status.textContent="No se pudo comparar: "+e.message;}
    finally{btn.disabled=false;klRestoreFocus(document,btn,hadFocus);}
  };
})();
