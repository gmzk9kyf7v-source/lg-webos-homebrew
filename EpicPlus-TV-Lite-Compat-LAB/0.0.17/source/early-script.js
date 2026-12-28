!function(e) {
    "use strict";
    if (e.top === e && "https://epictvparaiphone.top" === e.location.origin && !Object.prototype.hasOwnProperty.call(e, "__epicCompatLab")) {
        var t = {}, n = Object.getOwnPropertyDescriptor(Node.prototype, "nodeType").get;
        "function" == typeof DocumentFragment.prototype.append && (o(Element.prototype, "replaceChildren", r, "Element.replaceChildren", !0), 
        o(Document.prototype, "replaceChildren", r, "Document.replaceChildren", !0), o(DocumentFragment.prototype, "replaceChildren", r, "DocumentFragment.replaceChildren", !0)), 
        l.prototype = Object.create(Error.prototype, {
            constructor: {
                value: l,
                writable: !0,
                configurable: !0
            },
            name: {
                value: "AggregateError",
                writable: !0,
                configurable: !0
            },
            message: {
                value: "",
                writable: !0,
                configurable: !0
            }
        }), Object.setPrototypeOf(l, Error), o(e, "AggregateError", l, "AggregateError", !1), 
        o(Promise, "any", function(t) {
            var n = this;
            return new n(function(a, i) {
                var r = 1, o = 0, l = [], c = n.resolve;
                if ("function" != typeof c) throw new TypeError("Promise.resolve is not callable");
                function s(t) {
                    var n = !1;
                    return function(a) {
                        n || (n = !0, l[t] = a, 0 === --r && i(new e.AggregateError(l, "All promises were rejected")));
                    };
                }
                for (var d of t) {
                    var u = o++;
                    l.push(void 0), r++, c.call(n, d).then(a, s(u));
                }
                0 === --r && i(new e.AggregateError(l, "All promises were rejected"));
            });
        }, "Promise.any", !1), t.requestVideoFrameCallback = "function" == typeof HTMLVideoElement.prototype.requestVideoFrameCallback ? "native" : "absent", 
        Object.freeze(t), Object.defineProperty(e, "__epicCompatLab", {
            value: t,
            configurable: !1
        });
    }
    function a() {
        return new DOMException("Invalid child hierarchy", "HierarchyRequestError");
    }
    function i(e) {
        return e.parentNode || 11 === e.nodeType && e.host || null;
    }
    function r() {
        var e = n.call(this);
        if (1 !== e && 9 !== e && 11 !== e) throw new TypeError("Illegal invocation");
        var t = 9 === e ? this : this.ownerDocument, r = 1 === arguments.length && function(e) {
            try {
                return n.call(e);
            } catch (e) {
                return 0;
            }
        }(arguments[0]) ? arguments[0] : t.createDocumentFragment();
        for (r === arguments[0] && 1 === arguments.length || DocumentFragment.prototype.append.apply(r, arguments), 
        function(e, t) {
            var r = n.call(e), o = n.call(t), l = e;
            if (1 !== r && 9 !== r && 11 !== r) throw new TypeError("Illegal invocation");
            for (;l; ) {
                if (l === t) throw a();
                l = i(l);
            }
            if ([ 1, 3, 4, 7, 8, 10, 11 ].indexOf(o) < 0) throw a();
            if (9 !== r && 10 === o) throw a();
            if (9 === r) {
                if (3 === o || 4 === o) throw a();
                if (11 === o) for (var c = 0, s = t.firstChild; s; s = s.nextSibling) if (1 === s.nodeType && c++, 
                3 === s.nodeType || 4 === s.nodeType || c > 1) throw a();
            }
        }(this, r); this.firstChild; ) Node.prototype.removeChild.call(this, this.firstChild);
        Node.prototype.appendChild.call(this, r);
    }
    function o(e, n, a, i, r) {
        if ("function" != typeof e[n]) try {
            Object.defineProperty(e, n, {
                value: a,
                writable: !0,
                configurable: !0,
                enumerable: !!r
            }), t[i] = "function" == typeof e[n] ? "polyfill" : "failed";
        } catch (e) {
            t[i] = "failed";
        } else t[i] = "native";
    }
    function l(e, t) {
        var n = new.target || l, a = Reflect.construct(Error, arguments.length > 1 && void 0 !== t ? [ t ] : [], n), i = [];
        for (var r of e) i.push(r);
        return Object.defineProperty(a, "errors", {
            value: i,
            configurable: !0,
            writable: !0
        }), a;
    }
}(window), function(e, t) {
    "use strict";
    if (e.top === e && "https://epictvparaiphone.top" === location.origin && !e.__epicTV004) {
        var n = {
            styles: 0,
            ratios: 0,
            selectorFallback: 0,
            wheel: 0,
            drag: 0,
            ok: 0,
            arrows: 0,
            nativeClicks: 0,
            mediaErrors: 0,
            mediaEvents: 0,
            autoplayDenied: 0,
            autoplayRetry: 0,
            imagesOK: 0,
            imagesError: 0,
            jsErrors: 0,
            netErrors: 0,
            http: {},
            layoutRuns: 0,
            fullRatios: 0,
            ratioReads: 0,
            relationRuns: 0,
            rawKeys: 0, arrowQueued:0, arrowRepeated:0, arrowExpired:0, arrowCancelled:0, arrowOverflow:0, orderedConfirm:0, wheelOverflow:0, freezes:0, resumes:0,
            rawWheels: 0,
            rawOK: 0,
            rawRelease: 0,
            nativeWheel: 0,
            nativeKeys: 0,
            modeSwitches: 0,
            deferred: 0,
            pruned: 0
        }, a = [], i = !1, r = !1, o = 600;
        n.backgroundMedia=n.backgroundCatalogue=n.budgetYields=n.releasedSlots=n.hlsList=n.hlsSegment=n.hlsOther=0;
        var ratioCache = new WeakMap(), ratioJob = null, ratioTimer = 0, ratioOverflow = false, ratioScrollTimer = 0;
        var sectionSelector = "#vista-inicio,#vista-vivo,#vista-canales,#vista-pelis,#vista-buscar,#vista-perfil";
        n.ratioSlices = n.ratioHidden = n.ratioEvicted = n.ratioScroll = n.focusSamples = 0;
        n.focusReads = n.focusLocal = n.wheelMerged = n.wheelBatches = n.geometrySuspends = n.geometryResumes = n.mutationBatches = n.mutationRecords = n.focusHidden = n.httpKinds = n.relationQueries = n.ratioTreeQueries = n.mediaMerged = n.noopResize = 0;
        var l = Je("aspect-ratio", "2 / 1"), c = Je("inset", "0px"), s = Je("height", "100dvh"), d = Ye(":is(html, body)"), u = Ye("html:has(body)"), p = Je("content-visibility", "auto");
        if (!d) try {
            var f = Document.prototype.querySelectorAll;
            Object.defineProperty(Document.prototype, "querySelectorAll", {
                configurable: !0,
                writable: !0,
                value: function(e) {
                    return ":is(#vista-vivo, #vista-inicio) .tarjeta" === e ? (Be("selectorFallback"), 
                    f.call(this, "#vista-vivo .tarjeta, #vista-inicio .tarjeta")) : f.apply(this, arguments);
                }
            });
        } catch (e) {
            Xe("selector no adaptable");
        }
        var m = [ [ "> .poster:not([hidden])", ".pantalla" ], [ "button", ".tapa" ], [ ".datos.fuera", ".pantalla" ], [ ".reintentar", ".tapa" ], [ "#caja:not([hidden])", "html" ], [ "> .hoja.paises", ".velo" ], [ "> .hoja.filtro", ".velo" ], [ "> .hoja.selector-pais", ".velo" ], [ "#tira-envivo:not([hidden])", "html" ], [ ".bi", ".hueco" ], [ ".equipos", ".datos" ], [ "+ .equipos", ".fila-partido" ], [ ".son", ".canal-fila" ] ], v = {}, h = ".canal-logo,.tt-img,.pantalla,.pn-hero,.pn-tarjeta,.pn-cover,.rep-cap .foto,.pn-cap .foto,.peli img,.peli-ficha .fondo,.rueda .hueco,.arcade-hoja", g = m.map(function(e) {
            return e[1];
        }).filter(function(e, t, n) {
            return "html" !== e && n.indexOf(e) === t;
        }).join(","), y = m.map(function(e) {
            return e[0].replace(/^[>+] /, "").replace(/:not\(\[hidden\]\)/g, "");
        }).filter(function(e) {
            return "button" !== e;
        }).join(","), b = g + "," + y, w = new Set(((h + "," + b).match(/\.[a-zA-Z0-9_-]+/g) || []).map(function(e) {
            return e.slice(1);
        })), x = new WeakMap, E = new Map, S = new Set, C = null, T = !1, M = !0, k = !0, D = !0, j = null, L = 0, O = !1, P = 0, A = '/* Own TV-only styling. No media elements or media configuration are modified. */\n@media (min-width:1000px){\nhtml.tele #barra-tele{box-sizing:border-box!important;width:var(--epic-tv-bar,66.6667vw)!important;max-width:calc(100vw - 64px)!important;padding:calc(12px * var(--epic-tv-scale,1)) calc(18px * var(--epic-tv-scale,1))!important;background:rgba(20,25,36,.94)!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}\nhtml.tele #barra-tele .bt{font-size:calc(22px * var(--epic-tv-text-scale,1))!important;line-height:1.2!important;min-width:0!important;padding:4px 0!important;gap:4px!important}\nhtml.tele #barra-tele .bt svg{width:calc(46px * var(--epic-tv-scale,1))!important;height:calc(46px * var(--epic-tv-scale,1))!important}\nhtml.tele:not(.grande):not(.con-juego) body{padding-bottom:calc(154px * var(--epic-tv-scale,1) + var(--abajo,0px))!important}\nhtml.tele #vista-inicio > .rueda:not(.abierta),html.tele #pn-cuerpo > .rueda:not(.abierta),html.tele #vista-canales > .rueda:not(.abierta),html.tele #vista-buscar > .rueda:not(.abierta),html.tele #vista-inicio > a.hueco,html.tele #pn-cuerpo > a.hueco,html.tele #vista-canales > a.hueco,html.tele #vista-buscar > a.hueco{display:none!important}\nhtml.tele #tira-envivo > .rueda:not(.abierta),html.tele #tira-envivo > a.hueco,html.tele #vista-vivo > .rueda:not(.abierta),html.tele #vista-vivo > a.hueco{display:none!important}\nhtml.tele .pn-carril:not(.pn-sinfin){padding-top:6px;padding-bottom:6px}\nhtml.tele .pn-carril:not(.pn-sinfin) > .pn-carta,html.tele .pn-carril:not(.pn-sinfin) > .pn-top{width:calc(220px * var(--epic-tv-scale,1))!important;flex:0 0 calc(220px * var(--epic-tv-scale,1))!important;padding:0!important;margin-right:12px!important}\nhtml.tele .pn-carril:not(.pn-sinfin) > .pn-carta .pn-cover,html.tele .pn-carril:not(.pn-sinfin) > .pn-top .pn-cover{width:calc(220px * var(--epic-tv-scale,1))!important;height:calc(330px * var(--epic-tv-scale,1))!important;box-sizing:border-box!important}\nhtml.tele .pn-carril:not(.pn-sinfin) .pn-n,html.tele .pn-rejilla .pn-n,html.tele .peli .n{font-size:calc(18px * var(--epic-tv-text-scale,1))!important;line-height:1.25!important}\nhtml.tele .pn-carril:not(.pn-sinfin) .pn-a,html.tele .pn-rejilla .pn-a,html.tele .peli .a{font-size:calc(15px * var(--epic-tv-text-scale,1))!important}\nhtml.tele .pn-carril:not(.pn-sinfin) > .pn-top{display:flex!important;flex-direction:column!important;align-items:flex-start!important;justify-content:flex-start!important}\nhtml.tele .pn-carril:not(.pn-sinfin) > .pn-top .pn-num{width:100%!important;height:calc(70px * var(--epic-tv-scale,1))!important;font-size:calc(72px * var(--epic-tv-scale,1))!important;line-height:.9!important;margin:0 0 6px!important;padding-left:4px!important;align-items:end!important}\nhtml.tele .pn-carril:not(.pn-sinfin) > .pn-top .pn-num .a{-webkit-text-stroke-width:2.5px!important}\nhtml.tele .pn-carril:not(.pn-sinfin) > .pn-top .pn-n{width:100%!important}\nhtml.tele .pn-carril:not(.pn-sinfin) .pn-rayita{width:calc(100% - 24px)!important}\nhtml.tele .pn-rejilla,html.tele .peli-rejilla{grid-template-columns:repeat(auto-fill,minmax(calc(220px * var(--epic-tv-scale,1)),1fr))!important;gap:16px!important;padding-top:6px}\nhtml.tele .pn-rejilla .pn-carta,html.tele .peli-rejilla .peli{width:100%!important;min-width:0!important}\nhtml.tele .pn-rejilla .pn-cover,html.tele .peli-rejilla .peli img{width:100%!important;height:var(--epic-tv-h,auto)!important;aspect-ratio:2/3;--epic-tv-ratio:0.6666667}\nhtml.tele .peli-carril .peli{width:calc(220px * var(--epic-tv-scale,1))!important;margin-right:12px!important}\nhtml.tele .peli-carril .peli img{width:100%!important;height:calc(330px * var(--epic-tv-scale,1))!important;object-fit:cover}\nhtml.tele .pn-cap .foto{width:calc(250px * var(--epic-tv-scale,1))!important}\nhtml.tele #vista-inicio .fila-inicio .canal-ficha,html.tele #vista-canales .fila-inicio .canal-ficha,html.tele #vista-buscar .fila-inicio .canal-ficha{width:calc(300px * var(--epic-tv-scale,1))!important;flex:0 0 calc(300px * var(--epic-tv-scale,1))!important;margin-right:12px!important}\nhtml.tele #vista-inicio .rejilla-canales{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:18px!important}\nhtml.tele #vista-canales .rejilla-canales,html.tele #vista-buscar .rejilla-canales{grid-template-columns:repeat(auto-fill,minmax(calc(420px * var(--epic-tv-scale,1)),1fr))!important;gap:18px!important}\nhtml.tele #heroe-botones .hb,html.tele .hc-botones .hb{height:calc(52px * var(--epic-tv-scale,1))!important;font-size:calc(19px * var(--epic-tv-text-scale,1))!important;padding:0 calc(27px * var(--epic-tv-scale,1))!important}\nhtml.tele .pn-cbotones button{height:calc(45px * var(--epic-tv-scale,1))!important;font-size:calc(17px * var(--epic-tv-text-scale,1))!important;padding:0 calc(20px * var(--epic-tv-scale,1))!important}\nhtml.tele .pn-acciones .boton{min-height:calc(46px * var(--epic-tv-scale,1))!important;font-size:calc(17px * var(--epic-tv-text-scale,1))!important}\nhtml.tele #heroe-botones .hb svg,html.tele .hc-botones .hb svg,html.tele .pn-cbotones button svg{width:calc(23px * var(--epic-tv-scale,1))!important;height:calc(23px * var(--epic-tv-scale,1))!important}\nhtml.tele #bienvenida > *{animation-duration:0.01ms!important;animation-delay:0ms!important}\nhtml.tele #vista-canales .canal-logo,html.tele #vista-buscar .canal-logo,html.tele #vista-inicio .canal-logo{aspect-ratio:2/1;--epic-tv-ratio:2;height:var(--epic-tv-h,auto)!important}\nhtml.tele #vista-canales .canal-nombre,html.tele #vista-inicio .canal-nombre,html.tele #vista-buscar .canal-nombre{font-size:calc(19px * var(--epic-tv-text-scale,1))!important;line-height:1.25!important}\nhtml.tele #vista-vivo .tarjeta.tt,html.tele #vista-inicio .tarjeta.tt,html.tele #vista-buscar .tarjeta.tt,html.tele #tira-envivo .tarjeta.tt{width:calc(340px * var(--epic-tv-scale,1))!important;flex:0 0 calc(340px * var(--epic-tv-scale,1))!important}\nhtml.tele #vista-vivo .tt-img,html.tele #vista-inicio .tt-img,html.tele #vista-buscar .tt-img,html.tele #tira-envivo .tt-img{width:100%!important;height:calc(176px * var(--epic-tv-scale,1))!important}\nhtml.tele #vista-vivo .tt-nombre,html.tele #vista-inicio .tt-nombre,html.tele #vista-buscar .tt-nombre,html.tele #tira-envivo .tt-nombre{font-size:calc(19px * var(--epic-tv-text-scale,1))!important;line-height:1.25!important}\nhtml.tele #vista-vivo .tt-estado,html.tele #vista-inicio .tt-estado,html.tele #vista-buscar .tt-estado,html.tele #tira-envivo .tt-estado,html.tele #vista-vivo .tt-realce,html.tele #vista-inicio .tt-realce,html.tele #vista-buscar .tt-realce{font-size:calc(15px * var(--epic-tv-text-scale,1))!important}\nhtml.tele #vista-vivo .tarjeta:not(.tt) .partido,html.tele #vista-buscar .tarjeta:not(.tt) .partido{font-size:calc(20px * var(--epic-tv-text-scale,1))!important}\nhtml.tele #vista-vivo .tarjeta:not(.tt),html.tele #vista-buscar .tarjeta:not(.tt){padding:calc(13px * var(--epic-tv-scale,1)) calc(16px * var(--epic-tv-scale,1))!important}\nhtml.tele #vista-perfil .perfil-fila{font-size:calc(19px * var(--epic-tv-text-scale,1))!important;min-height:calc(62px * var(--epic-tv-scale,1))!important}\nhtml.tele #vista-perfil .titulo-fila{font-size:calc(20px * var(--epic-tv-text-scale,1))!important}\nhtml.tele #vista-perfil .sub-fila,html.tele #vista-perfil .perfil-seccion{font-size:calc(16px * var(--epic-tv-text-scale,1))!important}\nhtml.tele #vista-perfil .dibujo-fila{width:calc(28px * var(--epic-tv-scale,1))!important;height:calc(28px * var(--epic-tv-scale,1))!important}\nhtml.tele #consulta{font-size:calc(21px * var(--epic-tv-text-scale,1))!important}\nhtml.tele .carril-tele,html.tele .peli-carril,html.tele .rejilla-canales{padding-top:6px;padding-bottom:6px}\nhtml.tele[data-epic-virtual="yes"] .pn-sinfin{zoom:var(--epic-tv-virtual-zoom,1);box-sizing:border-box!important;width:100%!important;gap:0!important;padding:6px 18px!important;scroll-padding:0 18px!important;min-height:236px!important}\nhtml.tele[data-epic-virtual="yes"] .pn-sinfin > .pn-carta{width:120px!important;flex:0 0 120px!important;padding:0!important;margin:0 10px 0 0!important}\nhtml.tele[data-epic-virtual="yes"] .pn-sinfin > .pn-carta .pn-cover{width:120px!important;height:180px!important}\nhtml.tele[data-epic-virtual="yes"] .pn-sinfin > .pn-carta .pn-n{font-size:13px!important}\nhtml.tele[data-epic-virtual="yes"] .pn-sinfin > .pn-carta .pn-a{font-size:11px!important}\nhtml.tele[data-epic-virtual="yes"] .pn-sinfin > .pn-hueco{margin:0 10px 0 0!important}\nhtml.tele [data-epic-focus]{outline:3px solid #d6ff4c!important;outline-offset:2px!important}\nhtml.tele [data-epic-focus].pn-carta,html.tele [data-epic-focus].pn-top,html.tele [data-epic-focus].canal-ficha,html.tele [data-epic-focus].tarjeta.tt{outline-offset:1px!important}\nhtml.tele [data-epic-focus].pn-carta .pn-cover,html.tele [data-epic-focus].pn-top .pn-cover,html.tele [data-epic-focus].canal-ficha .canal-logo,html.tele [data-epic-focus].tarjeta.tt .tt-img{outline:2px solid #d6ff4c!important;outline-offset:-2px!important}\n}\n';
        A += "\n@media (min-width:1000px){\nhtml.tele.tvc .cc-mas,html.tele.tvc .cc-mas.abierto{max-height:none!important;transition:none!important}\nhtml.tele.tvc .cc-mas .otros-flecha{visibility:hidden!important}\nhtml.tele.tvc .cc .cc-mas-tarjeta{width:calc(200px * var(--epic-tv-scale,1))!important}\nhtml.tele.tvc .cc-mas-tarjeta .canal-cuadro{width:100%!important;height:calc(100px * var(--epic-tv-scale,1))!important}\nhtml.tele.tvc .cc-mas-tarjeta .canal-cuadro img{max-width:90%!important;max-height:90%!important;object-fit:contain!important}\nhtml.tele.tvc .cc-mas-tarjeta > span{font-size:calc(15px * var(--epic-tv-text-scale,1))!important}\nhtml.tele.tvc .cc .cc-mas-titulo{font-size:calc(18px * var(--epic-tv-scale,1))!important}\nhtml.tele .rep{--epic-rep-s:var(--epic-tv-text-scale,1)}\nhtml.tele .rep .rep-titulo{font-size:calc(28px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-datos{font-size:calc(21px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-arriba{gap:calc(18px * var(--epic-rep-s))!important;min-height:calc(64px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-atras{height:calc(54px * var(--epic-rep-s))!important;width:calc(54px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-atras svg{width:calc(30px * var(--epic-rep-s))!important;height:calc(30px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-fila{height:calc(64px * var(--epic-rep-s))!important;bottom:calc(12px * var(--epic-rep-s))!important;gap:calc(14px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-accion{font-size:calc(21px * var(--epic-rep-s))!important;height:calc(56px * var(--epic-rep-s))!important;padding:0 calc(16px * var(--epic-rep-s))!important;gap:calc(10px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-accion svg{width:calc(30px * var(--epic-rep-s))!important;height:calc(30px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-barra,html.tele .rep .rep-queda{bottom:calc(82px * var(--epic-rep-s))!important;height:calc(48px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-queda{font-size:calc(20px * var(--epic-rep-s))!important;line-height:calc(48px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-barra{right:calc(var(--lado) + 100px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-pausa{width:calc(62px * var(--epic-rep-s))!important;height:calc(62px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-pausa svg{width:calc(34px * var(--epic-rep-s))!important;height:calc(34px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-salto,html.tele .rep .rep-salto svg{width:calc(84px * var(--epic-rep-s))!important;height:calc(84px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-salto span{font-size:calc(16px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-temporada{font-size:calc(21px * var(--epic-rep-s))!important;height:calc(52px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-op{font-size:calc(21px * var(--epic-rep-s))!important;min-height:calc(52px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-cap .nom{font-size:calc(21px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-cap .det{font-size:calc(18px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-sig .rep-b{font-size:calc(21px * var(--epic-rep-s))!important;height:calc(56px * var(--epic-rep-s))!important}\nhtml.tele .rep.ver .rep-sig{bottom:calc(140px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-x{width:calc(56px * var(--epic-rep-s))!important;height:calc(56px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-x svg{width:calc(32px * var(--epic-rep-s))!important;height:calc(32px * var(--epic-rep-s))!important}\nhtml.tele .rep button:focus-visible,html.tele.tvc .cc button:focus-visible{outline:3px solid #d6ff4c!important;outline-offset:3px!important}\nhtml.tele .rep button[data-epic-focus],html.tele.tvc .cc button[data-epic-focus]{outline:3px solid #d6ff4c!important;outline-offset:3px!important}\n}\n";
        A += "\n@media (min-width:1000px){\nhtml.tele[data-epic-cover-fit=\"contain\"] .pn-cover > img,html.tele[data-epic-cover-fit=\"contain\"] .peli img,html.tele[data-epic-cover-fit=\"contain\"] .rep-cap .foto img{object-fit:contain!important}\nhtml.tele[data-epic-cover-fit=\"cover\"] .pn-cover > img,html.tele[data-epic-cover-fit=\"cover\"] .peli img,html.tele[data-epic-cover-fit=\"cover\"] .rep-cap .foto img{object-fit:cover!important}\nhtml.tele #barra-tele .bt svg{width:calc(46px * var(--epic-tv-text-scale,1))!important;height:calc(46px * var(--epic-tv-text-scale,1))!important}\nhtml.tele .rep .rep-col h3{font-size:calc(26px * var(--epic-rep-s))!important}\nhtml.tele .rep .rep-col h4{font-size:calc(20px * var(--epic-rep-s))!important}\n}\n";
        p && u && l && (A += "\n@media (min-width:1000px){html.tele .pn-carril:not(.pn-sinfin) > .pn-carta:not(:focus-within) .pn-cover:has(> img):not(:has(video,audio,iframe,canvas,object,embed,button,input,[contenteditable])),html.tele .pn-carril:not(.pn-sinfin) > .pn-top:not(:focus-within) .pn-cover:has(> img):not(:has(video,audio,iframe,canvas,object,embed,button,input,[contenteditable])){content-visibility:auto}}");
        var z = 0, V = 0, N = "", R = 0, _ = Je("zoom", "1.5"), F = "auto";
        at();
        var W = [ "auto", "compact", "balanced", "large" ], H = "__epic_own_ui_profile_v008", I = "auto", visualText=100, visualFit="contain", visualKey="__epic_own_visual_v015", q = W.indexOf(e.__epicTVProfile008) > 0, K = q ? e.__epicTVProfile008 : "balanced";
        try {
            var B = localStorage.getItem(H);
            W.indexOf(B) >= 0 && (I = B);
            var prefs=JSON.parse(localStorage.getItem(visualKey)||"null");
            if(prefs&&[85,90,95,100,105,110,115,120,125].indexOf(prefs.text)>=0)visualText=prefs.text;
            if(prefs&&["contain","cover","original"].indexOf(prefs.fit)>=0)visualFit=prefs.fit;
        } catch (e) {}
        "loading" === t.readyState ? t.addEventListener("DOMContentLoaded", lt, {
            once: !0
        }) : lt();
        var X = e.devicePixelRatio;
        e.addEventListener("resize", function() {
            clearTimeout(R);if(i||r||t.hidden)return;R = setTimeout(function() {
                if (!i && !r&&!t.hidden) {
                    var changed = ot(), n = e.devicePixelRatio;
                    if(changed&&cssPlayer)dt();
                    changed || n !== X || !C ? (D = k = !0, vt()) : Be("noopResize"), X = n;
                }
            }, 50);
        });
        var J = "inicio", Y = !1, Q = null, cssPlayer = false, scopeWatcher=null, watchedRoot=null, U = !1, $ = null, G = new Set((b.match(/\.[a-zA-Z0-9_-]+/g) || []).map(function(e) {
            return e.slice(1);
        }));
        l && d && u && s && c || (l || "function" != typeof ResizeObserver || (C = new ResizeObserver(function(e) {
            if (!(!O || i || r || t.hidden || D)) {
                for (var n = 0; n < e.length; n++) {
                    var a = e[n].target, l = E.get(a);
                    l && ut(a) ? (U = !0, Be("deferred")) : l && !S.has(a) && S.size < o && a.offsetWidth !== l.w && S.add(a);
                }
                S.size && vt();
            }
        })), "function" == typeof MutationObserver && (j = new MutationObserver(function(e) {
            if (O && !i && !r && !t.hidden) {
                Be("mutationBatches"), n.mutationRecords = Math.min(1e6, n.mutationRecords + e.length);
                var a = !1, o = 0;
                pruneRemembered();
                he && !he.isConnected && (he = null, Mt(null)), Ke && !Ke.isConnected && (qt(Ke, "retirado"), 
                Qt()), (Q && !Q.isConnected || $ && !$.isConnected) && ($ && !$.isConnected && qt($, "retirado"), 
                dt());
                for (var c = 0; c < e.length; c++) {
                    var s = e[c], d = s.target;
                    if (c >= 1e3) {
                        M = k = D = !0, a = !0;
                        break;
                    }
                    if ("characterData" !== s.type || Qe(d.parentElement, "style")) if (Qe(d, "style") || "characterData" === s.type && Qe(d.parentElement, "style")) {
                        var u = Qe(d, "style") ? d : d.parentElement;
                        x.get(u) !== u.textContent && (M = !0, a = !0);
                    } else if ("characterData" !== s.type) if ("attributes" === s.type) {
                        if (s.oldValue === d.getAttribute(s.attributeName)) continue;
                        if ("hidden" === s.attributeName && Qe(d, sectionSelector) ||
                            "class" === s.attributeName && Qe(d, sectionSelector)) {
                            if(cssPlayer&&Q&&ut(d)){U=true;Be("deferred");continue;}
                            D = !0; a = !0; continue;
                        }
                        if ((d === t.documentElement && "class"===s.attributeName) || Q===d && (s.attributeName==="hidden" || s.attributeName==="class") || Q && d.contains(Q) && s.attributeName==="hidden") dt();
                        if (deferCatalogue(d)){U=true;Be("backgroundCatalogue");continue;}
                        if (Q && ut(d) && !d.contains(Q) && d!==t.documentElement && d!==t.body && !Qe(d,"style")) {
                            if(ht(d,h)||E.has(d)||ratioCache.has(d)||bt(s)){U=true;Be("deferred");}
                            continue;
                        }
                        if (d === t.documentElement || d === t.body || "id" === s.attributeName && ([ "caja", "tira-envivo" ].indexOf(s.oldValue) >= 0 || Qe(d, "#caja,#tira-envivo"))) {
                            k = D = !0, a = !0;
                            continue;
                        }
                        if (bt(s) || "hidden" === s.attributeName && (ht(d, b) || Ue(d, g) || Qe(d, "#caja,#tira-envivo")) || "id" === s.attributeName && ht(d, b)) {
                            k = D = !0, a = !0;
                            continue;
                        }
                        if (!l) if (Q && ut(d)) (ht(d, h) || (E.has(d) || ratioCache.has(d)) || "class" === s.attributeName && s.oldValue && s.oldValue.split(/\s+/).some(function(e) {
                            return w.has(e);
                        })) && (U = !0, Be("deferred")); else if (D) a = !0; else {
                            var p = gt(d);
                            (Qe(d, h) || p.length || (E.has(d) || ratioCache.has(d)) || "class" === s.attributeName && s.oldValue && s.oldValue.split(/\s+/).some(function(e) {
                                return w.has(e);
                            })) && yt(d, !0, p) && (a = !0);
                        }
                        !l && wt(d) && (a = !0);
                    } else {
                        var f = [ s.addedNodes, s.removedNodes ], m = void 0, v = !1;
                        if(deferCatalogue(d)&&s.addedNodes.length+s.removedNodes.length<=1500){
                            var backgroundStyle=false;
                            for(var side=0;side<2&&!backgroundStyle;side++)for(var idx=0;idx<f[side].length;idx++)if(ht(f[side][idx],'style,.velo,dialog,[aria-modal="true"],#peli-pantalla,#caja')){backgroundStyle=true;break;}
                            if(!backgroundStyle){U=true;Be("backgroundCatalogue");continue;}
                        }
                        if ((o += s.addedNodes.length + s.removedNodes.length) > 1500) {
                            M = k = D = !0, a = !0;
                            break;
                        }
                        for (var y = 0; y < 2; y++) for (var S = 0; S < f[y].length; S++) {
                            var C = f[y][S];
                            1 === C.nodeType && (ht(C, "style") && (M = !0, a = !0), void 0 === m && (m = !!Ue(d, g), 
                            v = !!Ue(d, ".tapa")), m || ht(C, b) || v && ht(C, "button") ? (k = D = !0, a = !0) : Q && ut(d) && ut(C) ? !l && (ht(C, h) || (E.has(C) || ratioCache.has(C)) || 1 === y && C.childElementCount) && pt(C, 1 === y) : yt(C, 1 === y) && (a = !0));
                        }
                    }
                }
                a && vt();
            }
        })), Et(), !l && t.addEventListener("scroll", onRatioScroll, {capture:true, passive:true}), t.addEventListener("DOMContentLoaded", function() {
            M = k = D = !0, clearTimeout(L), mt();
        }), t.addEventListener("visibilitychange", function() {
            t.hidden ? xt() : (Et(), dt(), M = D = k = !0, vt());
        }), vt()), t.addEventListener("DOMContentLoaded", function() {
            Y = !0, dt();
        }), "loading" !== t.readyState && (Y = !0, dt()), [ "fullscreenchange", "webkitfullscreenchange" ].forEach(function(e) {
            t.addEventListener(e, function() {
                dt();
            });
        }), [ "playing", "pause", "ended", "emptied", "loadedmetadata" ].forEach(function(e) {
            t.addEventListener(e, function(e) {
                if(e.target && "VIDEO" === e.target.tagName){
                    if(deferCatalogue(e.target)){Be("backgroundMedia");return;}
                    dt(e.target);
                }
            }, !0);
        });
        var Z = 'input,textarea,select,form,[contenteditable="true"],[role="textbox"],[role="slider"],iframe', ee = 'button:not([disabled]),a[href],[role="button"],[tabindex]:not([tabindex="-1"]),.canal-ficha,.tarjeta,.peli,[onclick]', te = '.velo.centro.bloqueo,[data-epic-compat-report],dialog[open],[aria-modal="true"]:not(.pn-ficha)', ne = null, ae = null, ie = 0, re = null, oe = 0, le = 0, ce = null, se = 0, wheelJobs = [], frozen = false, fe = 0, arrowQueue = [], heldArrows = new Map(), gridIndices = new WeakMap(), focusRevision = 0, ownArrow = false, lastOwnFocus = null, orderedOK = null, orderedOKTimer=0, me = 0, ve = "", he = null, ge = null, ye = !1, be = "function" == typeof PointerEvent;
        if (e.addEventListener("wheel", Pt, {
            capture: !0,
            passive: !0
        }), e.addEventListener("mousewheel", Pt, {
            capture: !0,
            passive: !0
        }), e.addEventListener(be ? "pointerdown" : "mousedown", function(e) {
            kt(e), e.isTrusted && cancelArrows(), he = null, ye = !1, Mt(null), !e.isTrusted || e.defaultPrevented || 0 !== e.button || e.pointerType && "mouse" !== e.pointerType || Dt(e.target) || Ue(e.target, ee) || Ue(e.target, ".rueda,.pn-car,.pantalla,.rep-barra") || !jt(e.target, 0, 1) && !jt(e.target, 0, -1) || (ae = {
                node: e.target,
                x: e.clientX,
                y: e.clientY,
                last: e.clientY,
                moved: !1
            });
        }, !0), e.addEventListener(be ? "pointermove" : "mousemove", function(e) {
            if (kt(e), ae && e.isTrusted && !e.defaultPrevented) if (0 !== e.buttons) {
                var t = e.clientX - ae.x, n = e.clientY - ae.y;
                !ae.moved && (Math.abs(n) < 14 || Math.abs(t) > Math.abs(n)) || Ot(ae.node, 0, ae.last - e.clientY) && (ae.moved = !0, 
                ae.last = e.clientY, e.cancelable && e.preventDefault(), Be("drag"));
            } else ae = null;
        }, {
            capture: !0,
            passive: !1
        }), e.addEventListener(be ? "pointerup" : "mouseup", function() {
            ae && ae.moved && (ie = Date.now(), re = ae.node, clearTimeout(oe), oe = setTimeout(function() {
                ie = 0, re = null;
            }, 250)), ae = null;
        }, !0), be && e.addEventListener("pointercancel", function() {
            ae = null;
        }, !0), e.addEventListener("blur", _t), t.addEventListener("visibilitychange", function() {
            if(t.hidden){clearTimeout(R);_t();watchPlayerScope(null);pruneRemembered();}else if(!i&&!r){if(ot()){D=k=true;vt();}dt();}
        }), t.addEventListener("focusin", function(e) {
            if (!ownArrow) focusRevision++;
            if (ye) {
                var t = At(e.target);
                Mt(t), t && (he = t);
            }
        }), e.addEventListener("click", function(e) {
            if(e.isTrusted && orderedOK && orderedOK.stale && orderedOK.stale !== orderedOK.node &&
                (e.target===orderedOK.stale || orderedOK.stale.contains(e.target))){
                e.preventDefault();e.stopImmediatePropagation();return;
            }
            le = (le + 1) % 1e6, e.isTrusted && (Be("nativeClicks"), ie && Date.now() - ie < 220 && re && (re === e.target || re.contains(e.target)) && (ie = 0, 
            re = null, e.cancelable && e.preventDefault(), e.stopImmediatePropagation()));
        }, !0), e.addEventListener("keydown", function(e) {
            if (e.isTrusted) {
                var n = Rt(e);
                if(orderedOK && orderedOK.release && (n===13||n>=37&&n<=40))finishOrderedOK();
                if (!(13 !== n && (n < 37 || n > 40) || (Be("rawKeys"), 13 === n && Be("rawOK"), 
                i || r || t.hidden || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || Ct(e.target) || Ct(t.activeElement)))) {
                    var a = Vt(), pc=playerControls(); if(a&&pc&&!a.contains(pc))pc=null; var o = pc || a && (Qe(a, ".pn-ficha") ? a : a.querySelector(".pn-ficha"));
                    if(!a&&cssPlayer&&Q&&!pc){if(t.activeElement!==t.body&&t.activeElement!==t.documentElement&&!Q.contains(t.activeElement)){e.preventDefault();e.stopImmediatePropagation();}return;}
                    if (!a || o) {
                        var l = !ne || Date.now() - ne.t > 3e4 ? null : t.elementFromPoint(ne.x, ne.y), c = t.activeElement;
                        if (o && l && !o.contains(l) && (l = null), o && !o.contains(c) && 13 === n) return e.preventDefault(), 
                        void e.stopImmediatePropagation();
                        var s = At(l), d = o && !o.contains(c) ? null : At(c);
                        if ((!l || !St(l) || he) && (!Qe(c, "video[controls],audio[controls]") || s || he)) {
                            if (13 === n) {
                                if (orderedOK || e.repeat || ce) return;
                                if (arrowQueue.length && !a && d && Qe(d, "button,.pn-carta,.canal-ficha,.tarjeta,.peli,#barra-tele .bt") && (he === c || arrowQueue[0].focus === c)) {
                                    // Previous keydown events have finished dispatching. Reconcile their native
                                    // results before confirming, but leave the current trusted OK to the site.
                                    var scope=arrowScope(), serial=le, stale=At(e.target);
                                    while(arrowQueue.length){clearTimeout(fe);fe=0;runArrow();}
                                    var target=At(t.activeElement);
                                    if(scope!==arrowScope()||serial!==le||Vt()||Ct(t.activeElement)||!target)return;
                                    orderedOK={scope:scope,serial:le,revision:focusRevision,start:Date.now(),node:target,
                                        stale:stale,down:e,release:null};
                                    clearTimeout(orderedOKTimer);orderedOKTimer=setTimeout(function(){orderedOK=null;},550);
                                    return;
                                }
                                var u = he === c && d ? d : s || d;
                                if (!u || o && !o.contains(u)) return;
                                return ce = {
                                    node: u,
                                    focus: c,
                                    serial: le,
                                    down: e,
                                    t: Date.now()
                                }, clearTimeout(se), void (se = setTimeout(function() {
                                    ce = null;
                                }, 1700));
                            }
                            queueArrow(e, n, c, d || s, (l && !St(l) ? l : null) || d || s || o || t.body, o);
                        }
                    } else a.contains(t.activeElement) || (e.preventDefault(), e.stopImmediatePropagation());
                }
            }
        }, !0), e.addEventListener("keyup", function(e) {
            if (e.isTrusted) {
                var n = Rt(e);
                if (n >= 37 && n <= 40) heldArrows.delete(n);
                if (13 === n && orderedOK) {
                    Be("rawRelease");
                    orderedOK.release=e;
                    clearTimeout(orderedOKTimer);
                    orderedOKTimer=setTimeout(finishOrderedOK,35);
                    return;
                }
                if ((13 === n || n >= 37 && n <= 40) && Be("rawRelease"), ce && 13 === n) {
                    var a = ce;
                    ce = null, clearTimeout(se), !e.isTrusted || e.defaultPrevented || a.down.defaultPrevented || (se = setTimeout(function() {
                        if (!(i || r || t.hidden || a.down.defaultPrevented || e.defaultPrevented || le !== a.serial || Date.now() - a.t > 1800 || Ct(t.activeElement)) && At(a.node) && (t.activeElement === a.focus || t.activeElement === a.node)) {
                            var n = Vt();
                            if (!n || n.contains(a.node)) try {
                                a.node.click(), Be("ok");
                            } catch (e) {
                                Xe("OK no disponible");
                            }
                        }
                    }, 35));
                }
            }
        }, !0), "function" == typeof e.fetch) try {
            var we = e.fetch;
            e.fetch = function() {
                var e = we.apply(this, arguments);
                return e && "function" == typeof e.then && e.then(Wt, Ht), e;
            };
        } catch (e) {}
        if (e.XMLHttpRequest) try {
            var xe = XMLHttpRequest.prototype.send;
            XMLHttpRequest.prototype.send = function() {
                var e = this;
                e.addEventListener("loadend", It);
                try {
                    return xe.apply(e, arguments);
                } catch (t) {
                    throw e.removeEventListener("loadend", It), t;
                }
            };
        } catch (e) {}
        e.addEventListener("error", function(e) {
            var t = e.target;
            t && "IMG" === t.tagName ? Be("imagesError") : t && "VIDEO" === t.tagName ? (Be("mediaErrors"), 
            Xe("vídeo error " + (t.error ? t.error.code : "?"))) : e instanceof ErrorEvent && (Be("jsErrors"), 
            Xe("JS " + Ge(e.error)));
        }, !0), e.addEventListener("unhandledrejection", function(e) {
            Be("jsErrors"), Xe("promesa " + Ge(e.reason));
        }), t.addEventListener("load", function(e) {
            e.target && "IMG" === e.target.tagName && Be("imagesOK");
        }, !0);
        var Ee = [], Se = null, Ce = null, Te = 0, Me = 0, ke = "sin muestra", De = new WeakMap, je = new WeakMap, Le = new WeakSet, Oe = new WeakSet;
        if (e.HTMLMediaElement && "function" == typeof HTMLMediaElement.prototype.play) try {
            var Pe = HTMLMediaElement.prototype.play;
            HTMLMediaElement.prototype.play = function() {
                var e, t = this;
                try {
                    e = Pe.apply(t, arguments);
                } catch (e) {
                    throw Xe("play " + Ge(e)), e;
                }
                return "VIDEO" === t.tagName && (je.set(t, "pendiente"), e && "function" == typeof e.then && e.then(function() {
                    je.set(t, "ok");
                }, function(e) {
                    var n = Ge(e);
                    je.set(t, n), "NotAllowedError" === n && Be("autoplayDenied"), Xe("play " + n);
                })), e;
            };
        } catch (e) {}
        [ "loadstart", "loadedmetadata", "canplay", "playing", "waiting", "stalled", "pause", "ended", "emptied", "resize", "error" ].forEach(function(e) {
            t.addEventListener(e, function(t) {
                var n = t.target;
                n && "VIDEO" === n.tagName && (Be("mediaEvents"), function(e, t) {
                    if(Q&&!Q.contains(e))return null;
                    if ("waiting" !== t && "stalled" !== t) return De.delete(e), qt(e, t);
                    var n = Date.now(), a = De.get(e), i = [ t, e.currentTime, e.readyState, e.networkState, e.paused, e.videoWidth, e.videoHeight, e.error && e.error.code ].join("/");
                    if (!(a && a.state === i && n - a.at < 1e3)) return De.set(e, {
                        state: i,
                        at: n
                    }), Xe("vídeo " + t), qt(e, t);
                    Be("mediaMerged");
                    return null;
                }(n, e), ("waiting"===e||"stalled"===e||"error"===e)&&startIncident(n,e), "canplay" === e && Bt(n, !1));
            }, !0);
        }), e.addEventListener("click", Xt), e.addEventListener("keydown", function(e) {
            13 === e.keyCode && Xt(e);
        });
        var Ae, ze = "__epic_own_stability_v005", Ve = Date.now(), Ne = 0, Re = !1, _e = 0, Fe = 0, We = 0, He = null, Ie = null, qe = null, Ke = null;
        var incidentHint="sin evidencia repetida",incident=null, incidentTimer=0, incidentLastStart=null, incidentCount=0, incidentSamples=0, incidentLast=null, incidentResult="sin incidencias observadas", codecMemo=null;
        var webPhase=t.readyState==="loading"?"documento iniciado":"DOM disponible";
        t.addEventListener("DOMContentLoaded",function(){webPhase="DOM disponible";if(!t.hidden)Yt("activo");},{once:true});
        e.addEventListener("load",function(){webPhase="evento load recibido";},{once:true});
        if(t.readyState==="complete")webPhase="documento completo";
        Ae = function() {
            try {
                var e = localStorage.getItem(ze);
                if (!e || e.length > 512) return null;
                var t = JSON.parse(e);
                return !t || !Number.isFinite(t.start) || !Number.isFinite(t.last) || t.last < t.start || t.last > Date.now() + 6e4 || [ "inicio", "activo", "oculto", "pagehide" ].indexOf(t.state) < 0 ? null : {
                    start: t.start,
                    last: t.last,
                    state: t.state,
                    errors: Jt(t.errors),
                    work: Jt(t.work),
                    samples: Jt(t.samples),
                    stalls: Jt(t.stalls),
                    heap: "number" == typeof t.heap ? Jt(t.heap) : null,
                    version: typeof t.version==="string"&&/^0\.0\.\d{1,3}$/.test(t.version)?t.version:"anterior",
                    phase: ["documento iniciado","DOM disponible","evento load recibido","documento completo"].indexOf(t.phase)>=0?t.phase:"N/D",
                    incidents:Jt(t.incidents),shortSamples:Jt(t.shortSamples),
                    lastIncident:["sin incidencias observadas","evento de error multimedia","espera de datos o decodificación","avance de reloj y frames","reloj avanza sin avance de frames","avance sólo en descartes","reloj avanza; contador no concluyente","reloj lento y pocos datos","reloj lento con datos","medición no concluyente","datos no disponibles","transición del reproductor","oculto","salida"].indexOf(t.lastIncident)>=0?t.lastIncident:"N/D",
                    videoEvidence: t.videoEvidence&&/^[0-9]{1,5}×[0-9]{1,5}$/.test(t.videoEvidence.dim)&&Number.isFinite(t.videoEvidence.ready)&&Number.isFinite(t.videoEvidence.err)?{dim:t.videoEvidence.dim,ready:Math.max(0,Math.min(4,Math.round(t.videoEvidence.ready))),err:Math.max(0,Math.min(4,Math.round(t.videoEvidence.err)))}:null
                };
            } catch (e) {
                return null;
            }
        }(), [ "seeking", "seeked", "emptied", "loadstart", "ended", "pause" ].forEach(function(e) {
            t.addEventListener(e, function(e) {
                e.target === Ke && Qt();
                if(incident&&e.target===incident.video)cancelIncident("transición del reproductor");
            }, !0);
        }), Yt("inicio"), $t(), t.addEventListener("visibilitychange", function() {
            Qt(), t.hidden ? (cancelIncident("oculto"),clearTimeout(Ne), Yt("oculto")) : i || r || (Yt("activo"), $t());
        }), Object.defineProperty(e, "__epicTV004", {
            value: Object.freeze({
                snapshot: function(kind) {
                    var all=kind!=="media"&&kind!=="resources"&&kind!=="session", wantMedia=all||kind==="media", wantImages=all||kind==="resources";
                    if(wantMedia&&!j)dt();
                    for (var i = wantImages?$e("img"):[], r = 0, f = 0, m = 0, v = wantMedia?$e("video"):[], h = null, g = 0; g < i.length && g < o; g++) i[g].complete && i[g].naturalWidth > 0 ? r++ : i[g].complete && i[g].getAttribute("src") ? f++ : m++;
                    h = wantMedia?diagnosticVideo():null;
                    var hiddenVideo=!h&&v.length>0;
                    var w = v.length ? "vídeos " + v.length + " · ninguno visible en el área comprobada" : "sin elemento de vídeo", x = v.length ? "sin visible (no confirma imagen)" : "sin elemento";
                    // Keep the hidden player's scalar evidence explicitly labelled, without
                    // selecting it for the visible-player header or passive visible sample.
                    if(hiddenVideo){for(var ix=0;ix<v.length&&ix<30;ix++){if(v[ix].isConnected){if(!h)h=v[ix];if(ct(v[ix])){h=v[ix];break;}}}}
                    if (h) {
                        try {
                            var E = h.getBoundingClientRect(), S = getComputedStyle(h);
                            x = (hiddenVideo?"no visible · ":"") + Math.round(E.width) + "×" + Math.round(E.height) + " @ " + Math.round(E.left) + "," + Math.round(E.top) + " · " + S.display + "/" + S.visibility + " · opacidad " + S.opacity + " · audioTracks " + (h.audioTracks ? h.audioTracks.length : "N/D");
                        } catch (e) {}
                        var C = null, T = 0;
                        try {
                            C = h.getVideoPlaybackQuality ? h.getVideoPlaybackQuality() : null;
                        } catch (e) {}
                        try {
                            for (var M = h.buffered, k = h.currentTime, D = 0; D < M.length && D<20; D++) if (M.start(D) <= k && M.end(D) >= k) {
                                T = M.end(D) - k;
                                break;
                            }
                        } catch (e) {}
                        var L = C ? String(C.totalVideoFrames) + "/" + String(C.droppedVideoFrames) : "number" == typeof h.webkitDecodedFrameCount ? h.webkitDecodedFrameCount + "/" + (h.webkitDroppedFrameCount || 0) : "N/D";
                        w = "vídeos " + v.length + (hiddenVideo?" · ninguno visible en el área comprobada · datos de vídeo oculto: ":" · ") + h.videoWidth + "×" + h.videoHeight + " · " + (h.paused ? "pausa" : "activo") + " · ready/network " + h.readyState + "/" + h.networkState + " · error " + (h.error ? h.error.code : "—") + " · búfer " + T.toFixed(1) + "s · frames/desc " + L + " · play " + (je.get(h) || "no observado");
                    }
                    var P = "N/D", A = "N/D";
                    if(wantMedia)try {
                        if(!codecMemo){var N = t.createElement("video");
                        codecMemo = "H264 " + (N.canPlayType('video/mp4; codecs="avc1.42E01E"') || "no") + " · AAC " + (N.canPlayType('audio/mp4; codecs="mp4a.40.2"') || "no") + " · MSE AVC " + (e.MediaSource && MediaSource.isTypeSupported('video/mp4; codecs="avc1.42E01E"') ? "sí" : "no") + " · MSE AAC " + (e.MediaSource && MediaSource.isTypeSupported('audio/mp4; codecs="mp4a.40.2"') ? "sí" : "no");}
                        P=codecMemo;
                        e.Hls && "function" == typeof Hls.isSupported && (A = Hls.isSupported() ? "sí" : "no");
                    } catch (e) {}
                    return [ "TV 0.0.17 · CSS reparadas " + n.styles + " · proporciones " + n.ratios + " · selectores JS " + n.selectorFallback, "Perfil TV: " + rt(I) + " / " + rt(it()) + (q ? " · estimación modelo" : " · resolución/preferencia"), "CSS nativo: ratio " + l + " · :is " + d + " · :has " + u + " · inset " + c + " · dvh " + s, "Mando: clic " + n.nativeClicks + " · OK " + n.ok + " · flechas " + n.arrows + " · rueda " + n.wheel + " · arrastre " + n.drag, "Entrada real: teclas " + n.rawKeys + " · al soltar " + n.rawRelease + " · OK " + n.rawOK + " · ruedas " + n.rawWheels + " · rueda nativa " + n.nativeWheel + " · teclas nativas " + n.nativeKeys, "Carga de adaptación: lotes " + n.layoutRuns + " · ratios completos " + n.fullRatios + " · lecturas " + n.ratioReads + " · relaciones " + n.relationRuns, "Modo: " + J + " · ámbito de pantalla completa " + (Q ? "sí" : "no") + " · tipo " + (cssPlayer ? "CSS" : Q ? "nativo" : "—") + " · cambios " + n.modeSwitches + " · tareas diferidas " + n.deferred + " · referencias liberadas " + n.pruned, "Interfaz TV 0.0.17: " + (t.getElementById("epic-tv-lite-ui-009") ? "CSS local instalado" : "CSS local ausente") + " · viewport " + z + "×" + V + " · virtual " + (_ ? "escala local" : "original") + " · foco " + (ge ? "sí" : "no") + " · rueda agrupada " + n.wheelMerged + " · lotes rueda " + n.wheelBatches + " · foco local " + n.focusLocal + " · lecturas foco " + n.focusReads, "Sesión actual " + Math.max(0, Math.round((Date.now() - Ve) / 1e3)) + "s · registro " + (Re ? "local" : "no disponible") + " · anterior " + (Ae ? Ae.state + " tras " + Math.round((Ae.last - Ae.start) / 1e3) + "s, errores vídeo " + Ae.errors + ", lotes ratio " + Ae.work + ", muestras " + Ae.samples + ", sin avance " + Ae.stalls + ", pico JS " + (null === Ae.heap ? "N/D" : Ae.heap + " MiB") : "sin datos") + " (no identifica causa de reinicio)", "Observación pasiva: muestras " + _e + " · sin avance " + Fe + " · montón JS actual/pico " + (null === He ? "N/D" : He + "/" + Ie + " MiB") + " (no es RAM total ni memoria del decodificador)", "Recursos: " + F + " (orientativo) · observador geometría " + (O ? "activo" : "inactivo") + " · pausas/reanudaciones " + n.geometrySuspends + "/" + n.geometryResumes + " · mutaciones lotes/registros " + n.mutationBatches + "/" + n.mutationRecords + " · foco oculto omitido " + n.focusHidden + " · pintura diferida " + (p && u && l ? "CSS disponible" : "no aplicada"), "Presupuesto geométrico: " + n.ratios + "/600 · lotes acotados " + n.ratioSlices + " · ocultos omitidos " + n.ratioHidden + " · referencias desplazadas " + n.ratioEvicted + " · scroll " + n.ratioScroll + " · foco por muestreo " + n.focusSamples, "Refinamiento: búsquedas relaciones " + n.relationQueries + " · subárboles ratio " + n.ratioTreeQueries + " · eventos vídeo agrupados " + n.mediaMerged + " · resize sin cambio " + n.noopResize + " · freeze/resume " + n.freezes + "/" + n.resumes, "Muestra vídeo: " + ke + " · intervalos sólo descartes " + Me + " (estimación, no prueba de imagen visible)", "Imágenes (máx 600): OK " + r + " · error " + f + " · pendientes " + m + " · eventos error " + n.imagesError, "HTTP observado XHR/fetch: " + (Object.keys(n.http).map(function(e) {
                        return e + ":" + n.http[e];
                    }).join(" ") || "sin errores observados") + " · red " + n.netErrors + " · JS " + n.jsErrors, "Multimedia: " + w, "Vídeo en DOM: " + x + " · audio elementos " + (wantMedia?$e("audio").length:"N/D") + " · reloj sin frames " + Te, "Último vídeo: " + Kt(Se), "Último vídeo con datos: " + Kt(Ce), "Cronología vídeo: " + (Ee.map(Kt).join(" | ") || "sin datos"), "Códecs: " + P + " · HLS.js " + A, "Autoplay bloqueos " + n.autoplayDenied + " · reintentos por acción " + n.autoplayRetry + " · errores multimedia " + n.mediaErrors, "Últimos eventos (sin URLs): " + (a.join(" | ") || "—"), "Cola mando: recibidas " + n.arrowQueued + " · repetición filtrada " + n.arrowRepeated + " · caducadas " + n.arrowExpired + " · cancelaciones " + n.arrowCancelled + " · límite " + n.arrowOverflow + " · OK ordenado " + n.orderedConfirm + " · límite rueda " + n.wheelOverflow,
                        "Inicio web: "+webPhase+" (no acredita acceso al catálogo ni autorización)",
                        "Incidencias vídeo: "+incidentCount+" · muestras breves "+incidentSamples+" · "+incidentResult+(incidentLast?" · "+Kt(incidentLast):""),
                        "Trabajo propio: medios de fondo omitidos "+n.backgroundMedia+" · mutaciones catálogo diferidas "+n.backgroundCatalogue+" · cesiones presupuesto "+n.budgetYields+" · referencias de lote liberadas "+n.releasedSlots,
                        "HTTP multimedia por extensión (orientativo, sin URL): listas m3u8 "+n.hlsList+" · segmentos "+n.hlsSegment+" · manifiestos mpd "+n.hlsOther,
                        "Interpretación de vídeo: "+incidentHint+" · sin recuperación automática",
                        "Sesión anterior detalle: "+(Ae?Ae.version+" · "+Ae.phase+" · incidencias "+Ae.incidents+" · muestras breves "+Ae.shortSamples+" · "+Ae.lastIncident+(Ae.videoEvidence?" · último vídeo "+Ae.videoEvidence.dim+" ready "+Ae.videoEvidence.ready+" error "+Ae.videoEvidence.err:""):"sin datos") ];
                },
                diagnosticVideo: function(){return diagnosticVideo();},
                centerVideo: function(){return diagnosticVideo(true);},
                visualSettings:function(){return {profile:I,effective:it(),text:visualText,fit:visualFit};},
                setVisual:function(patch){
                    if(!patch||typeof patch!=="object")return;
                    var oldProfile=I, oldText=visualText, oldFit=visualFit;
                    if(W.indexOf(patch.profile)>=0)I=patch.profile;
                    if([85,90,95,100,105,110,115,120,125].indexOf(patch.text)>=0)visualText=patch.text;
                    if(["contain","cover","original"].indexOf(patch.fit)>=0)visualFit=patch.fit;
                    if(oldProfile===I&&oldText===visualText&&oldFit===visualFit)return;
                    try{if(oldProfile!==I)localStorage.setItem(H,I);if(oldText!==visualText||oldFit!==visualFit)localStorage.setItem(visualKey,JSON.stringify({text:visualText,fit:visualFit}));}catch(e){}
                    N="";ot();D=k=true;vt();
                },
                resetProfile: function(){I="auto";visualText=100;visualFit="contain";try{localStorage.removeItem(H);localStorage.removeItem(visualKey);}catch(e){}N="";ot();D=k=true;vt();return rt(it());},
                cycleProfile: function() {
                    I = W[(W.indexOf(I) + 1) % W.length];
                    try {
                        localStorage.setItem(H, I);
                    } catch (e) {}
                    ot() && (D = k = !0, vt());
                },
                refreshProfile: function() {
                    at();
                    var t = e.__epicTVProfile008;
                    W.indexOf(t) > 0 && (q = !0, K = t), ot() && (D = k = !0, vt());
                }
            })
        }), t.addEventListener("freeze", function(){
            if(i||r)return;frozen=true;r=true;Be("freezes");clearTimeout(R);xt();_t();watchPlayerScope(null);cancelIncident("oculto");clearTimeout(Ne);Qt();Yt("oculto");
        }), t.addEventListener("resume", function(){
            if(!frozen||i)return;frozen=false;r=false;Be("resumes");
            if(!t.hidden){Et();ot();dt();M=D=k=true;vt();Yt("activo");$t();}
        }), e.addEventListener("pagehide", function(e) {
            frozen=false;r = !0, clearTimeout(R), xt(), _t(), watchPlayerScope(null), cancelIncident("salida"), clearTimeout(Ne), Qt(), Yt("pagehide"), e.persisted || (i = !0, 
            Q = null, $ = null, j && j.disconnect(), C && C.disconnect(), E.clear(), rememberedFocus=Object.create(null));
        }), e.addEventListener("pageshow", function(e) {
            e.persisted && !i && (r = !1, Et(), ot(), dt(), M = D = k = !0, vt(), Yt("activo"), 
            $t());
        });
    }
    function Be(e) {
        n[e] < 1e6 && n[e]++;
    }
    function Xe(e) {
        a[a.length - 1] !== e && (12 === a.length && a.shift(), a.push(e));
    }
    function Je(t, n) {
        try {
            return !(!e.CSS || !CSS.supports(t, n));
        } catch (e) {
            return !1;
        }
    }
    function Ye(e) {
        try {
            return t.querySelector(e), !0;
        } catch (e) {
            return !1;
        }
    }
    function Qe(e, t) {
        try {
            return !(!e || 1 !== e.nodeType || !e.matches(t));
        } catch (e) {
            return !1;
        }
    }
    function Ue(e, t) {
        try {
            return e && 1 === e.nodeType ? e.closest(t) : null;
        } catch (e) {
            return null;
        }
    }
    function $e(e, n) {
        try {
            return (n || t).querySelectorAll(e);
        } catch (e) {
            return [];
        }
    }
    function Ge(e) {
        var t = e && e.name;
        return [ "TypeError", "SyntaxError", "ReferenceError", "NotAllowedError", "NotSupportedError", "AbortError", "NetworkError", "InvalidStateError", "SecurityError", "NotFoundError" ].indexOf(t) >= 0 ? t : "otro";
    }
    function Ze(e, t) {
        for (var n = "", a = !1, i = 0, r = 0, o = 0; o < e.length; o++) {
            var l = e[o], c = e[o + 1];
            a ? "*" === l && "/" === c && (a = !1, o++) : n ? "\\" === l ? o++ : l === n && (n = "") : "/" !== l || "*" !== c ? "\\" !== l ? '"' !== l && "'" !== l ? "(" !== l ? ")" !== l ? "[" !== l ? "]" !== l ? i || r || t(l, o) : r-- : r++ : i-- : i++ : n = l : o++ : (a = !0, 
            o++);
        }
    }
    function et(e, t) {
        var n = [], a = 0;
        return Ze(e, function(i, r) {
            i === t && (n.push(e.slice(a, r)), a = r + 1);
        }), n.push(e.slice(a)), n;
    }
    function tt(e) {
        for (var t = et(e, ";"), n = !1, a = 0; a < t.length; a++) /^\s*height\s*:\s*(?!auto\s*(?:!important)?\s*$)\S/i.test(t[a]) && (n = !0);
        return t.map(function(e) {
            var t = e.match(/^(\s*(?:\/\*[\s\S]*?\*\/\s*)*)([\w-]+)\s*:\s*([\s\S]*)$/);
            if (!t) return e;
            var a = t[2].toLowerCase(), i = function(e) {
                return s ? e : e.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\([^)]*\)|\/\*[\s\S]*?\*\/)|(-?(?:\d*\.)?\d+)(?:d|s|l)v([hw])\b/gi, function(e, t, n, a) {
                    return t || n + "v" + a.toLowerCase();
                });
            }(t[3]), r = t[1] + t[2] + ":" + i, o = /\s*!important\s*$/i.test(i) ? " !important" : "", d = i.replace(/\s*!important\s*$/i, "").trim();
            if (!c && "inset" === a) {
                var u = function(e) {
                    var t = [], n = 0;
                    return Ze(e, function(a, i) {
                        /\s/.test(a) && (i > n && t.push(e.slice(n, i)), n = i + 1);
                    }), n < e.length && t.push(e.slice(n)), t.filter(Boolean);
                }(d);
                if (u.length >= 1 && u.length <= 4) {
                    var p = [ u[0], u[1] || u[0], u[2] || u[0], u[3] || u[1] || u[0] ];
                    return t[1] + [ "top", "right", "bottom", "left" ].map(function(e, t) {
                        return e + ":" + p[t] + o;
                    }).join(";") + ";" + r;
                }
            }
            if (!l && "aspect-ratio" === a) {
                var f = d.match(/^(\d+(?:\.\d+)?)\s*(?:\/\s*(\d+(?:\.\d+)?))?$/), m = f ? Number(f[1]) / Number(f[2] || 1) : 0;
                return (!isFinite(m) || m <= 0) && (m = 0), r + ";--epic-tv-ratio:" + m + o + (m && !n ? ";height:var(--epic-tv-h, auto)" + o : "");
            }
            return r;
        }).join(";");
    }
    function nt(e, t) {
        if (t > 8) return e;
        var n = "", a = 0, i = 0, r = 0, o = "";
        return Ze(e, function(l, c) {
            if (";" === l && 0 === r && (n += e.slice(a, c + 1), a = c + 1), "{" !== l) {
                if ("}" === l && r > 0 && 0 === --r) {
                    var s = o, p = s.replace(/\/\*[\s\S]*?\*\//g, "").trim(), f = e.slice(i + 1, c), h = s;
                    if (/^@(media|supports|layer|container|document)\b/i.test(p)) f = nt(f, t + 1); else if ("@" !== p.charAt(0) && p) {
                        if (!d && p.indexOf(":is(") >= 0) {
                            var g = function(e) {
                                for (var t = et(e, ","), n = [], a = 0; t.length; ) {
                                    if (++a > 150) return null;
                                    var i = t.shift(), r = i.match(/:is\(([^()]*)\)/);
                                    if (r) {
                                        var o = et(r[1], ",");
                                        if (o.length > 12) return null;
                                        for (var l = 0; l < o.length; l++) {
                                            var c = o[l].trim();
                                            if (!/^[.#a-zA-Z0-9_\-\s]+$/.test(c)) return null;
                                            t.push(i.slice(0, r.index) + c + i.slice(r.index + r[0].length));
                                        }
                                    } else {
                                        if (i.indexOf(":is(") >= 0) return null;
                                        n.push(i);
                                    }
                                }
                                return n.join(",");
                            }(p);
                            g && (h = g);
                        }
                        if (!u && h.indexOf(":has(") >= 0) {
                            var y = function(e) {
                                for (var t = e, n = 0; t.indexOf(":has(") >= 0 && ++n < 25; ) {
                                    for (var a = t.indexOf(":has("), i = a + 5, r = 1; i < t.length && r; i++) "(" === t[i] ? r++ : ")" === t[i] && r--;
                                    if (r) return null;
                                    for (var o = t.slice(a + 5, i - 1).trim(), l = -1, c = 0; c < m.length; c++) if (m[c][0] === o) {
                                        l = c;
                                        break;
                                    }
                                    if (l < 0) return null;
                                    v[l] = !0, t = t.slice(0, a) + "[data-epic-tv-rel-" + l + "]" + t.slice(i);
                                }
                                return t.indexOf(":has(") >= 0 ? null : t;
                            }(h);
                            h = y || s;
                        }
                        f = tt(f);
                    }
                    n += h + "{" + f + "}", a = c + 1;
                }
            } else 0 === r++ && (i = c, o = e.slice(a, c));
        }), n + e.slice(a);
    }
    function at() {
        var t = e.__epicTVResource009;
        "lean" !== t && "standard" !== t || (F = t);
    }
    function it() {
        return "auto" === I ? K : I;
    }
    function rt(e) {
        return {
            auto: "Automático",
            compact: "Compacto",
            balanced: "Equilibrado",
            large: "Amplio"
        }[e];
    }
    function ot() {
        var n = e.innerWidth, a = e.innerHeight, i = it();
        if (n === z && a === V && i === N) return !1;
        var r = t.documentElement;
        if (!r) return !1;
        z = n, V = a, N = i;
        var o = "compact" === i ? .92 : "large" === i ? 1.1 : 1, l = Math.round(1e3 * Math.max(.76, Math.min(2.2, Math.max(.84, Math.min(2, n / 1920, a / 1080)) * o))) / 1e3;
        return r.style.setProperty("--epic-tv-scale", String(l)), r.style.setProperty("--epic-tv-text-scale",String(Math.round(1000*Math.max(.84,Math.min(2,n/1920,a/1080))*visualText/100)/1000)),r.style.setProperty("--epic-text-factor",String(visualText/100)),r.setAttribute("data-epic-cover-fit",visualFit), r.style.setProperty("--epic-tv-bar", "compact" === i ? "62vw" : "large" === i ? "72vw" : "66.6667vw"), 
        r.style.setProperty("--epic-tv-virtual-zoom", String(Math.round(220 * l / 120 * 1e3) / 1e3)), 
        _ && r.setAttribute("data-epic-virtual", "yes"), !0;
    }
    function lt() {
        if (t.head && !t.getElementById("epic-tv-lite-ui-009")) try {
            ot();
            var e = t.createElement("style");
            e.id = "epic-tv-lite-ui-009", e.textContent = A, x.set(e, A), t.head.appendChild(e);
        } catch (e) {
            Xe("UI TV no instalada");
        }
    }
    function ct(e) {
        return e && "VIDEO" === e.tagName && e.isConnected && !e.paused && !e.ended && e.videoWidth > 0;
    }
    function st(e) {
        if (ct(e)) return e;
        for (var t = e.getElementsByTagName ? e.getElementsByTagName("video") : [], n = 0; n < t.length && n < 30; n++) if (ct(t[n])) return t[n];
        return null;
    }
    // Independent audit prototype. Preserve visual player scope even with a paused video.
    function knownPlayerRoots() {
        if(!t.documentElement.classList.contains("tele"))return [];
        var roots=[],vod=t.getElementById("peli-pantalla");
        if(vod&&Qe(vod,".rep")&&vod.querySelector("video"))roots.push(vod);
        if(t.documentElement.classList.contains("tvc")){
            var live=t.querySelectorAll("#caja .pantalla");
            for(var k=0;k<live.length&&k<4;k++)if(live[k].querySelector("video"))roots.push(live[k]);
        }
        return roots;
    }
    function verifiedCSSRoot(roots) {
        for(var ix=0;ix<roots.length;ix++){
            var root=roots[ix];
            if(!root.isConnected||Ue(root,"[hidden],[inert]"))continue;
            var rect=root.getBoundingClientRect();
            if(rect.width>=innerWidth*.85&&rect.height>=innerHeight*.85&&visibleArea(root)>=innerWidth*innerHeight*.72)return root;
        }
        return null;
    }
    function watchPlayerScope(root) {
        if(watchedRoot===root)return;
        if(scopeWatcher)scopeWatcher.disconnect();
        watchedRoot=root;
        if(!root||typeof MutationObserver!=="function")return;
        if(!scopeWatcher)scopeWatcher=new MutationObserver(function(){if(!i&&!r&&!t.hidden&&watchedRoot)dt();});
        for(var target=root,hops=0;target&&target!==t.body&&target!==t.documentElement&&hops<4;target=target.parentElement,hops++)scopeWatcher.observe(target,{attributes:true,attributeFilter:["style","hidden","class"]});
    }
    function dt(e) {
        if (!i && !r) {
            var n = t.fullscreenElement || t.webkitFullscreenElement || null;
            n && !n.isConnected && (n = null);
            var nativeScope=n&&n!==t.documentElement&&n!==t.body&&(n.tagName==="VIDEO"||n.querySelector("video"))?n:null;
            var roots=n?[]:knownPlayerRoots(),o=nativeScope||(!n?verifiedCSSRoot(roots):null);
            var a=o?(ct(e)&&o.contains(e)?e:ct($)&&o.contains($)?$:st(o)):(n?st(n):ct(e)?e:ct($)?$:st(t));
            var l=Y?(o||a?"reproducción":"navegación"):"inicio";
            cssPlayer=!!o&&!n;
            if(J!==l||Q!==o)Be("modeSwitches");
            if(Q!==o){if(incident&&((o&&!o.contains(incident.video))||Q&&!o))cancelIncident("transición del reproductor");cancelRatioWork();
                if(o)releaseOutsideScope(o);
                D=true;U=!!o;vt();}
            J=l;Q=o;$=j?a:null;watchPlayerScope(!t.hidden&&!n?(cssPlayer?o:roots[0]||null):null);
        }
    }
    function ut(e) {
        return !(!Q || !e || e === Q || Q.contains(e) || e.contains && e.contains(Q));
    }
    function releaseOutsideScope(root){E.forEach(function(value,node){if(node!==root&&!root.contains(node))dropRatio(node,!node.isConnected);});S.forEach(function(node){if(node!==root&&!root.contains(node))S.delete(node);});n.ratios=E.size;}
    function deferCatalogue(node){
        if(!Q||!Q.isConnected||!node||node.nodeType!==1||!ut(node)||node.contains(Q))return false;
        return !!Ue(node,sectionSelector)&&!Ue(node,'.velo,dialog,[aria-modal="true"],#peli-pantalla,#caja');
    }
    function dropRatio(node, erase) {
        if (E.has(node)) {
            E.delete(node);
            if (C) C.unobserve(node);
            Be("pruned");
        }
        S.delete(node);
        if (erase) {
            var old = ratioCache.get(node);
            if (old && node.style.getPropertyValue("--epic-tv-h") === old.css)
                node.style.removeProperty("--epic-tv-h");
            ratioCache.delete(node);
        }
    }
    function cancelRatioWork() {
        clearTimeout(ratioTimer); ratioTimer = 0; ratioJob = null;
        clearTimeout(ratioScrollTimer); ratioScrollTimer = 0;
    }
    function pt(node, removed) {
        U = !0; Be("deferred");
        if (removed) {
            if (!node.isConnected) dropRatio(node, true);
            if (node.childElementCount) {
                E.forEach(function(value, el) { if (!el.isConnected && node.contains(el)) dropRatio(el, true); });
                S.forEach(function(el) { if (!el.isConnected && node.contains(el)) dropRatio(el, true); });
            }
            n.ratios = E.size;
        }
    }
    // A weak cache preserves measured CSS heights without retaining detached DOM nodes.
    // The strong Map/ResizeObserver budget is still at most 600, and only visible/nearby
    // or active structural elements are watched for a large mounted catalogue.
    function ratioNear(node) {
        if (node === t.activeElement || node.contains(t.activeElement)) return true;
        var rect = node.getBoundingClientRect();
        return rect.right >= -innerWidth/2 && rect.left <= innerWidth*1.5 &&
               rect.bottom >= -innerHeight/2 && rect.top <= innerHeight*1.5;
    }
    function watchRatio(node, value, watch) {
        if (!watch) {
            if (E.has(node)) { dropRatio(node, false); Be("ratioEvicted"); }
            return;
        }
        if (!E.has(node)) {
            if (E.size >= o) return;
            if (C && O) C.observe(node);
        }
        E.set(node, value);
    }
    function applyRatioSlice(job) {
        if (job !== ratioJob || i || r || t.hidden) return;
        ratioTimer = 0;
        Be("ratioSlices");
        var writes = [], begin=job.pos, end=Math.min(job.items.length,job.pos+(job.large?180:o));
        var started=performance.now(), budget=F==="lean"?8:12;
        for (; job.pos < end; job.pos++) {
            if(job.large&&job.pos>begin&&(job.pos-begin)%24===0&&performance.now()-started>budget){Be("budgetYields");break;}
            var node=job.items[job.pos];job.items[job.pos]=null;Be("releasedSlots");var old=ratioCache.get(node);
            if (!node.isConnected || !Qe(node,h)) { dropRatio(node,true); continue; }
            if (Q && ut(node)) { U = true; dropRatio(node,false); continue; }
            if (Ue(node,"[hidden],[inert]")) {
                Be("ratioHidden"); dropRatio(node,false); continue;
            }
            var width = node.offsetWidth;
            if (width <= 0) { dropRatio(node,false); continue; }
            Be("ratioReads");
            var ratio = parseFloat(getComputedStyle(node).getPropertyValue("--epic-tv-ratio"));
            if (!(ratio > 0) || !isFinite(ratio)) { dropRatio(node,true); continue; }
            var height = Math.round(width / ratio * 100) / 100, css = height + "px";
            var value = old && old.w===width && old.css===css ? old : {w:width,h:height,css:css};
            var watch = !job.large || !Qe(node,".pn-cover,.canal-logo,.tt-img,.peli img,.pn-tarjeta,.pn-cap .foto,.rep-cap .foto") || ratioNear(node);
            if (!old || old.h !== height || node.style.getPropertyValue("--epic-tv-h") !== css)
                writes.push([node,value]);
            else ratioCache.set(node,value);
            watchRatio(node,value,watch);
        }
        writes.forEach(function(pair) {
            var node=pair[0],value=pair[1];
            if (node.isConnected) { node.style.setProperty("--epic-tv-h",value.css); ratioCache.set(node,value); }
        });
        n.ratios=E.size;
        if (job.pos < job.items.length) ratioTimer = setTimeout(function(){applyRatioSlice(job);}, 0);
        else { ratioJob=null; ratioTimer=0; }
    }
    function runRatioWork(full) {
        if (!full && ratioJob) {
            // Let the bounded job finish; incremental changes are processed afterwards.
            if (S.size) vt();
            return;
        }
        if (full) {
            cancelRatioWork();
            if (!Q) U=false;
            Be("fullRatios");
        }
        var items=full ? Array.from($e(h,Q||t)) : Array.from(S);
        if(full&&Q&&Qe(Q,h))items.unshift(Q);
        if (full) {
            ratioOverflow=items.length>o;
            E.forEach(function(value,node) {
                if (!node.isConnected || !Qe(node,h)) dropRatio(node,true);
                else if (Ue(node,"[hidden],[inert]") || Q && ut(node) || ratioOverflow && !ratioNear(node)) dropRatio(node,false);
            });
        }
        S.clear();
        // Fullscreen never computes outside an actual player scope. New visible cards are
        // recalculated on exit; inactive heights stay in CSS, so the scroll position survives.
        var large=ratioOverflow || items.length>o;
        if (large && full) {
            var active=[];
            for (var k=0;k<items.length;k++) {
                var node=items[k];
                if (!node.isConnected || Q && ut(node) || Ue(node,"[hidden],[inert]")) {
                    if (Q && ut(node)) U=true;
                    dropRatio(node,!node.isConnected); Be("ratioHidden");
                } else active.push(node);
            }
            items=active;
            ratioOverflow=items.length>o;
            large=ratioOverflow;
        }
        ratioJob={items:items,pos:0,large:large};
        applyRatioSlice(ratioJob);
    }
    function onRatioScroll() {
        if (l || !ratioOverflow || Q || i || r || t.hidden || ratioScrollTimer) return;
        ratioScrollTimer=setTimeout(function() {
            ratioScrollTimer=0;
            if (!i && !r && !t.hidden && !Q) {
                Be("ratioScroll");
                E.forEach(function(value,node) {
                    if (!node.isConnected) dropRatio(node,true);
                    else if (!ratioNear(node)) dropRatio(node,false);
                });
                var hits=new Set();
                for(var yy=1;yy<=7;yy++) for(var xx=1;xx<=7;xx++) {
                    var hit=t.elementFromPoint(innerWidth*xx/8,innerHeight*yy/8), card=Ue(hit,".pn-carta,.pn-top,.canal-ficha,.tarjeta,.peli");
                    var item=Ue(hit,h);
                    if (item) hits.add(item);
                    if (card) { var nested=$e(h,card); for(var nn=0;nn<nested.length;nn++)hits.add(nested[nn]); }
                }
                hits.forEach(function(el){if(S.size<o)S.add(el);});
                if(S.size)vt();
            }
        },180);
    }
    function ft(e, t) {
        if (0 === t.indexOf("> ")) {
            for (var n = e.firstElementChild; n; n = n.nextElementSibling) if (Qe(n, t.slice(2))) return !0;
            return !1;
        }
        if (0 === t.indexOf("+ ")) return Qe(e.nextElementSibling, t.slice(2));
        try {
            return !!e.querySelector(t);
        } catch (e) {
            return !1;
        }
    }
    function mt() {
        if (T = !1, !(i || r || t.hidden) && (Be("layoutRuns"), M && (M = !1, function() {
            for (var e = $e("style"), t = 0; t < e.length && t < 32; t++) {
                var n = e[t], a = n.textContent;
                if (a && !(a.length > 12e5) && x.get(n) !== a) try {
                    var i = nt(a, 0);
                    x.set(n, i), i !== a && (n.textContent = i, Be("styles"), D = k = !0);
                } catch (e) {
                    x.set(n, a), Xe("CSS no adaptado");
                }
            }
        }()), k && (k = !1, u || function() {
            Be("relationRuns");
            var e = [], t = Object.create(null);
            Object.keys(v).forEach(function(n) {
                var a = m[n], i = "data-epic-tv-rel-" + n, r = t[a[1]];
                r || (r = t[a[1]] = $e(a[1]), Be("relationQueries"));
                for (var l = 0; l < r.length && l < o; l++) {
                    var c = r[l], s = ft(c, a[0]);
                    s !== c.hasAttribute(i) && e.push([ c, i, s ]);
                }
            }), e.length && (D = !0, e.forEach(function(e) {
                e[2] ? e[0].setAttribute(e[1], "") : e[0].removeAttribute(e[1]);
            }));
        }()), D || S.size)) {
            var e = D;
            D = !1;
            if (!l) runRatioWork(e);
        }
    }
    function vt() {
        if (!(i || r || t.hidden)) {
            var e = "lean" !== F || M || k || D || "navegación" !== J ? 100 : 125;
            if (T) {
                if (P <= e) return;
                clearTimeout(L);
            }
            T = !0, P = e, L = setTimeout(mt, e);
        }
    }
    function ht(e, t) {
        return !(!e || 1 !== e.nodeType || !(Qe(e, t) || e.childElementCount && e.querySelector && e.querySelector(t)));
    }
    function gt(e) {
        return e.childElementCount ? (Be("ratioTreeQueries"), $e(h, e)) : [];
    }
    function yt(e, t, n) {
        if (l) return !1;
        if (D) return !0;
        var a = !1;
        if ((n = n || gt(e)).length > o) return D = !0, !0;
        function i(e) {
            S.size >= o && !S.has(e) ? D = !0 : (S.add(e), a = !0);
        }
        (Qe(e, h) || E.has(e) || ratioCache.has(e)) && i(e);
        for (var r = 0; r < n.length; r++) i(n[r]);
        return t && e.childElementCount && E.forEach(function(t, n) {
            e.contains(n) && i(n);
        }), a || D;
    }
    function bt(e) {
        if ("class" !== e.attributeName) return !1;
        var t = (e.oldValue || "").split(/\s+/), n = (e.target.getAttribute("class") || "").split(/\s+/);
        return t.some(function(e) {
            return G.has(e) && n.indexOf(e) < 0;
        }) || n.some(function(e) {
            return G.has(e) && t.indexOf(e) < 0;
        });
    }
    function wt(e) {
        if (D) return !0;
        for (var n = !1, a = e && e.parentElement; a && a !== t.body && a !== t.documentElement; a = a.parentElement) if (Qe(a, h) || E.has(a)) {
            if (Q && ut(a)) {
                U = !0, Be("deferred");
                continue;
            }
            if (S.has(a)) continue;
            S.size < o ? S.add(a) : D = !0, n = !0;
        }
        return n;
    }
    function xt() {
        clearTimeout(L), cancelRatioWork(), T = !1, S.clear(), O && (O = !1, Be("geometrySuspends"), j && j.disconnect(), 
        C && C.disconnect());
        E.clear(); n.ratios = 0;
    }
    function Et() {
        O || i || r || t.hidden || !j && !C || (O = !0, Be("geometryResumes"), j && j.observe(t, {
            childList: !0,
            subtree: !0,
            attributes: !0,
            attributeOldValue: !0,
            attributeFilter: [ "class", "hidden", "id" ],
            characterData: !0
        }), C && E.forEach(function(e, t) {
            t.isConnected && C.observe(t);
        }), he && !he.isConnected && (he = null, Mt(null)), M = k = D = !0);
    }
    function St(e) {
        return !!Ue(e, Z + ",video,audio,.rep-barra," + te);
    }
    function Ct(e) {
        return !!Ue(e, Z + "," + te) || !!t.querySelector("[data-epic-compat-report]");
    }
    function Tt(e, t, n) {
        if (!e || !e.isConnected || e.disabled || "true" === e.getAttribute("aria-disabled") || !n && Ue(e, "[hidden],[inert]")) return !1;
        var a = getComputedStyle(e);
        return t = t || e.getBoundingClientRect(), "hidden" !== a.visibility && "none" !== a.display && "none" !== a.pointerEvents && t.width > 1 && t.height > 1;
    }
    function Mt(e) {
        ge !== e && (ge && ge.removeAttribute("data-epic-focus"), (ge = e || null) && ge.setAttribute("data-epic-focus", ""));
    }
    function kt(e) {
        e.isTrusted && "number" == typeof e.clientX && "number" == typeof e.clientY && (ne && Math.abs(ne.x - e.clientX) + Math.abs(ne.y - e.clientY) > 4 && (cancelArrows(), he = null, 
        ye = !1, Mt(null)), ne || (ne = {}), ne.x = e.clientX, ne.y = e.clientY, ne.t = Date.now());
    }
    function Dt(e) {
        return St(e) || Ct(t.activeElement);
    }
    function jt(e, n, a) {
        for (var i = t.scrollingElement || t.documentElement, r = e && 1 === e.nodeType ? e : e && e.parentElement; r && r !== i && r !== t.body; r = r.parentElement) {
            if (St(r)) return null;
            var o = getComputedStyle(r);
            if ("none" === o.touchAction) return null;
            if (a && /auto|scroll/.test(o.overflowY) && r.scrollHeight > r.clientHeight + 1 && (a > 0 ? r.scrollTop < r.scrollHeight - r.clientHeight - 1 : r.scrollTop > 0)) return r;
            if (n && /auto|scroll/.test(o.overflowX) && r.scrollWidth > r.clientWidth + 1 && (n > 0 ? r.scrollLeft < r.scrollWidth - r.clientWidth - 1 : r.scrollLeft > 0)) return r;
        }
        if (!i) return null;
        var l = getComputedStyle(i), c = t.body && getComputedStyle(t.body);
        return a && !/hidden|clip/.test(l.overflowY) && (!c || !/hidden|clip/.test(c.overflowY)) && i.scrollHeight > i.clientHeight + 1 && (a > 0 ? i.scrollTop < i.scrollHeight - i.clientHeight - 1 : i.scrollTop > 0) || n && !/hidden|clip/.test(l.overflowX) && (!c || !/hidden|clip/.test(c.overflowX)) && i.scrollWidth > i.clientWidth + 1 && (n > 0 ? i.scrollLeft < i.scrollWidth - i.clientWidth - 1 : i.scrollLeft > 0) ? i : null;
    }
    function Lt(e, t, n) {
        if (!e || !e.isConnected) return !1;
        var a = e.scrollLeft, i = e.scrollTop;
        return t && (e.scrollLeft = a + t), n && (e.scrollTop = i + n), a !== e.scrollLeft || i !== e.scrollTop;
    }
    function Ot(e, t, n) {
        return Lt(jt(e, t, n), t, n);
    }
    function Pt(e) {
        if (e.isTrusted) {
            var n = Date.now();
            if (!(e.type !== ve && n - me < 24 || (me = n, ve = e.type, Be("rawWheels"), cancelArrows(), kt(e), 
            ye = !1, Mt(null), i || r || t.hidden || e.defaultPrevented || Dt(e.target) || e.ctrlKey || e.altKey || e.metaKey))) {
                var a = e.deltaX || 0, o = e.deltaY || 0;
                o || a || !e.wheelDelta || (o = -e.wheelDelta);
                var l = 1 === e.deltaMode ? 32 : 2 === e.deltaMode ? Math.max(.8 * innerHeight, 100) : 1;
                if (a = Math.max(-innerWidth, Math.min(innerWidth, a * l)), o = Math.max(-innerHeight, Math.min(innerHeight, o * l)), 
                a || o) {
                    var c = wheelJobs.find(function(j){return j.target===e.target&&j.node.isConnected;});
                    var node = c ? c.node : jt(e.target,a,o);
                    if(!node)return;
                    c=wheelJobs.find(function(j){return j.node===node;});
                    if(c){
                        if(c.items.length<12){c.items.push([e,a,o]);Be("wheelMerged");}
                        else Be("wheelOverflow");
                        return;
                    }
                    if(wheelJobs.length>=4){Be("wheelOverflow");return;}
                    c={node:node,target:e.target,x:node.scrollLeft,y:node.scrollTop,items:[[e,a,o]],timer:0};
                    wheelJobs.push(c);
                    c.timer=setTimeout(function(){
                        var ix=wheelJobs.indexOf(c);if(ix<0)return;wheelJobs.splice(ix,1);
                        if(i||r||t.hidden||Ct(t.activeElement)||!c.node.isConnected)return;
                        if(c.node.scrollLeft!==c.x||c.node.scrollTop!==c.y){Be("nativeWheel");return;}
                        var modal=Vt();
                        if(!c.target||!c.target.isConnected||modal&&!modal.contains(c.target)||
                           !visibleArea(c.target)||!visibleArea(c.node))return;
                        var dx=0,dy=0;
                        c.items.forEach(function(item){if(!item[0].defaultPrevented){dx+=item[1];dy+=item[2];}});
                        if(Lt(c.node,Math.max(-innerWidth,Math.min(innerWidth,dx)),Math.max(-innerHeight,Math.min(innerHeight,dy)))){Be("wheel");Be("wheelBatches");}
                    },60);
                }
            }
        }
    }
    function At(e) {
        var t = Ue(e, ee);
        return t && Tt(t) && !St(t) ? Qe(t, "a[href]") && t.origin !== location.origin ? null : t : null;
    }
    function zt(e) {
        if (!e) return !1;
        try {
            return Qe(e, "button, a[href], input, select, textarea") || e.hasAttribute("tabindex") || e.setAttribute("tabindex", "-1"), 
            e.focus({
                preventScroll: !0
            }), t.activeElement !== e ? !1 : (he = e, ye = !0, Mt(e), (function(){var sec=Ue(e,sectionSelector);if(sec&&Ue(e,".pn-carta,.pn-top,.canal-ficha,.tarjeta,.peli"))rememberedFocus[sec.id]=e;})(), e.scrollIntoView({
                block: "nearest",
                inline: "nearest",
                behavior: "auto"
            }), !0);
        } catch (e) {
            return !1;
        }
    }
    function Vt() {
        for (var e = $e('.velo,[aria-modal="true"],dialog[open]'), t = e.length - 1; t >= 0; t--) {
            var n = e[t];
            if (Tt(n)) return n;
        }
        return null;
    }
    var navRows=".pn-carril,.peli-carril,.carril-tele,.fila-inicio .carril,.canal-lista,.rejilla-canales,.pn-rejilla,.peli-rejilla,.rep-caps,.cc-mas-fila";
    var rememberedFocus=Object.create(null);
    function pruneRemembered(){for(var key in rememberedFocus){var node=rememberedFocus[key];if(!node.isConnected||!Ue(node,sectionSelector)||Ue(node,sectionSelector).id!==key)delete rememberedFocus[key];}}
    function playerControls(){
        var roots=t.querySelectorAll("#peli-pantalla.rep.con-panel .rep-panel,#peli-pantalla.rep.ver .rep-capa,html.tele.tvc #caja .cc.ver");
        for(var ix=0;ix<roots.length&&ix<6;ix++){
            var root=roots[ix];
            if(root.isConnected&&(!cssPlayer||!Q||Q.contains(root))&&visibleArea(root)>0)return root;
        }
        return null;
    }
    function rowAt(row,x,code){
        var rect=row.getBoundingClientRect();Be("focusReads");
        var y=Math.max(2,Math.min(innerHeight-2,(Math.max(rect.top,0)+Math.min(rect.bottom,innerHeight))/2));
        var best=null,score=Infinity,seen=new Set(),raw=new Set();
        function offer(node,requireVisible){
            if(!node||raw.has(node))return;raw.add(node);node=At(node);if(!node||seen.has(node)||!row.contains(node))return;
            seen.add(node);var r=node.getBoundingClientRect();Be("focusReads");
            if(requireVisible&&(r.bottom<=0||r.top>=innerHeight||r.right<=0||r.left>=innerWidth))return;
            var d=Math.abs((r.left+r.right)/2-x);if(d<score){score=d;best=node;}
        }
        if(rect.bottom>0&&rect.top<innerHeight){
            for(var i=0;i<9;i++){
                var px=i===0?x:i%2?x+Math.ceil(i/2)*innerWidth/10:x-Math.ceil(i/2)*innerWidth/10;
                px=Math.max(2,Math.min(innerWidth-2,px));
                offer(t.elementFromPoint(px,y),true);
            }
            if(best)return best;
        }
        // Bounded fallback from direct DOM order; no full-list geometry reads.
        var cards=row.querySelectorAll(ee);for(var j=0;j<cards.length&&j<24;j++)offer(cards[j],rect.bottom>0&&rect.top<innerHeight);
        return best;
    }
    function zoneFocus(base,code,modal){
        if(modal||!base||code!==38&&code!==40||!t.documentElement.classList.contains("tele"))return false;
        var scope=arrowScope(),fromNav=!!Ue(base,"#barra-tele"),row=Ue(base,navRows);
        if(!scope||!fromNav&&!row||fromNav&&code!==38||row&&!scope.contains(row))return false;
        var origin=base.getBoundingClientRect();Be("focusReads");var x=(origin.left+origin.right)/2;
        if(fromNav){var saved=rememberedFocus[scope.id];if(saved&&saved.isConnected&&scope.contains(saved)&&visibleArea(saved)>0&&zt(saved)){Be("focusLocal");return true;}}
        var rows=scope.querySelectorAll(navRows),best=null,rank=Infinity;
        if(rows.length>80)return false;
        var bound=row?row.getBoundingClientRect():origin; if(row)Be("focusReads");
        for(var i=0;i<rows.length;i++){
            var cand=rows[i];if(cand===row||Ue(cand,"[hidden],[inert]")||row&&(row.contains(cand)||cand.contains(row)))continue;
            var r=cand.getBoundingClientRect();Be("focusReads");if(r.width<2||r.height<2)continue;
            var delta=code===38?bound.top-r.bottom:r.top-bound.bottom;
            if(fromNav){if(r.top>=origin.top)continue;delta=Math.max(0,origin.top-r.bottom);}
            else if(delta < -Math.min(16,bound.height/4))continue;
            var d=Math.max(0,delta)+(r.bottom<=0||r.top>=innerHeight?innerHeight:0);
            if(d<rank){rank=d;best=cand;}
        }
        if(best){var target=rowAt(best,x,code);if(target&&zt(target)){Be("focusLocal");return true;}}
        return false;
    }
    function Nt(e, n, a) {
        var i = e && Ue(e, ".pn-carril,.peli-carril,.carril-tele,.fila-inicio .carril,.canal-lista,.rep-caps,.cc-mas-fila");
        if (i && (37 === n || 39 === n)) {
            for (var r = e; r.parentElement && r.parentElement !== i; ) r = r.parentElement;
            if (r.parentElement === i) for (var o = 37 === n ? r.previousElementSibling : r.nextElementSibling, l = 0; o && l < 12; o = 37 === n ? o.previousElementSibling : o.nextElementSibling, 
            l++) {
                var c = At(o) || At(o.querySelector(ee));
                if (c && zt(c)) return Be("focusLocal"), !0;
            }
        }
        var s = e && Ue(e, ".canal-ficha,.pn-carta,.peli"), d = s && s.parentElement;
        if (!a && d && Qe(d, ".rejilla-canales,.pn-rejilla,.peli-rejilla") && s === e) {
            var u = getComputedStyle(d).gridTemplateColumns.split(/\s+/), p = u.length, f = d.children, m = gridIndices.get(s);
            // Weak, validated indices avoid repeated whole-grid scans while keeping DOM changes authoritative.
            if(m===undefined||f[m]!==s){m=Array.prototype.indexOf.call(f,s);if(m>=0)gridIndices.set(s,m);}
            if (p > 1 && p <= 12 && u.every(function(e) {
                return /^\d+(?:\.\d+)?px$/.test(e);
            }) && m >= 0) {
                var v = 37 === n && m % p > 0 ? m - 1 : 39 === n && m % p < p - 1 ? m + 1 : 38 === n ? m - p : 40 === n ? m + p : -1;
                if (v >= 0 && v < f.length && Qe(f[v], ".canal-ficha,.pn-carta,.peli") && !f[v].hidden) {
                    var h = At(f[v]);
                    if (h && zt(h)) return gridIndices.set(f[v],v), Be("focusLocal"), !0;
                }
            }
        }
        if(zoneFocus(e,n,a))return true;
        var g = a || playerControls() || e && Ue(e, ".pn-ficha"), y = g || e && Ue(e, "#vista-inicio,#vista-vivo,#vista-canales,#vista-pelis,#vista-buscar,#vista-perfil") || (!e || Ue(e, "#barra-tele,#cabecera,#pastillas") ? t.querySelector("#vista-inicio:not([hidden]),#vista-vivo:not([hidden]),#vista-canales:not([hidden]),#vista-pelis:not([hidden]),#vista-buscar:not([hidden]),#vista-perfil:not([hidden])") : null), b = y ? Array.from($e(ee, y)).concat(g ? [] : Array.from($e("#barra-tele .bt, #cabecera button, #pastillas button"))) : $e(ee), w = new Map, x = new Map;
        if (y && !g && b.length > 400 && (!e || Ue(e,"#barra-tele,#cabecera,#pastillas"))) {
            var hit = new Set();
            for (var yy=1; yy<=7; yy++) for (var xx=1; xx<=7; xx++) {
                var node = At(t.elementFromPoint(innerWidth*xx/8,innerHeight*yy/8));
                if (node && y.contains(node)) hit.add(node);
            }
            if (hit.size) {
                b=Array.from(hit).concat(Array.from($e("#barra-tele .bt,#cabecera button,#pastillas button")));
                Be("focusSamples");
            }
        }
        function E(e) {
            return !!Ue(e, "[hidden],[inert]");
        }
        function S(e) {
            if (x.has(e)) return x.get(e);
            var t = e.getBoundingClientRect();
            Be("focusReads");
            var n = Ue(e, ".pn-sinfin"), a = 1;
            n && (w.has(n) || w.set(n, parseFloat(getComputedStyle(n).zoom) || 1), a = w.get(n));
            var i = 1 === a ? t : {
                left: t.left * a,
                right: t.right * a,
                top: t.top * a,
                bottom: t.bottom * a,
                width: t.width * a,
                height: t.height * a
            };
            return x.set(e, i), i;
        }
        var C = e ? S(e) : null;
        C && !Tt(e, C) && (C = null);
        var T = null, M = 1 / 0, k = C ? (C.left + C.right) / 2 : innerWidth / 2, D = C ? (C.top + C.bottom) / 2 : innerHeight / 2, j = (m = Array.prototype.indexOf.call(b, e), 
        Math.max(0, m - 200)), L = Math.min(b.length, Math.max(j + 400, m + 200));
        for (l = j; l < L; l++) {
            if ((o = b[l]) !== e && !o.disabled) if (E(o)) Be("focusHidden"); else if (!((R = S(o)).width <= 1 || R.height <= 1 || R.right < 0 || R.left > innerWidth || R.bottom < 0 || R.top > innerHeight)) {
                var O = (R.left + R.right) / 2 - k, P = (R.top + R.bottom) / 2 - D, A = 37 === n ? -O : 39 === n ? O : 38 === n ? -P : P, z = 37 === n || 39 === n ? Math.abs(P) : Math.abs(O);
                if (!(A < 4)) {
                    var V = A + 2 * z;
                    !(V < M && Tt(o, R, !0)) || St(o) || Qe(o, "a[href]") && o.origin !== location.origin || (M = V, 
                    T = o);
                }
            }
        }
        if (y && !g) {
            var N = $e("#barra-tele .bt");
            for (l = 0; l < N.length; l++) {
                var R;
                if ((o = N[l]) !== e && !E(o)) if (Tt(o, R = S(o), !0)) {
                    O = (R.left + R.right) / 2 - k, P = (R.top + R.bottom) / 2 - D, A = 37 === n ? -O : 39 === n ? O : 38 === n ? -P : P, 
                    z = 37 === n || 39 === n ? Math.abs(P) : Math.abs(O);
                    A >= 4 && A + 2 * z < M && (M = A + 2 * z, T = o);
                }
            }
        }
        if (!T && a) for (var _ = $e(ee, a), F = 0; F < _.length && F < 50; F++) {
            if (o = At(_[F])) {
                T = o;
                break;
            }
        }
        return zt(T);
    }
    // Remote FIFO, bounded and event-driven. No polling.
    function arrowScope() {
        return playerControls() || cssPlayer&&Q || t.querySelector("#vista-inicio:not([hidden]),#vista-vivo:not([hidden]),#vista-canales:not([hidden]),#vista-pelis:not([hidden]),#vista-buscar:not([hidden]),#vista-perfil:not([hidden])");
    }
    function cancelArrows() {
        clearTimeout(fe); fe = 0; if(arrowQueue.length || orderedOK)Be("arrowCancelled"); arrowQueue.length = 0; heldArrows.clear();
        lastOwnFocus = null; orderedOK = null; clearTimeout(orderedOKTimer);
    }
    function queueArrow(ev, code, focus, base, origin, modal) {
        var now = Date.now(), previous = heldArrows.get(code);
        var repeat = ev.repeat || previous !== undefined && now-previous<350;
        if (repeat && (previous !== undefined && now - previous < 65 || arrowQueue.length)) {Be("arrowRepeated");return;}
        heldArrows.set(code, now);
        if (arrowQueue.length >= 12) {Be("arrowOverflow");return;}
        ye = true;
        var dx=code===37?-Math.round(.36*innerWidth):code===39?Math.round(.36*innerWidth):0;
        var dy=code===38?-Math.round(.4*innerHeight):code===40?Math.round(.4*innerHeight):0;
        var container=jt(origin,dx,dy), root=t.scrollingElement;
        Be("arrowQueued"); arrowQueue.push({ev:ev, code:code, focus:focus, base:base, origin:origin, modal:modal,
            scope:arrowScope(), rev:focusRevision, serial:le, at:now, dx:dx, dy:dy,
            container:container, x:container&&container.scrollLeft,y:container&&container.scrollTop,
            root:root, rx:root&&root.scrollLeft,ry:root&&root.scrollTop});
        armArrow();
    }
    function armArrow() {
        if(fe || !arrowQueue.length)return;
        fe=setTimeout(runArrow,Math.max(0,arrowQueue[0].at+35-Date.now()));
    }
    function finishOrderedOK() {
        if (!orderedOK || !orderedOK.release) return;
        var job=orderedOK; orderedOK=null; clearTimeout(orderedOKTimer);
        if(i||r||t.hidden||job.down.defaultPrevented||job.release.defaultPrevented||
           Ct(t.activeElement)||Date.now()-job.start>500||job.scope!==arrowScope()||
           job.serial!==le||job.revision!==focusRevision||Vt())return;
        var node=At(t.activeElement);
        if(node && node===job.node && Qe(node,"button,.pn-carta,.canal-ficha,.tarjeta,.peli,#barra-tele .bt")){
            try {node.click();Be("ok");Be("orderedConfirm");}catch(err){Xe("OK no disponible");}
        }
    }
    function runArrow() {
        fe=0;
        var j=arrowQueue.shift();
        try {
            if(j&&Date.now()-j.at>500){Be("arrowExpired");return;}
            if(!j||i||r||t.hidden||j.ev.defaultPrevented||Ct(t.activeElement)||j.scope!==arrowScope()||j.serial!==le||
               (j.modal ? !j.modal.isConnected || (Vt() ? !Vt().contains(j.modal) : playerControls()!==j.modal) : !!Vt()))return;
            var rebased=t.activeElement!==j.focus;
            if(j.rev!==focusRevision||rebased&&t.activeElement!==lastOwnFocus){
                var current=At(t.activeElement);
                Be("nativeKeys");if(current){he=current;Mt(current);}return;
            }
            var base=rebased?At(t.activeElement):j.base;
            var origin=rebased?(base||j.modal||t.body):j.origin;
            var moved=!rebased&&(j.container&&(j.container.scrollLeft!==j.x||j.container.scrollTop!==j.y)||
                j.root&&(j.root.scrollLeft!==j.rx||j.root.scrollTop!==j.ry));
            ownArrow=true;
            if(moved){
                if((base||j.modal)&&Nt(base,j.code,j.modal))Be("arrows");
                else Be("nativeKeys");
            }else if(Nt(base,j.code,j.modal)||Ot(origin,j.dx,j.dy))Be("arrows");
            lastOwnFocus=t.activeElement;
        } finally {
            ownArrow=false; armArrow();
        }
    }
    function Rt(e) {
        return e.keyCode || e.which || {
            Enter: 13,
            Accept: 13,
            Select: 13,
            OK: 13,
            ArrowLeft: 37,
            ArrowUp: 38,
            ArrowRight: 39,
            ArrowDown: 40,
            Left: 37,
            Up: 38,
            Right: 39,
            Down: 40
        }[e.key] || 0;
    }
    function _t() {
        ye = !1, Mt(null), ae = null, ne = null, ce = null, he = null, re = null, 
        ie = 0, clearTimeout(se), clearTimeout(oe), cancelArrows();
        wheelJobs.forEach(function(j){clearTimeout(j.timer);});wheelJobs.length=0;gridIndices=new WeakMap();
    }
    function Ft(e) {
        if (0 !== e) {
            if (e >= 400 && e <= 599) {
                var t = String(e);
                !n.http[t] && n.httpKinds < 20 && (n.http[t] = 0, n.httpKinds++), Object.prototype.hasOwnProperty.call(n.http, t) && (n.http[t] = Math.min(1e6, n.http[t] + 1));
            }
        } else Be("netErrors");
    }
    function mediaHTTP(status,url){
        if(!(status>=400&&status<=599)||typeof url!=="string"||url.length>8192)return;
        var path=url.split(/[?#]/,1)[0];
        if(/\.m3u8$/i.test(path))Be("hlsList");
        else if(/\.(ts|m4s|cmfv|cmfa)$/i.test(path))Be("hlsSegment");
        else if(/\.mpd$/i.test(path))Be("hlsOther");
    }
    function Wt(e) {
        Ft(e.status);try{mediaHTTP(e.status,e.url);}catch(e){}
    }
    function Ht() {
        Be("netErrors");
    }
    function It() {
        this.removeEventListener("loadend", It), Ft(this.status);try{mediaHTTP(this.status,this.responseURL);}catch(e){}
    }
    function qt(e, t) {
        if (e && "VIDEO" === e.tagName && (!Q||Q.contains(e))) try {
            for (var n = e.getVideoPlaybackQuality ? e.getVideoPlaybackQuality() : null, a = 0, i = e.currentTime, r = e.buffered, o = 0; o < r.length && o < 20; o++) if (r.start(o) <= i && r.end(o) >= i) {
                a = r.end(o) - i;
                break;
            }
            var l = {
                event: t,
                at: Math.round((Date.now() - (Ve || Date.now())) / 1e3),
                time: isFinite(i) ? i.toFixed(1) : "N/D",
                dim: e.videoWidth + "×" + e.videoHeight,
                ready: e.readyState,
                network: e.networkState,
                paused: e.paused,
                muted: e.muted,
                frames: n && void 0 !== n.totalVideoFrames ? n.totalVideoFrames : "number" == typeof e.webkitDecodedFrameCount ? e.webkitDecodedFrameCount : null,
                drops: n && void 0 !== n.droppedVideoFrames ? n.droppedVideoFrames : "number" == typeof e.webkitDroppedFrameCount ? e.webkitDroppedFrameCount : null,
                qualityCounter: !!(n && Number.isFinite(n.totalVideoFrames) && Number.isFinite(n.droppedVideoFrames)),
                buffer: a.toFixed(1),
                err: e.error ? e.error.code : 0,
                connected: e.isConnected
            };
            return Se = l, e.isConnected && e.videoWidth && e.readyState >= 2 && !e.paused && (Ce = l), 
            "muestra" !== t && (Ee.push(l), Ee.length > 8 && Ee.shift()), l;
        } catch (e) {}
    }
    function Kt(e) {
        return e ? "+" + e.at + "s " + e.event + " t=" + e.time + "s " + e.dim + " ready/red " + e.ready + "/" + e.network + " frames/desc " + (null === e.frames ? "N/D" : e.frames) + "/" + (null === e.drops ? "N/D" : e.drops) + " búfer " + e.buffer + "s error " + e.err + " " + (e.connected ? "conectado" : "retirado") : "sin datos";
    }
    function Bt(e, t) {
        if (function(e) {
            return e && "VIDEO" === e.tagName && e.autoplay && e.muted && !e.ended && e.paused && e.readyState >= 2 && (Tt(e) || e.offsetWidth > 0 && Tt(Ue(e, ".pantalla,.pn-hero"))) && !St(e.parentElement);
        }(e)) {
            if (t) {
                if ("NotAllowedError" !== je.get(e) || Oe.has(e)) return;
                Oe.add(e), Be("autoplayRetry");
            } else {
                if (je.has(e) || Le.has(e)) return;
                Le.add(e);
            }
            try {
                var n = e.play();
                n && n.catch && n.catch(function() {});
            } catch (e) {
                Xe("play " + Ge(e));
            }
        }
    }
    function Xt(e) {
        if (e.isTrusted && !e.defaultPrevented && (!St(e.target) || Qe(e.target, "video"))) {
            var t = Ue(e.target, ".pantalla,.pn-hero");
            if (t) {
                var n = t.querySelector("video[autoplay]");
                !n || Ue(e.target, ee) && e.target !== n || Bt(n, !0);
            }
        }
    }
    function Jt(e) {
        return "number" == typeof e && isFinite(e) ? Math.max(0, Math.min(1e6, Math.round(e))) : 0;
    }
    function Yt(e) {
        try {
            localStorage.setItem(ze, JSON.stringify({
                start: Ve,
                last: Date.now(),
                state: e,
                errors: n.mediaErrors,
                work: n.fullRatios,
                samples: _e,
                stalls: Fe,
                heap: Ie,
                version:"0.0.17",phase:webPhase,incidents:incidentCount,shortSamples:incidentSamples,lastIncident:incidentResult,
                videoEvidence:Ce?{dim:Ce.dim,ready:Ce.ready,err:Ce.err}:null
            })), Re = !0;
        } catch (e) {
            Re = !1;
        }
    }
    function visibleArea(el) {
        if(!el||!el.isConnected)return 0;
        var rect=el.getBoundingClientRect(), left=Math.max(0,rect.left),top=Math.max(0,rect.top),
            right=Math.min(innerWidth,rect.right),bottom=Math.min(innerHeight,rect.bottom);
        if(right<=left||bottom<=top)return 0;
        for(var node=el,hops=0;node&&hops<64;node=node.parentElement,hops++){
            var style=getComputedStyle(node);
            if(style.display==="none"||Number(style.opacity)===0||node===el&&style.visibility!=="visible")return 0;
            if(node!==el){
                var clipX=/^(hidden|clip|auto|scroll)$/.test(style.overflowX),
                    clipY=/^(hidden|clip|auto|scroll)$/.test(style.overflowY);
                if(clipX||clipY){
                    var bounds=node.getBoundingClientRect();
                    if(clipX){left=Math.max(left,bounds.left+node.clientLeft);right=Math.min(right,bounds.left+node.clientLeft+node.clientWidth);}
                    if(clipY){top=Math.max(top,bounds.top+node.clientTop);bottom=Math.min(bottom,bounds.top+node.clientTop+node.clientHeight);}
                    if(right<=left||bottom<=top)return 0;
                }
            }
        }
        // A deeper tree has not been fully verified; do not claim visibility.
        return node?0:Math.max(0,right-left)*Math.max(0,bottom-top);
    }
    // Explicit yellow-key action can find a scrollable off-screen player, unlike
    // the diagnostic, which must not describe a hidden player as visible.
    function centerableArea(el){
        var box=el.getBoundingClientRect();
        if(box.width<=1||box.height<=1)return 0;
        for(var node=el,hops=0;node&&hops<64;node=node.parentElement,hops++){
            var style=getComputedStyle(node);
            if(style.display==="none"||Number(style.opacity)===0||node===el&&style.visibility!=="visible")return 0;
            if(node!==el){
                var x=/^(hidden|clip|auto|scroll)$/.test(style.overflowX),y=/^(hidden|clip|auto|scroll)$/.test(style.overflowY);
                if(x&&!node.clientWidth||y&&!node.clientHeight)return 0;
                var r=node.getBoundingClientRect();
                if(/^(hidden|clip)$/.test(style.overflowX)&&(box.right<=r.left||box.left>=r.right)||
                   /^(hidden|clip)$/.test(style.overflowY)&&(box.bottom<=r.top||box.top>=r.bottom))return 0;
            }
        }
        return node?0:box.width*box.height;
    }
    // Read-only diagnostics: consistent selection with real fullscreen priority.
    function diagnosticVideo(center) {
        var scope=t.fullscreenElement||t.webkitFullscreenElement||null;
        if(scope===t.body||scope===t.documentElement||scope&&!scope.isConnected)scope=null;
        if(!scope&&cssPlayer&&Q&&Q.isConnected&&visibleArea(Q)>0)scope=Q;
        if(scope&&scope.tagName==="VIDEO")return (center?ct(scope)&&(visibleArea(scope)||centerableArea(scope)):visibleArea(scope))?scope:null;
        var list=(scope||t).getElementsByTagName("video"),best=null,bestScore=-1;
        for(var ix=0;ix<list.length&&ix<30;ix++){
            var el=list[ix]; if(!el.isConnected)continue;
            var area=visibleArea(el),visible=area>0,active=ct(el);
            if(center&&!active)continue;
            if(!area&&center)area=centerableArea(el);
            if(!area)continue;
            var score=(visible?4:0)+(active?2:0)+(el.videoWidth>0?1:0)+Math.min(1,area/(Math.max(1,innerWidth*innerHeight)*2));
            if(score>bestScore){bestScore=score;best=el;}
        }
        // If fullscreen contains no video, describe the available elements, not the unrelated preview as current.
        return best;
    }
    function cancelIncident(reason) {
        clearTimeout(incidentTimer);incidentTimer=0;
        if(incident){incident=null;if(reason){incidentResult=reason;incidentHint="observación cancelada por transición";}}
    }
    function startIncident(video,event) {
        if(i||r||t.hidden||!video||!video.isConnected||video.seeking||video.ended||incident||incidentLastStart!==null&&Date.now()-incidentLastStart<30000)return;
        if(event!=="error"&&(video.paused||!video.videoWidth))return;
        if(cssPlayer&&Q&&!Q.contains(video)||diagnosticVideo()!==video)return;
        var sample=qt(video,"incidencia "+event);if(!sample)return;
        incidentLastStart=Date.now();incidentCount=Jt(incidentCount+1);incidentLast=sample;
        incidentResult=event==="error"?"evento de error multimedia":"espera de datos o decodificación";
        incidentHint="en observación";
        if(event==="error"&&video.paused){incidentHint="error con vídeo pausado; sin inferencia";return;}
        incident={video:video,initial:sample,step:0,at:incidentLastStart,pattern:"",same:0};
        incidentTimer=setTimeout(sampleIncident,3000);
    }
    function sampleIncident() {
        incidentTimer=0;if(!incident)return;
        var job=incident,video=job.video;
        if(i||r||t.hidden||!video.isConnected||video.paused||video.ended||video.seeking||diagnosticVideo()!==video){cancelIncident("transición del reproductor");return;}
        var current=qt(video,"muestra breve");
        if(!current){cancelIncident("datos no disponibles");return;}
        incidentSamples=Jt(incidentSamples+1);incidentLast=current;
        var prev=job.initial,now=Number(current.time),old=Number(prev.time),frames=current.frames,oldFrames=prev.frames;
        if(Number.isFinite(now)&&Number.isFinite(old)&&now-old>=.5){
            if(prev.qualityCounter&&current.qualityCounter&&Number.isFinite(frames)&&Number.isFinite(oldFrames)&&frames>=oldFrames){
                if(frames===oldFrames)incidentResult="reloj avanza sin avance de frames";
                else if(Number.isFinite(current.drops)&&Number.isFinite(prev.drops)&&current.drops>=prev.drops&&frames-oldFrames===current.drops-prev.drops)incidentResult="avance sólo en descartes";
                else incidentResult="avance de reloj y frames";
            }else incidentResult="reloj avanza; contador no concluyente";
        }else if(Number.isFinite(now)&&Number.isFinite(old)&&now>=old)incidentResult=Number(current.buffer)<.5||current.ready<3?"reloj lento y pocos datos":"reloj lento con datos";
        else incidentResult="medición no concluyente";
        var pattern=incidentResult;
        job.same=pattern===job.pattern?job.same+1:1;job.pattern=pattern;
        if(job.same<2)incidentHint="una muestra; sin confirmación repetida";
        if(job.same>=2){
            incidentHint=pattern==="reloj avanza sin avance de frames"||pattern==="avance sólo en descartes"?"posible incidencia de decodificación/presentación; no confirma pantalla negra":pattern==="reloj lento y pocos datos"?"posible espera de datos; no identifica servidor o red":pattern==="reloj lento con datos"?"posible bloqueo con datos disponibles":pattern==="avance de reloj y frames"?"avance observado en dos intervalos; no prueba imagen visible":"evidencia no concluyente";
        }
        job.initial=current;job.step++;
        if(job.step<3){incidentTimer=setTimeout(sampleIncident,Math.max(0,job.at+[3000,8000,15000][job.step]-Date.now()));}
        else incident=null;
    }
    function Qt() {
        Ke = null, qe = null, We = 0;
    }
    function Ut() {
        _e = Jt(_e + 1), null !== (He = function() {
            try {
                var t = e.performance && e.performance.memory;
                if (t && Number.isFinite(t.usedJSHeapSize) && Number.isFinite(t.totalJSHeapSize) &&
                    Number.isFinite(t.jsHeapSizeLimit) && t.usedJSHeapSize > 0 &&
                    t.usedJSHeapSize <= t.totalJSHeapSize && t.totalJSHeapSize <= t.jsHeapSizeLimit &&
                    !(t.usedJSHeapSize === t.totalJSHeapSize && t.usedJSHeapSize % 1000000 === 0)) return Math.round(t.usedJSHeapSize / 1048576);
            } catch (e) {}
            return null;
        }()) && (Ie = null === Ie ? He : Math.max(He, Ie));
        var n = t.getElementsByTagName("video"), a = diagnosticVideo();
        if (!a || a.paused || a.ended || a.seeking || !a.videoWidth || a.playbackRate <= 0)
            return ke = n.length ? "sin vídeo activo" : "sin vídeo en DOM", void Qt();
        var o = qt(a, "muestra"), l = Date.now(), c = a.currentTime, s = o && Number.isFinite(o.frames) && o.frames > 0 ? o.frames : null, d = o && o.qualityCounter && Number.isFinite(o.drops) && o.drops >= 0 && o.drops <= s ? o.drops : null;
        (ke = a.readyState < 3 ? "datos insuficientes" : null === s ? "contador no disponible" : "muestra activa", 
        Ke === a && qe && l - qe.at >= 45e3 && c >= qe.time && (null === s || null === qe.frames || s >= qe.frames)) ? (c - qe.time >= 1 && null !== s && null !== qe.frames && s === qe.frames && (Te = Jt(Te + 1), 
        Xe("avance de reloj sin avance de frames")), c - qe.time >= 1 && null !== s && null !== qe.frames && null !== d && null !== qe.drops && d >= qe.drops && s > qe.frames && s - qe.frames === d - qe.drops && (Me = Jt(Me + 1), 
        ke = "sólo descartes en intervalo"), c - qe.time < .25 && (null === s || null === qe.frames || s === qe.frames) ? (ke = a.readyState < 3 || o && Number(o.buffer) < .5 ? "reloj lento y pocos datos" : "reloj lento con datos", 
        2 === ++We && (Fe = Jt(Fe + 1), Xe("vídeo sin avance en dos muestras"))) : We = 0) : We = 0;
        Ke = a, qe = {
            at: l,
            time: c,
            frames: s,
            drops: d
        };
    }
    function $t() {
        clearTimeout(Ne), i || r || t.hidden || (Ne = setTimeout(function() {
            Ut(), Re && Yt("activo"), $t();
        }, 6e4));
    }
}(window, document), function() {
    "use strict";
    if (window.top === window && "https://epictvparaiphone.top" === location.origin && !window.__epicLiteUserScript011) {
        try {
            Object.defineProperty(window, "__epicLiteUserScript011", {
                value: !0
            });
        } catch (e) {}
        var e = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1", t = navigator.userAgent, n = navigator.standalone, a = 0, i = !1, r = null, o = null, l = null, c = !1, s = 0, d = "function" == typeof WeakSet ? new WeakSet : null, u = ".velo.centro.bloqueo", p = [];
        t !== e && T(navigator, "userAgent", e), T(navigator, "standalone", !0);
        document.addEventListener("keyup",function(ev){if(ev.isTrusted)delete heldControl[ev.keyCode];},true);
        window.addEventListener("blur",function(){heldControl=Object.create(null);});
        document.addEventListener("visibilitychange",function(){if(document.hidden)heldControl=Object.create(null);});
        var f = window.matchMedia;
        if ("function" == typeof f) try {
            window.matchMedia = function(e) {
                var t = f.call(window, e);
                return "string" == typeof e && /^\(\s*display-mode\s*:\s*standalone\s*\)$/i.test(e.trim()) && T(t, "matches", !0), 
                t;
            };
        } catch (e) {}
        var secondaryPaused=false,secondaryFrozen=false;
        var m = 'form,input:not([type="hidden"]),textarea,select,[contenteditable="true"],iframe,[autocomplete="one-time-code"],[autocomplete="current-password"]', v = null, h = 0, g = 0, y = 0, b = 0, w = 0, x = "—";
        document.addEventListener("click", function(e) {
            e.isTrusted && F();
        }, !0), document.addEventListener("visibilitychange", function() {
            document.hidden ? (F(),pauseSecondary()) : resumeSecondary();
        }), document.addEventListener("freeze",function(){secondaryFrozen=true;pauseSecondary();}),
        document.addEventListener("resume",function(){secondaryFrozen=false;resumeSecondary();}),
        window.addEventListener("pageshow",function(e){if(e.persisted){secondaryFrozen=false;resumeSecondary();}}),
        "function" == typeof MutationObserver && (o = new MutationObserver(function(e) {
            if(secondaryPaused)return;
            for (var t = 0; t < e.length; t++) if (V(e[t])) return void N();
        }), r = new MutationObserver(function(e) {
            if(secondaryPaused)return;
            for (var t = 0; t < e.length; t++) if (V(e[t])) return void N();
        })), secondaryPaused=true,resumeSecondary(), document.addEventListener("DOMContentLoaded", N), N(), document.addEventListener("keydown", function(e) {
            if (!(e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)) {
                if(e.isTrusted&&([461,27,404,405,406].indexOf(e.keyCode)>=0||e.keyCode===13&&l&&l.isConnected)){
                    var now=Date.now(),previous=heldControl[e.keyCode];
                    heldControl[e.keyCode]=now;
                    if(e.repeat||previous!==undefined&&now-previous<1000){e.preventDefault();e.stopImmediatePropagation();return;}
                }
                if(diagKey(e))return;
                var t = e.keyCode;
                if (461 !== t && 27 !== t && F(), e.repeat) 461 === t && e.isTrusted && (e.preventDefault(), 
                e.stopImmediatePropagation()); else {
                    if (461 === t && e.isTrusted) {
                        if (l && l.isConnected) return e.preventDefault(), e.stopImmediatePropagation(), 
                        F(), void _();
                        if (document.activeElement && document.activeElement.closest && document.activeElement.closest(m)) {
                            F(), e.preventDefault(), e.stopImmediatePropagation();
                            try {
                                document.activeElement.blur();
                            } catch (e) {}
                            return;
                        }
                        e.preventDefault(), e.stopImmediatePropagation();
                        var n = Date.now();
                        if (n - y < 250) return;
                        return y = n, void function() {
                            b++;
                            for (var e = document.querySelectorAll('.velo,dialog[open],[aria-modal="true"]'), t = null, n = e.length - 1; n >= 0; n--) if (W(e[n])) {
                                t = e[n].closest(".velo") || e[n];
                                break;
                            }
                            if(t&&k(t))return F(),void(x="diálogo protegido");
                            var pp=document.getElementById("peli-pantalla");
                            if(pp&&pp.isConnected&&W(pp)&&(!t||t.contains(pp))) {
                                var inner=pp.querySelector(".rep-panel .rep-x");
                                if(inner&&W(inner))return F(),inner.click(),void(x="cerrar panel de reproducción");
                                var back=pp.querySelector(".rep-atras,button.cerrar");
                                if(back&&!back.disabled){
                                    var vod=pp.classList.contains("rep"), episode=pp.querySelector(".rep-datos")||Array.from(pp.querySelectorAll(".rep-accion")).some(function(e){return /episodio|cap[ií]tulo/i.test(e.textContent);});
                                    var old=document.querySelector(".peli-ficha");F();back.click();x="volver dentro de reproducción";
                                    // A film may reopen its detail immediately by the site's own handler. Close only that new, non-protected film sheet.
                                    if(vod&&!episode&&!pp.isConnected){var fresh=document.querySelector(".peli-ficha");if(fresh&&fresh!==old&&!k(fresh)){var close=H(fresh,".pn-atras,button.cerrar,button[aria-label=\"Volver\"]");if(close)close.click();}}
                                    return;
                                }
                            }
                            var panel=H(document,"#peli-pantalla.rep.con-panel .rep-panel .rep-x");
                            if(panel)return F(),panel.click(),void(x="cerrar panel de reproducción");
                            if (t) return F(), k(t) ? void (x = "diálogo protegido") : (a = H(t, '.rep-atras,.pn-atras,.cc-atras,.volver-caja,button.cerrar,button[aria-label="Cerrar"],button[aria-label="Volver"]')) ? (a.click(), 
                            void (x = "cerrar vista")) : void (x = "diálogo nativo");
                            var a;
                            if (a = H(document, document.documentElement.classList.contains("grande") ? ".volver-caja,.cc-atras,.pn-volver,.rep-atras" : ".pn-volver,.rep-atras")) return F(), 
                            a.click(), void (x = "volver dentro de web");
                            if (document.fullscreenElement || document.webkitFullscreenElement) {
                                F();
                                try {
                                    var i = document.exitFullscreen || document.webkitExitFullscreen;
                                    i && i.call(document);
                                } catch (e) {}
                                x = "salir pantalla completa";
                            } else {
                                if (document.documentElement.classList.contains("grande")) return F(), void (x = "pantalla completa del sitio");
                                var l = Date.now();
                                if (g && l - g <= 3e3) {
                                    F(), w++, x = "salida confirmada";
                                    try {
                                        window.close();
                                    } catch (e) {}
                                } else F(), g = l, x = "aviso salida", (v = document.createElement("div")).setAttribute("role", "status"), 
                                v.setAttribute("data-epic-exit-notice", "true"), v.style.cssText = "position:fixed;left:50%;bottom:18%;transform:translateX(-50%);z-index:2147483646;padding:14px 26px;background:#141a24;color:#fff;border:1px solid #acb6c8;border-radius:12px;font:600 22px sans-serif;max-width:80%;text-align:center;pointer-events:none;", 
                                v.textContent = "Pulsa Atrás de nuevo para salir", (document.body || document.documentElement).appendChild(v), 
                                h = setTimeout(F, 3e3);
                            }
                        }();
                    }
                    if (!(l && l.isConnected || 406 !== t && 405 !== t)) {
                        var a = document.activeElement;
                        if (a && a.closest && a.closest(m)) return;
                        var i = a && a.closest && a.closest(u);
                        if (i && k(i)) return;
                    }
                    406 === t || l && l.isConnected && (461 === t || 27 === t) ? (e.preventDefault(), 
                    e.stopImmediatePropagation(), _()) : 405 === t && function() {
                        var e = R(true);
                        if (!e) return !1;
                        var t = e.getBoundingClientRect();
                        if (t.top < 0 || t.bottom > innerHeight || t.left < 0 || t.right > innerWidth) {
                            try {
                                e.scrollIntoView({
                                    block: "center",
                                    inline: "center"
                                });
                            } catch (t) {
                                try {
                                    e.scrollIntoView();
                                } catch (e) {
                                    return !1;
                                }
                            }
                            return !0;
                        }
                        return !1;
                    }() && (e.preventDefault(), e.stopImmediatePropagation());
                }
            }
        }, !0), window.addEventListener("pagehide", function(e) {
            F(),heldControl=Object.create(null),pauseSecondary(), e.persisted || (c = !0,p.length = 0);
        });
    }
    function T(e, t, n) {
        try {
            return Object.defineProperty(e, t, {
                configurable: !0,
                get: function() {
                    return n;
                }
            }), e[t] === n;
        } catch (e) {
            return !1;
        }
    }
    function M(e) {
        e = String(e || "").toLowerCase();
        try {
            return e.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
        } catch (t) {
            return e.replace(/\s+/g, " ");
        }
    }
    function k(e) {
        if (!e) return !1;
        if (e.matches && e.matches(m)) return !0;
        if (e.querySelector && e.querySelector(m)) return !0;
        var t = M(e.textContent);
        return /iniciar sesion|inicio de sesion|sesion caducada|sesion expirada|contrasena|password|sign in|log in|login|autenticacion|autenticar|verificacion|verifica tu|verificar tu|codigo de acceso|codigo de seguridad|codigo de verificacion|codigo temporal|captcha|acceso denegado|no autorizado|autorizar acceso|autoriza el acceso|autorizacion requerida|comprueba tu identidad|confirma tu identidad|access denied|unauthorized|verify your identity/.test(t);
    }
    function D(e) {
        if (k(e)) return !1;
        var t = M(e.textContent);
        return /guardala como app|guardar(?:la)? como app|abrir como app web|anadir a (?:la )?pantalla de inicio|agregar a (?:la )?pantalla de inicio/.test(t);
    }
    function j(e) {
        var t, n, a = !1;
        try {
            var i = new Uint8Array(16);
            return window.crypto.getRandomValues(i), n = "__epic_own_diag_" + Array.from(i).map(function(e) {
                return ("0" + e.toString(16)).slice(-2);
            }).join(""), (t = window[e]) && null === t.getItem(n) ? (t.setItem(n, "test"), a = !0, 
            "test" === t.getItem(n) ? "lectura/escritura correcta" : "lectura no confirmada") : "no comprobado";
        } catch (e) {
            return "no disponible o bloqueado";
        } finally {
            if (a) try {
                t.removeItem(n);
            } catch (e) {}
        }
    }
    function L(e) {
        return "none" === e.style.getPropertyValue("display") && "important" === e.style.getPropertyPriority("display");
    }
    function O(e) {
        for (var t = 0; t < p.length; t++) if (p[t].node === e) return p[t];
        return null;
    }
    function P(e) {
        var t = e.node;
        L(t) && (e.value ? t.style.setProperty("display", e.value, e.priority) : t.style.removeProperty("display"));
    }
    function pauseSecondary(){
        if(secondaryPaused)return;
        secondaryPaused=true;clearTimeout(s);i=false;
        if(r)r.disconnect();if(o)o.disconnect();
    }
    function resumeSecondary(){
        if(!secondaryPaused||secondaryFrozen||document.hidden||c)return;
        secondaryPaused=false;
        if(r)r.observe(document,{childList:true,subtree:true,characterData:true,attributes:true,
            attributeFilter:["class","type","role","autocomplete","contenteditable"]});
        N();
    }
    function A() {
        if (!c&&!secondaryPaused) {
            var e, t, n, i = document.querySelectorAll(u), r = [];
            if (o) for (o.disconnect(), e = 0; e < i.length && e < 32; e++) o.observe(i[e], {
                attributes: !0,
                attributeFilter: [ "style" ]
            });
            for (e = 0; e < i.length && e < 32; e++) D(i[e]) && r.push(i[e]);
            for (e = p.length - 1; e >= 0; e--) r.indexOf(p[e].node) < 0 && (P(p[e]), p.splice(e, 1));
            for (e = 0; e < r.length; e++) n = O(t = r[e]), L(t) || (n || (n = {
                node: t,
                value: "",
                priority: ""
            }, p.push(n)), n.value = t.style.getPropertyValue("display"), n.priority = t.style.getPropertyPriority("display"), 
            t.style.setProperty("display", "none", "important"), d && !d.has(t) && (d.add(t), 
            a++));
        }
    }
    function z(e, t) {
        if (!e) return !1;
        var n = 1 === e.nodeType ? e : e.parentElement;
        if (!n) return !1;
        if (O(n) || n.closest && n.closest(u)) return !0;
        if (t) {
            if (n.querySelector && n.querySelector(u)) return !0;
            for (var a = 0; a < p.length; a++) if (n.contains && n.contains(p[a].node)) return !0;
        }
        return !1;
    }
    function V(e) {
        var t = e.target;
        if ("attributes" === e.type && "style" === e.attributeName) return !!t && (O(t) || t.matches && t.matches(u)) && !L(t);
        if (z(t, !1)) return !0;
        if ("childList" === e.type) for (var n = [ e.addedNodes, e.removedNodes ], a = 0; a < n.length; a++) for (var i = 0; n[a] && i < n[a].length; i++) if (z(n[a][i], !0)) return !0;
        return !1;
    }
    function N() {
        if (!i && !c && !secondaryPaused) {
            i = !0;
            s = setTimeout(function() {
                i = !1, A();
            }, 50);
        }
    }
    function R(center) {
        var api=window.__epicTV004,e=api&&(center&&api.centerVideo?api.centerVideo():api.diagnosticVideo&&api.diagnosticVideo());
        if(!e||e.paused||e.ended||!e.videoWidth||e.closest&&e.closest(".velo.centro.bloqueo"))return null;
        var r=e.getBoundingClientRect(),style=getComputedStyle(e);
        return r.width&&r.height&&style.display!=="none"&&style.visibility!=="hidden"?e:null;
    }
    function reportLines(page) {
        var i = page===0||page===1?R():null, r = !1;
        try {
            r = window.matchMedia("(display-mode: standalone)").matches;
        } catch (e) {}
        var o = i ? i.getBoundingClientRect() : null, c = [ "Epic+LG · Diagnóstico", "UA al iniciar documento (puede estar ya sustituido): " + t, "Identidad JS actual: " + navigator.userAgent, "Coincide con perfil iPhone antes de inyección: " + (t === e ? "sí" : "no"), "HTTP: verificar en Web Inspector; el valor JavaScript no lo demuestra.", "Standalone inicial: " + String(n) + " · actual: " + String(navigator.standalone) + " · media: " + r, "Compatibilidad: " + JSON.stringify(window.__epicCompatLab || {}), "Ventana: " + innerWidth + " × " + innerHeight + " · avisos ocultados: " + a, i ? "Vídeo en marcha: " + i.videoWidth + " × " + i.videoHeight + " · readyState: " + i.readyState + " · Y: " + Math.round(o.top) : "Sin vídeo activo detectado.", "Azul/Volver: regresar. Amarillo: centrar vídeo. Verde: configuración visual.", "Atrás: " + b + " · salidas confirmadas " + w + " · " + x ].concat(page!==0?[]:function() {
            var e = !1, t = !1, n = "desconocido", a = !1;
            try {
                e = "object" == typeof window.indexedDB;
            } catch (e) {}
            try {
                t = "object" == typeof navigator.serviceWorker;
            } catch (e) {}
            try {
                n = "boolean" == typeof navigator.cookieEnabled ? navigator.cookieEnabled ? "habilitadas" : "deshabilitadas" : "desconocido";
            } catch (e) {}
            try {
                a = !0 === window.isSecureContext;
            } catch (e) {}
            return [ "Contexto HTTPS seguro: " + (a ? "sí" : "no"), "Cookies según el navegador: " + n + " (no prueba una sesión ni su persistencia)", "Almacenamiento local: " + j("localStorage"), "Almacenamiento de pestaña: " + j("sessionStorage"), "IndexedDB: " + (e ? "API presente" : "no disponible") + " · Service Worker: " + (t ? "API presente" : "no disponible"), "La autorización corresponde al sitio. Inicia sesión normalmente si se solicita; no se copian cookies ni credenciales." ];
        }());
        try {
            window.__epicTV004 && (c = c.concat([ "" ], window.__epicTV004.snapshot(page===1?"media":page===2?"resources":page===5?"session":undefined)));
        } catch (e) {
            c.push("Diagnóstico TV no disponible");
        }
        return c;
    }
    var diagPage=-1,diagIndex=0,diagFocus=null,diagBody=null,diagStatus=null;
    var heldControl=Object.create(null);
    var diagNames=["Iniciar diagnóstico","Diagnóstico de reproducción","Rendimiento y recursos","Configuración visual","Centrar y ajustar vídeo","Última sesión","Restablecer ajustes visuales"];
    var diagSub=["Comprobar el funcionamiento de la aplicación","Vídeo, audio, búfer y fotogramas","Memoria, estabilidad y carga de trabajo","Carátulas, tamaños y proporciones","Centrar la posición del reproductor sin cambiar la imagen","Consultar incidencias anteriores","Recuperar los valores originales"];
    function makeDiag(tag,text,css){var el=document.createElement(tag);if(text)el.textContent=text;if(css)el.style.cssText=css;return el;}
    function closeDiag(){if(l){l.remove();l=null;}diagPage=-1;diagBody=diagStatus=null;var before=diagFocus;diagFocus=null;if(before&&W(before)){try{before.focus({preventScroll:true});}catch(e){}}}
    function centerAction(){var video=R(true);if(!video)return "No se detecta vídeo activo que pueda centrarse.";var rect=video.getBoundingClientRect();if(rect.top>=0&&rect.bottom<=innerHeight&&rect.left>=0&&rect.right<=innerWidth)return "El vídeo ya está dentro de la pantalla. No se ha modificado nada.";try{video.scrollIntoView({block:"center",inline:"center"});return "Vídeo centrado. Se conserva su resolución y proporción.";}catch(e){return "No se pudo centrar el vídeo.";}}
    function diagButton(text,sub,action){var btn=makeDiag("button",null,"display:block;width:100%;text-align:left;color:#f4faf6;background:#1a3028;border:1px solid #547063;border-radius:10px;padding:.45em .7em;font:600 1em/1.2 Arial,sans-serif;cursor:pointer;box-sizing:border-box;min-width:0;");btn.type="button";btn.appendChild(makeDiag("span",text,"display:block;overflow-wrap:break-word"));if(sub)btn.appendChild(makeDiag("span",sub,"display:block;font:400 .78em/1.25 Arial,sans-serif;color:#acbfb4;margin-top:.2em"));btn.addEventListener("focus",function(){btn.style.borderColor="#d6ff4c";btn.style.outline="3px solid #d6ff4c";btn.style.color="#d6ff4c";});btn.addEventListener("blur",function(){btn.style.borderColor="#547063";btn.style.outline="none";btn.style.color="#f4faf6";});btn.addEventListener("click",action);return btn;}
    function openDiag(){
        diagFocus=document.activeElement;diagIndex=0;
        l=makeDiag("section",null,"position:fixed;top:4%;right:9%;bottom:4%;left:9%;z-index:2147483647;overflow:hidden;display:flex;flex-direction:column;margin:0;padding:2.1vh 2.4vw;background:#10231d;color:#f4faf6;font:600 2.1vh/1.3 Arial,sans-serif;box-sizing:border-box;border:1px solid #4d6458;border-radius:14px;");l.setAttribute("role","dialog");l.setAttribute("aria-label","Diagnóstico y configuración");l.setAttribute("aria-modal","true");l.setAttribute("data-epic-compat-report","true");(document.body||document.documentElement).appendChild(l);renderDiag(-1);
    }
    function renderDiag(page,message){
        if(!l||!l.isConnected)return;
        diagPage=page;l.textContent="";l.setAttribute("data-diag-page",String(page));
        var head=makeDiag("div",null,"display:flex;justify-content:space-between;align-items:center;margin-bottom:1vh;color:#d6ff4c;font:700 1.15em Arial,sans-serif");head.appendChild(makeDiag("span","Epic+LG"));head.appendChild(makeDiag("span","0.0.17","font:400 .78em Arial,sans-serif;color:#afc3b6"));l.appendChild(head);
        l.appendChild(makeDiag("h2",page<0?"Diagnóstico y configuración":diagNames[page],"font:700 1.32em/1.15 Arial,sans-serif;margin:0 0 1.2vh;color:#f4faf6"));
        diagBody=makeDiag("div",null,"flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:.8vh;padding:4px;box-sizing:border-box;");l.appendChild(diagBody);
        var api=window.__epicTV004;
        if(page<0){diagNames.forEach(function(name,idx){var btn=diagButton(name,diagSub[idx],function(){diagIndex=idx;renderDiag(idx);});btn.setAttribute("data-diag-index",String(idx));diagBody.appendChild(btn);});}
        else if(page===3){
            var v=api.visualSettings();
            function choose(label,sub,patch){diagBody.appendChild(diagButton(label,sub,function(){var at=Array.prototype.indexOf.call(diagBody.querySelectorAll("button"),document.activeElement);api.setVisual(patch);renderDiag(3);var arr=diagBody.querySelectorAll("button");if(arr[at])arr[at].focus();}));}
            var prof={auto:"Automático",compact:"Pequeño",balanced:"Normal",large:"Grande"};
            choose("Tamaño de carátulas: "+prof[v.profile],"OK: siguiente tamaño · Automático / Pequeño / Normal / Grande",{profile:["auto","compact","balanced","large"][( ["auto","compact","balanced","large"].indexOf(v.profile)+1)%4]});
            choose("Escala de textos y controles: "+v.text+"%","Izquierda / derecha: ajustar en pasos del 5% · OK: aumentar",{text:v.text>=125?85:v.text+5});
            var fits={contain:"Imagen completa sin recortes",cover:"Rellenar espacio disponible",original:"Proporción original de la web"};
            choose("Proporción: "+fits[v.fit],"OK: cambiar la proporción de las carátulas. No afecta al vídeo.",{fit:["contain","cover","original"][( ["contain","cover","original"].indexOf(v.fit)+1)%3]});
            diagBody.appendChild(diagButton("Restablecer valores","Volver a los valores predeterminados",function(){diagIndex=3;renderDiag(6);}));
        }else if(page===4){
            diagBody.appendChild(makeDiag("p",message||"Esta función es opcional: solo centra un vídeo desplazado, sin cambiar su resolución, tamaño ni proporción.","font:400 1em/1.4 Arial,sans-serif;margin:.5em 0;"));diagBody.appendChild(diagButton("Centrar vídeo ahora",null,function(){renderDiag(4,centerAction());}));
        }else if(page===6){
            diagBody.appendChild(makeDiag("p",message||"Solo se restablecerán los ajustes de aspecto de Epic+LG. No se borrarán credenciales, cookies ni preferencias del sitio.","font:400 1em/1.4 Arial,sans-serif;margin:.5em 0;"));diagBody.appendChild(diagButton("Confirmar restablecimiento",null,function(){api.resetProfile();renderDiag(3);}));
        }else{
            var lines=reportLines(page);if(page===1)lines=lines.filter(function(x){return /^(Vídeo|Sin vídeo|Multimedia|Último vídeo|Cronología vídeo|Códecs|Autoplay|Últimos eventos|Muestra vídeo|Incidencias vídeo|HTTP multimedia|Interpretación de vídeo)/.test(x);});if(page===2)lines=lines.filter(function(x){return /^(TV |Perfil TV|CSS nativo|Mando|Entrada real|Carga de adaptación|Modo:|Interfaz TV|Sesión actual|Observación pasiva|Recursos|Presupuesto geométrico|Refinamiento|Imágenes|HTTP observado|Cola mando|Inicio web|Trabajo propio)/.test(x);});if(page===5)lines=lines.filter(function(x){return /^(Sesión actual|Sesión anterior detalle|Observación pasiva|Último vídeo|Cronología vídeo|Últimos eventos|HTTP observado|Inicio web|Incidencias vídeo|HTTP multimedia|Interpretación de vídeo)/.test(x);});
            var report=makeDiag("pre",lines.join("\n\n"),"margin:0;white-space:pre-wrap;overflow-wrap:break-word;font:400 .92em/1.42 Arial,sans-serif;color:#e6f4eb;");report.setAttribute("data-epic-diagnostic-details","true");diagBody.appendChild(report);
            diagBody.appendChild(diagButton("Actualizar datos",null,function(){renderDiag(page);}));
        }
        if(page>=0)diagBody.appendChild(diagButton("Volver al menú",null,function(){renderDiag(-1);}));
        var footer=makeDiag("div","▲ ▼ Navegar   ·   OK Seleccionar   ·   Verde Ajustes visuales   ·   Amarillo Centrar vídeo   ·   Azul / Atrás Volver","border-top:1px solid #53675b;padding-top:1.2vh;margin-top:1vh;color:#d4e5da;font:400 .78em/1.3 Arial,sans-serif;flex:none;");l.appendChild(footer);
        var btns=diagBody.querySelectorAll("button");if(page<0&&btns[diagIndex])btns[diagIndex].focus();else if(page===0||page===1||page===2||page===5){diagBody.tabIndex=-1;diagBody.focus({preventScroll:true});}else if(btns[0])btns[0].focus();
    }
    function diagKey(ev){
        if(!l||!l.isConnected)return false;var key=ev.keyCode||ev.which;
        if([13,27,37,38,39,40,404,405,406,461].indexOf(key)<0)return false;
        ev.preventDefault();ev.stopImmediatePropagation();
        if(ev.repeat&&(key===13||key===27||key===461||key===404||key===405||key===406))return true;
        if(key===461||key===27||key===406){if(diagPage>=0)renderDiag(-1);else closeDiag();return true;}
        if(key===404){diagIndex=3;renderDiag(3);return true;}
        if(key===405){diagIndex=4;renderDiag(4,centerAction());return true;}
        var buttons=Array.from(diagBody.querySelectorAll("button")),idx=buttons.indexOf(document.activeElement);
        if(key===13){if(idx>=0)buttons[idx].click();return true;}
        if(diagPage===3&&idx===1&&(key===37||key===39)){var api=window.__epicTV004,v=api.visualSettings();api.setVisual({text:Math.max(85,Math.min(125,v.text+(key===37?-5:5)))});renderDiag(3);diagBody.querySelectorAll("button")[1].focus();return true;}
        if(diagPage===0||diagPage===1||diagPage===2||diagPage===5){if(idx<0){if(key===38||key===40){diagBody.scrollTop+=(key===38?-1:1)*Math.round(innerHeight*.18);if(key===40&&diagBody.scrollTop+diagBody.clientHeight>=diagBody.scrollHeight-4&&buttons[0])buttons[0].focus();}return true;}if(idx===0&&key===38){diagBody.focus();diagBody.scrollTop=Math.max(0,diagBody.scrollTop-innerHeight*.18);return true;}}
        var next=idx<0?0:Math.max(0,Math.min(buttons.length-1,idx+(key===38||key===37?-1:1)));if(buttons[next]){buttons[next].focus();buttons[next].scrollIntoView({block:"nearest",inline:"nearest"});}return true;
    }
    function _(){if(l&&l.isConnected){closeDiag();return;}openDiag();}
    function F() {
        clearTimeout(h), g = 0, v && (v.remove(), v = null);
    }
    function W(e) {
        if (!e || !e.isConnected || e.disabled || e.closest("[hidden]")) return !1;
        var t = e.getBoundingClientRect(), n = getComputedStyle(e);
        return t.width > 1 && t.height > 1 && "none" !== n.display && "hidden" !== n.visibility && "none" !== n.pointerEvents;
    }
    function H(e, t) {
        for (var n = e.querySelectorAll(t), a = n.length - 1; a >= 0; a--) if (W(n[a])) return n[a];
        return null;
    }

}();