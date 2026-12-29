!function() {
    "use strict";
    var e = "luna://com.local.epicplus.tv.lite.compatservice.refine.bridge/", n = window.__epicCompatProbe(), t = document.getElementById("open"), i = document.getElementById("diag"), a = document.getElementById("status"), o = document.getElementById("report"), r = document.getElementById("actions"), l = "yes" === n.nullish && "yes" === n.optional, d = "function" == typeof window.PalmServiceBridge, c = !1, s = !1, u = null, p = null, m = null, f = null, v = 0, g = "complete" === document.readyState, h = !1, b = null, y = !1, w = !1, N = "__epic_own_r23_local_launch_v023", S = null, previousVersion = null, systemUptime = null, systemMemory = null, L = !1, E = !1, C = [];
    function memory(s,now){
        if(!s||!Number.isFinite(s.sampledAt)||s.sampledAt<=0||s.sampledAt>now)return null;
        var good=function(x){return Number.isSafeInteger(x)&&x>=0&&x<=1099511627776;},ram=good(s.ramTotalKiB)&&s.ramTotalKiB>0&&good(s.ramAvailableKiB)&&s.ramAvailableKiB<=s.ramTotalKiB,swap=good(s.swapTotalKiB)&&good(s.swapUsedKiB)&&s.swapUsedKiB<=s.swapTotalKiB;
        return ram||swap?{sampledAt:s.sampledAt,ramTotalKiB:ram?s.ramTotalKiB:null,ramAvailableKiB:ram?s.ramAvailableKiB:null,swapTotalKiB:swap?s.swapTotalKiB:null,swapUsedKiB:swap?s.swapUsedKiB:null}:null;
    }
    function memoryText(){var now=Date.now(),m=systemMemory||memory(S&&S.systemMemory,now);if(!m)return "RAM/swap del sistema: N/D (lectura local no disponible)";var mb=function(x){return Math.round(x/1024);};return "RAM disponible/total: "+(m.ramTotalKiB===null?"N/D":mb(m.ramAvailableKiB)+" / "+mb(m.ramTotalKiB)+" MiB")+" · Swap ocupada/total: "+(m.swapTotalKiB===null?"N/D":mb(m.swapUsedKiB)+" / "+mb(m.swapTotalKiB)+" MiB")+" · medida de arranque hace "+Math.max(0,Math.round((now-m.sampledAt)/1000))+"s (sistema, no memoria de Epic+LG)";}
    function stage(percent,label){var bar=document.getElementById("launchProgress"),fill=document.getElementById("launchFill"),phase=document.getElementById("phase");if(bar&&fill&&phase){bar.setAttribute("aria-valuetext",label);fill.style.width=percent+"%";phase.textContent=label;}}
    function P(e, n) {
        return Number.isFinite(e) && e <= n + 6e4 && n - e < 72e4;
    }
    try {
        var x = localStorage.getItem(N), A = Date.now();
        try { var old=localStorage.getItem("__epic_own_r23_local_launch_v021")||localStorage.getItem("__epic_own_r23_local_launch_v019")||localStorage.getItem("__epic_own_r23_local_launch_v018")||localStorage.getItem("__epic_own_r23_local_launch_v017")||localStorage.getItem("__epic_own_r23_local_launch_v016")||localStorage.getItem("__epic_own_r23_local_launch_v015")||localStorage.getItem("__epic_own_r23_local_launch_v014")||localStorage.getItem("__epic_own_r23_local_launch_v013")||localStorage.getItem("__epic_own_r23_local_launch_v005");if(old&&old.length<512){var prev=JSON.parse(old);if(prev&&Number.isFinite(prev.at)&&["preparando","abierto","fallo","cerrado"].indexOf(prev.state)>=0)previousVersion=prev.state;} }catch(e){}
        if (x && x.length < 512) {
            var O = JSON.parse(x);
            O && O.version === "0.0.23" && Number.isFinite(O.at) && [ "preparando", "abierto", "fallo", "cerrado" ].indexOf(O.state) >= 0 && (S = O, 
            "cerrado" !== O.state && (C = Array.isArray(O.attempts) ? O.attempts.filter(function(e) {
                return P(e, A) && ("abierto" !== O.state || A-e < 9e4);
            }).slice(-2) : P(O.at, A) && ("abierto" !== O.state || A-O.at<9e4) ? [ O.at ] : []));
        }
        localStorage.setItem(N, x || ""), L = !0, E = C.length >= 2;
    } catch (e) {
        L = !1;
    }
    function k(e) {
        try {
            var n = Date.now();
            C = C.filter(function(e) {
                return P(e, n);
            }), "preparando" === e && (C.push(n), C = C.slice(-2)), "cerrado" === e && (C = []), 
            localStorage.setItem(N, JSON.stringify({
                version: "0.0.23",
                systemUptime: systemUptime===null && S && Number.isFinite(S.systemUptime) && S.systemUptime>=0 && S.systemUptime<1e10 ? S.systemUptime : systemUptime,
                systemMemory: systemMemory||memory(S&&S.systemMemory,n),
                at: n,
                state: e,
                attempts: C
            })), L = !0;
        } catch (e) {
            L = !1;
        }
    }
    var T = "balanced", I = !1, B = "sin modelo reconocido", U = !1, D = null, J = 0, F = !1, M = "auto", V = null, _ = null, R = !0, G = !1, H = null;
    function K() {
        G && R && z(H);
    }
    function z(e) {
        U || (clearTimeout(J), U = !0, e && (I = !0, T = e.profile, B = "modelo reconocido: " + e.inch + " pulgadas estimadas"), 
        M = null !== V && V <= 1.5 || null !== _ && _ <= 6 ? "lean" : null !== V && V >= 2 || null !== _ && _ >= 7 ? "standard" : "auto", 
        D = null, $());
    }
    function Q() {
        if (!F && d && l) {
            F = !0, J = setTimeout(function() {
                z(H);
            }, 180);
            try {
                var e = navigator.deviceMemory;
                Number.isFinite(e) && e > 0 && e <= 128 && (V = e);
            } catch (e) {}
            if (window.webOS && "function" == typeof window.webOS.deviceInfo) {
                R = !1;
                try {
                    window.webOS.deviceInfo(function(e) {
                        if (!U) {
                            var n = e && "string" == typeof e.ddrSize && e.ddrSize.match(/^(\d+(?:\.\d+)?)G(?:B)?$/i);
                            n && Number(n[1]) > 0 && Number(n[1]) <= 128 && (V = Number(n[1])), R = !0, K();
                        }
                    });
                } catch (e) {
                    R = !0;
                }
            }
            try {
                (D = new window.PalmServiceBridge).onservicecallback = function(e) {
                    if (!U && !G) {
                        try {
                            var n = JSON.parse(e);
                            if (n && !0 === n.returnValue) {
                                H = function(e) {
                                    if ("string" != typeof e || e.length > 60) return null;
                                    var n = e.toUpperCase().trim().match(/^(?:LG[ -]*)?(?:OLED(\d{2,3})[A-Z][A-Z0-9-]+|(\d{2,3})(?:OLED|QNED|NANO|LB|LF|LH|UJ|UK|UM|UN|UP|UQ|UR|UT|UF|UH|SK|SM|SJ|LA|LN|LM|LX|LK|LJ|LE|LV|LS|LF|PA|PB|PF|PH|PK|PT|PN|PS|Q)[A-Z0-9-]+)$/);
                                    if (!n) return null;
                                    var t = Number(n[1] || n[2]);
                                    return [ 24, 27, 28, 29, 32, 39, 40, 42, 43, 47, 48, 49, 50, 55, 58, 60, 65, 70, 75, 77, 79, 82, 83, 84, 86, 88, 97, 98, 100 ].indexOf(t) < 0 ? null : {
                                        inch: t,
                                        profile: t <= 43 ? "large" : t >= 65 ? "compact" : "balanced"
                                    };
                                }(n.modelName);
                                var t = "string" == typeof n.sdkVersion && n.sdkVersion.match(/^(\d{1,2})(?:\.|$)/);
                                t && Number(t[1]) > 0 && (_ = Number(t[1]));
                            }
                        } catch (e) {}
                        G = !0, K();
                    }
                }, D.call("luna://com.webos.service.tv.systemproperty/getSystemInfo", JSON.stringify({
                    keys: [ "modelName", "sdkVersion" ]
                }));
            } catch (e) {
                G = !0, K();
            }
        }
    }
    function Z() {
        t.disabled = c || s || w || !l || !d || !y;
    }
    function $() {
        g && !document.hidden && !h && null === b && l && d && (U ? b = setTimeout(function() {
            b = null, document.hidden || h || q();
        }, 0) : Q());
    }
    function X() {
        document.body.classList.add("diagnostic");
        r.hidden = !1, o.hidden = !1, o.textContent = "Motor: " + navigator.userAgent + "\nOperadores ?? / ?.: " + n.nullish + " / " + n.optional + "\nPalmServiceBridge: " + d + "\nResolución: " + innerWidth + " × " + innerHeight + "\nRegistro local: " + (L ? "disponible" : "no disponible") + " · anterior: " + (S ? S.state + " hace " + Math.max(0, Math.round((Date.now() - S.at) / 1e3)) + "s" : "sin datos") + "\nPerfil de pantalla: " + T + " · " + B + "\nRecursos: " + M + " (capacidad orientativa, no RAM libre)\nIntentos recientes: " + C.length + "\nRegistro previo a actualización: " + (previousVersion||"sin datos") + "\nUptime del sistema: " + (systemUptime===null?"N/D":Math.round(systemUptime)+"s") + (systemUptime!==null&&S&&Number.isFinite(S.systemUptime)&&systemUptime+2<S.systemUptime?" · posible reinicio del sistema":"") + "\n"+memoryText()+"\nEl estado abierto sólo confirma el motor y la orden de navegación, no que la web haya cargado. El registro no confirma si webOS se reinició.\nNo se abrirá la web sin confirmar la inyección temprana.";
    }
    function j(n) {
        k("fallo");
        var o = f;
        f = null, v++, null !== u && (clearTimeout(u), u = null), c = !1, s = !1, y = !0, 
        a.textContent = n, X(), function(n) {
            if (n && d) {
                w = !0, Z();
                var a = !1, o = setTimeout(r, 1200);
                try {
                    (m = new window.PalmServiceBridge).onservicecallback = r, m.call(e + "stop", JSON.stringify({
                        nonce: n
                    }));
                } catch (e) {
                    r();
                }
            }
            function r() {
                a || (a = !0, clearTimeout(o), w = !1, m = null, Z(), document.hidden || t.disabled || document.activeElement !== i || t.focus());
            }
        }(o), Z(), (t.disabled ? i : t).focus();
    }
    function q(n) {
        if (!(c || s || w || document.hidden) && l && d) {
            if (document.body.classList.remove("diagnostic"), stage(55,"Inicializando el motor de compatibilidad"), h = !0, y = !1, c = !0, Z(), r.hidden = !0, o.hidden = !0, a.textContent = "Preparando la aplicación…", 
            k("preparando"), !L && !n) return c = !1, y = !0, a.textContent = "No se puede guardar el registro. Confirma manualmente para abrir.", 
            X(), void Z();
            var t, i = ++v;
            try {
                t = new Uint8Array(16), window.crypto.getRandomValues(t), f = Array.from(t).map(function(e) {
                    return ("0" + e.toString(16)).slice(-2);
                }).join(""), location.hash = f;
                var m = f;
                (p = new window.PalmServiceBridge).onservicecallback = function(e) {
                    if (i === v && c) {
                        var n;
                        try {
                            n = JSON.parse(e);
                        } catch (e) {
                            return void j("Respuesta no válida del servicio.");
                        }
                        if (n && !0 === n.returnValue && !0 === n.prepared) {
                            systemMemory=memory(n.systemMemory,Date.now());
                            systemUptime = Number.isFinite(n.systemUptime)&&n.systemUptime>=0&&n.systemUptime<1e10?n.systemUptime:null;
                            clearTimeout(u), u = null, c = !1, s = !0, stage(100,"Motor preparado; documento pendiente"), a.textContent = "Abriendo Epic+LG…", 
                            k("abierto");
                            try {
                                location.replace("https://epictvparaiphone.top/iphone/");
                            } catch (e) {
                                s = !1, j("No se pudo navegar.");
                            }
                        } else {
                            j({
                                "Caller is not the owning app": "El sistema no ha confirmado la identidad de la aplicación.",
                                "Invalid request": "El servicio no admite la solicitud.",
                                "An owned session is already starting or active": "Hay una sesión previa en preparación. Cierra la aplicación antes de reintentar.",
                                "Previous preparation is finishing": "La preparación anterior está terminando. Espera unos segundos y vuelve a intentar.",
                                "Compatibility preparation timed out": "El servicio no terminó la preparación a tiempo.",
                                "Could not prepare the owned engine session": "No se pudo abrir la sesión local del motor. Puede no estar disponible en esta LG."
                            }[n && n.errorText] || "No se pudo preparar la compatibilidad. Consulta Diagnóstico.");
                        }
                    }
                }, u = setTimeout(function() {
                    i === v && j("Tiempo agotado al preparar el motor.");
                }, 15e3);
                var g = {
                    nonce: m
                };
                I && (g.profile = T), "auto" !== M && (g.resource = M), p.call(e + "prepare", JSON.stringify(g));
            } catch (e) {
                j("No se pudo conectar con el servicio local.");
            }
        }
    }
    t.addEventListener("click", function() {
        y && !t.disabled && q(!0);
    }), i.addEventListener("click", X), document.addEventListener("keydown", function(e) {
        406 === e.keyCode && (e.preventDefault(), X(), i.focus()), r.hidden || 37 !== e.keyCode && 39 !== e.keyCode || (e.preventDefault(), 
        (document.activeElement === t || t.disabled ? i : t).focus());
    });
    var W = 0, Y = 0, ee = null, heldBack = 0;
    document.addEventListener("keyup",function(ev){if(ev.isTrusted&&ev.keyCode===461)heldBack=0;},true);
    window.addEventListener("blur",function(){heldBack=0;});
    function ne() {
        clearTimeout(Y), W = 0, ee && (ee.remove(), ee = null);
    }
    document.addEventListener("keydown", function(e) {
        if (e.isTrusted) if (461 === e.keyCode) {
            e.preventDefault();e.stopImmediatePropagation();
            var stamp=Date.now(), prior=heldBack;heldBack=stamp;
            if (!e.repeat && (!prior || stamp-prior>=1000)) {
                var n = stamp;
                if (W && n - W <= 3e3 && n - W >= 250) return ne(), c || s || k("cerrado"), void window.close();
                W && n - W < 250 || (ne(), W = n, (ee = document.createElement("div")).setAttribute("role", "status"), 
                ee.style.cssText = "position:fixed;left:50%;bottom:16%;transform:translateX(-50%);background:#141a24;padding:14px 26px;color:white;border:1px solid #acb6c8;border-radius:12px;z-index:100;font:600 22px sans-serif", 
                ee.textContent = "Pulsa Atrás de nuevo para salir", document.body.appendChild(ee), 
                Y = setTimeout(ne, 3e3));
            }
        } else ne();
    }, !0), window.addEventListener("pagehide", ne), document.addEventListener("visibilitychange", function() {
        if(document.hidden){heldBack=0;ne();}
    }), document.addEventListener("visibilitychange", function() {
        document.hidden && c ? j("Preparación cancelada al ocultarse la app.") : document.hidden || $();
    }), window.addEventListener("pagehide", function() {
        !s && c && j("Preparación cancelada.");
    }), window.addEventListener("load", function() {
        g = !0, $();
    }), l && d && (E || !L) ? (h = !0, y = !0, a.textContent = E ? "Varios inicios recientes detectados. Confirma manualmente para evitar bucles de reinicio." : "No se puede guardar el registro de inicio. Confirma manualmente para abrir.", 
    X(), Z(), i.focus(), document.hidden || Q()) : l && d ? (a.textContent = "Preparando la aplicación…", 
    document.hidden || Q(), $()) : (h = !0, Z(), a.textContent = "Falta soporte del motor o del servicio local.", 
    X(), i.focus());
}();