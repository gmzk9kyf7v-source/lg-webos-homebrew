# Epic+LG — auditoría transversal y registro único de causas
**Fecha:** 2026-12-31. **Base congelada:** 0.0.32, commit `4634829738504cd0c075e8af9ddc633d84ff56ce`. No es una actualización ni modifica el catálogo.

## 1. Alcance y valoración
Se inventariaron 14 ramas de GitHub, 8.326 entradas de árbol (contando coincidencias entre ramas), 47 blobs IPK distintos presentes en sus puntas, 43 documentos técnicos seleccionados y el historial de 15 rutas IPK entre 0.0.19 y 0.0.32. El inventario no equivale a probar cada IPK ni a reconstruir todos los commits de todas las ramas. Las seis versiones R5, 0.0.28–0.0.32 se extrajeron de sus IPK oficiales y se compararon con idéntica carga. Las familias Chromium/LAB y Lite no deben mezclarse como si fueran la misma arquitectura. Los experimentos R6/R7 quedan fuera de la base productiva; no se reintroduce intervención nativa.

### Inventario de ramas antes de esta auditoría
| Rama | Commit inspeccionado | Familia |
|---|---|---|
| `audit/lite-0.1.1` | [`39ac6de32d4b`](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/39ac6de32d4be690c49c25208a7fd4eee4adc0f7) | Lite/validación |
| `backup/epic-lab-0.1.3` | [`23c2597e5ce3`](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/23c2597e5ce37ffb7cd5fe9bd3c20ab9964a1ba5) | Chromium/LAB/experimento |
| `backup/epic-lab-0.1.13` | [`65387c82c17f`](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/65387c82c17fe6eaa92914c0bea2417d3c555475) | Chromium/LAB/experimento |
| `chromium-lg` | [`8a980d3ac37d`](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/8a980d3ac37d2bfca10bc3fa8e7f1123e26ff48f) | Chromium/LAB/experimento |
| `epic-lg-0.0.26-validacion` | [`5464ac529461`](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/5464ac52946115a1f8f3f50972f599506235d8f2) | Lite/validación |
| `epic-lg-0.0.27-validacion` | [`463482973850`](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/4634829738504cd0c075e8af9ddc633d84ff56ce) | Lite/validación |
| `epic-lite-0.0.5-candidate` | [`740e2475c76a`](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/740e2475c76a731e76844a4aa65972fec6a7d2d8) | Lite/validación |
| `epic-lite-0.0.6-candidate` | [`56e6f0cc514c`](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/56e6f0cc514c685cf4f9678aaf68b3847b484ca0) | Lite/validación |
| `epic-live-chromium-migration` | [`f5a2eb72371b`](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/f5a2eb72371bb61175c07534d2bd6789e8626638) | Chromium/LAB/experimento |
| `fix/epic-lab-0115-review` | [`ed7fbdda4aca`](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/ed7fbdda4aca40f4427d95f10730dbcc5dac1d91) | Chromium/LAB/experimento |
| `khronlive-hls-cors-lab` | [`ced7d9289655`](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/ced7d92896555f041feda3bef3ecc4ba5110a8f2) | Chromium/LAB/experimento |
| `lab/0.1.16` | [`4ec1af94f810`](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/4ec1af94f8100199fe9fdf02637ee5a4a098ee32) | Chromium/LAB/experimento |
| `main` | [`8e500355b106`](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/8e500355b106c3b4543038713b989bfb71ba63a4) | Lite/validación |
| `release-source/epic-lab-0.1.15` | [`16d72df9ea87`](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/16d72df9ea8704087d577476ba5bc575907912b6) | Chromium/LAB/experimento |

### Evolución de los problemas
- 0.1.1–0.1.16 Chromium/LAB: pruebas de HLS, versiones antiguas de motor, ciclo de vida, lectura de memoria, límites de origen/red y listas largas. Los documentos conservan condiciones de promoción física pendientes. Un caso documentado de lista HLS de 132.019 bytes no demuestra una fuga de memoria del navegador. Se rescata la disciplina de diagnóstico y reproducción prolongada, no se importa automáticamente otro motor.
- 0.0.11–0.0.24 Lite: virtualización, límites de geometría, focalización y compatibilidad CSS. Desde al menos 0.0.19 existe la ruta de barrido completo de catálogo cuando se activa una invalidación global.
- 0.0.25–0.0.27 R5: reducción de trabajo propio y control del búfer HLS.js asociado. Se conservó la ruta de barrido y la búsqueda genérica de foco. La misma ruta `Epic+LG_0.0.27_all.ipk` fue sobrescrita por cinco commits (R1–R5). No identificar una prueba solo por versión o nombre.
- 0.0.28: retorno conservador a R5; candidatos descartados anteriormente por convergencia/latencia.
- 0.0.29–0.0.30: ajustes de navegación con compromisos y variación entre pruebas.
- 0.0.31: regresión de coste JS y picos observada; invalidaciones masivas.
- 0.0.32: corrección de la invalidación masiva. El histórico de la auditoría 032 registró mejora del 88,7% en su prueba específica, no una reducción universal de CPU. Persisten los mecanismos anteriores.

Documentación exacta: `history/documents-read.json` y `history/branch-index.json` del archivo de evidencias contienen rutas, commits de rama y blobs; `history/ipk-history.json` contiene los commits de las rutas revisadas.

## 2. Comparación de paquetes y código
| Versión | Tamaño IPK (bytes) | Caracteres de partes JS de adaptación | Funciones nombradas (sitios) |
|---|---:|---:|---:|
| R5 | 157530 | 176346 | 165 |
| 0.0.28 | 157682 | 177160 | 165 |
| 0.0.29 | 161522 | 183152 | 172 |
| 0.0.30 | 163102 | 187426 | 176 |
| 0.0.31 | 164096 | 189842 | 180 |
| 0.0.32 | 164762 | 191303 | 181 |

El código de adaptación creció un 8,5% desde R5; el tamaño IPK no es una medida de carga en ejecución. En las seis hay cinco sitios de creación de MutationObserver y uno de ResizeObserver en esas partes, 19 sitios de setTimeout hasta 031 y 20 en 032. Son recuentos estáticos, no observadores ni temporizadores activos simultáneamente. El búfer y los servicios tienen temporizadores separados.

Las huellas de service.js, controller.js, activity.js, memory-sample.js, compatibilidad, capacidades y estilos coinciden en las seis. El script de búfer es idéntico R5–028 y, tras un cambio, idéntico 029–032. No atribuir automáticamente a Epic Buffer Control las regresiones de navegación posteriores. La mayor variación está en partes 02, 04, 05, 06, 07 y 08 de la adaptación (inicialización, geometría, mando, observación y shell). El inyector 032 está además cerca de su límite de compactación (margen de 240 unidades en la auditoría de publicación), riesgo de mantenimiento, no latencia demostrada.
Las huellas completas SHA256 y diferencias están en `inventory.json` de la evidencia.

## 3. Comparación homogénea, laboratorio offline
Chromium 79 de escritorio, viewport 1920×1080, CPU throttling 2×, GPU deshabilitada por el arnés; fixture sintético sin acceso a catálogo real ni sesiones. 126 acciones de estrés y 126 ciclos de mutación exactos por recorrido, 22 normales; orden A de R5 a 032 y B inverso. 12 recorridos, 1.512 acciones bajo estrés y 264 normales = 1.776. Cero acciones fallidas, cero excepciones JS observadas y geometría comprobada idéntica. Las medidas son relativas del laboratorio, no la CPU/RAM/fluidez visual de un LG.

| Versión | p95 acción estrés A/B (ms) | p99 acción estrés A/B (ms) | JS A/B (s) | Máximo A/B (ms) |
|---|---|---|---|---|
| R5 | 70,9 / 66,6 | 83,9 / 81,6 | 1,937 / 1,561 | 104,8 / 85,6 |
| 028 | 79,1 / 80,3 | 111,4 / 96,3 | 2,071 / 1,717 | 144,6 / 139,7 |
| 029 | 71,0 / 76,8 | 95,3 / 104,6 | 1,934 / 1,791 | 142,3 / 137,2 |
| 030 | 79,0 / 70,4 | 102,1 / 79,5 | 1,756 / 1,914 | 123,0 / 82,8 |
| 031 | 77,8 / 87,3 | 100,9 / 150,3 | 1,933 / 2,181 | 125,0 / 190,2 |
| 032 | 80,7 / 60,5 | 95,0 / 73,3 | 1,955 / 1,578 | 110,0 / 79,5 |

p95 es percentil por recorrido, no combinado. JS es ScriptDuration acumulado de Chromium, incluyendo fixture. La media aritmética de los dos p95 de R5 es 68,75 ms y de 032 70,6 ms; JS medio respectivamente 1,749 y 1,766 s. Heap tras GC de 032 aproximadamente +4,5% frente a R5; no representa RAM total. 032 corrige la regresión 031 en estas pruebas, pero no demuestra una mejora general frente a R5. La variabilidad, especialmente 032, aconseja más repeticiones antes de declarar inferioridad/superioridad o fijar SLA. La ruta habitual del mando registró 0 lecturas de foco genérico en los 12 recorridos: faltaba cubrir esa ruta.

## 4. Registro permanente (no crear una nueva optimización sin su ID)

### C01 · Barrido total de catálogo oculto — CONFIRMADO, prioridad alta
02-runtime-init.js.part (151–174) invalida globalmente ante cambios de sección (class/hidden); 04-player-geometry.js.part, función runRatioWork (220–244), usa `items=full ? $e(h,Q||t) : Array.from(S)` y recorre el catálogo cuando no hay ámbito de reproducción. Los lotes limitan el tiempo de cada tarea pero no eliminan la enumeración. Existe en R5 y al menos desde 019.
Prueba dirigida: 12 cambios entre las mismas dos secciones visibles, 15 o 1.500 carátulas en otra sección oculta; orden ABBA. JS .109/.065 s vs .361/.395 s, media .087 vs .378 s (4,34×). Instrumentación por separado: 12 consultas documentales del selector conjunto; resultados acumulados 1.536 vs 19.356; R5 con 1.500 devuelve también 19.356. Correlación causal mediante cambio exclusivo de tamaño oculto en la fase: no se trata de la resolución de imágenes.
Intervención a estudiar de forma aislada: invalidación generacional por sección, actualización al entrar y por CSS/layout real, mantener invalidación global para cambios de CSS/viewport/transiciones que la requieran. Evitar enumerar lo oculto, preservando descartes de referencias. Aceptación propuesta: 12 transiciones exactas y cero barridos de catálogo oculto injustificados; geometría, navegación, regreso del reproductor y carga tardía idénticos.

### C02 · Ruta genérica de foco cara — CONFIRMADO, prioridad alta
05-input-navigation.js.part, Nt (191–300): ruta rápida local y fallback genérico hasta 400 candidatos más navegación; lecturas geométricas repetidas. Ocho flechas reales a objetivos exactos, fixture de 20 o 400 candidatos. Diagnóstico 216 vs 3.248 lecturas de foco (~15×), R5 también 3.248. JS .173/.063 vs .279/.371 s (en esta prueba también varía catálogo oculto, por lo que la proporción temporal no aísla exclusivamente el fallback). Todas las teclas llegaron a sus objetivos.
Intervención aislada: reutilizar índice local de geometría cuando sea válido, considerar invalidación por cambios, scroll, layout y modales; fallback conservador cuando no se conozca el contexto. Verificar no saltar candidatos, todos los sentidos, bordes, carruseles virtuales, scroll, HTML irregular y modales. Medir lecturas por acción y p95/p99 frente al mismo fixture.

### C03 · Doble recepción documental de mutaciones — CONFIRMADA recepción, coste aún no aislado
04 (446–451) observa documento, childList y class/hidden/id; 07 shell (232–238) documento, childList y class/type/role/autocomplete/contenteditable. En 12 lotes de texto oculto de 12 cambios, ambos recibieron 12 callbacks/144 registros cada uno, igual en R5. En cambios de sección ambos recibieron 12 callbacks, con 96 y 24 registros. El objetivo no es quitar el observador de avisos ni autenticación: tienen semánticas distintas.
Prueba de texto: 032 .006–.011 s para 144 cambios, no aumenta con las 1.500 carátulas; ya se filtra de forma efectiva. Idle de 1,6 s mostró delta ScriptDuration 0 en siete ensayos. No prueba ausencia de actividad prolongada. No fusionar por contar observadores: antes separar coste de clasificación común, medir una sola entrega y mantener rutas especiales.

### C04 · Trabajo diferido/estabilidad de colas — HIPÓTESIS
Porciones 02/04/06/07 deben perfilarse con marcas de evento, duración real, profundidad de cola y motivo de invalidación. No optimizar todos los temporizadores ni desactivar diagnósticos a ciegas. El mecanismo de geometría oculta ya explica parte de la recurrencia. Cualquier instrumentación detallada será temporal y separada del paquete de producción.

### C05 · Regresión de 031 — MITIGADA EN 032, mantener prueba
La comparación A/B y la comprobación específica de 032 respaldan la corrección. Proteger contra su reaparición con la carga de invalidaciones exacta; no duplicar esta optimización en futuras versiones.

### C06 · Congelación/reinicio de vídeo prolongado — ABIERTO, separado
Directo HLS.js verificado y películas HLS nativo probable no son equivalentes. En las capturas R5 el directo mostraba avance del inicio de rango/evicción observada; no certifica liberación de toda RAM. En R6, película a t≈1388,7 s con buffer futuro 11,3 s, secuencia waiting/stalled y nueva carga t=0; se reprodujo luego de nuevo. Heap JS de 10 MiB no mide memoria del decodificador. 401/404 agregados no identifican la fuente que falló. No se ha demostrado acumulación de RAM, expiración de sesión, fallo de red, ni responsable de reinicio. El HLS nativo no expone una API equivalente a SourceBuffer.remove: no prometer limpieza ni forzar recarga/cambio de reproductor. Preservar el control HLS.js verificado cuando exista instancia asociada y observar nativo sin interferir. Confirmar con reproducción autorizada en LG real y mismas fuentes con R5/032. Registrar memoria RSS/swap/GPU, CPU, tiempos/rangos y eventos, errores red clasificados sin URL/credenciales, cambio de fuente y cuadro si disponible. Comparar misma calidad, perfil de audio, mismo contenido, instrumento activo y monitor sin suspensión. Prueba real de al menos seis horas de directo y película completa larga, cambios de canal y retorno a catálogo. No confundir simulación de reloj con horas reales.

### C07 · Comparaciones no homogéneas y pérdida de identidad — CONFIRMADO
Las auditorías anteriores tienen valor individual pero cargas/entornos no siempre equivalentes; en pruebas antiguas el número de ciclos de mutación dependía de temporizadores, en éstas es fijo. R1–R5 sucesivos compartían ruta. Fijar SHA del commit y SHA256 de cada IPK, publicar artefactos inmutables con identificador de variante, conservar histórico, mantener un registro de causas único. No incorporar diez optimizaciones sin hipótesis separada, evidencia y prueba de regresión.

## 5. Política de desarrollo propuesta (sin nuevo IPK)
1. Congelar 032 como base productiva; R5 como referencia independiente y 031 como control de regresión. Una rama de auditoría reúne evidencia de las 14 ramas; las ramas anteriores, archivos y catálogo se conservan. Evitar un merge masivo de LAB/Lite.
2. Una intervención por ID, en una rama de ensayo. Primero C01, luego C02, después C03 solo si el perfil demuestra ahorro. Comparar A/B/ABBA con paquete exacto y fixtures congelados. Combinar solo cambios aceptados y repetir todas las pruebas.
3. En cada experimento comprobar las seis secciones, teclado y OK, fallback, rueda, modal, zoom/virtualización, proporciones, vídeo, suspensión/resume, cambio de canal, persistencia de ajustes y autenticación normal. Cubrir 1280×720 y 1920×1080. Separar carga en reposo, catálogo visible/oculto, mutaciones controladas y navegación intensa.
4. `gate.py` verifica identidad de carga, geometría, fallos y tolerancia provisional del 10% sobre medianas de dos ensayos; no es estadística concluyente ni permiso para publicar. Con R5 vs 032 pasa; 031 vs 032 bloquea p95/p99, frame p95 y JS. No elegir solo mejor repetición. Antes de promover, incluir pruebas C01/C02/C03 y más repeticiones, revisar extremos; una regresión funcional o calidad inferior bloquea sin tolerancia.
5. Validar físicamente en LG antes de declarar estabilidad, fluidez o calidad iguales. Prueba real 6h y luego 12/24h si el problema persiste, además de prueba comparativa de navegación y reproducción. Sin acceso a LG real/catálogo autorizado, **validación física pendiente**.
6. Sólo entonces publicar una candidata aceptada como nueva versión, nunca automáticamente por pasar una simulación.

## 6. Repetición y evidencia
El ZIP contiene datos brutos de 12 recorridos estándar y 7 dirigidos, scripts originales de laboratorio, inventario de ramas/documentos/IPK/huellas y comprobador. No contiene cookies, sesiones, medios ni capturas privadas; el arnés es de fixture offline para esta prueba. No incluye los binarios de Chromium ni paquetes oficiales duplicados: recuperarlos desde los commits indicados y verificar sus huellas; preparar la estructura de extracción indicada en los scripts. Las dependencias y el orden exacto constan en REPRODUCIR.md. Están pendientes las intervenciones correctoras de C01/C02/C03 y la validación real. No se publicará una 0.0.33 desde esta auditoría.


## 7. Decisiones de la revisión estructural posterior
31/12/2026: consultar [estado de las causas](revision-estructural/ESTADO-CAUSAS.md), [resultado C01R](revision-estructural/RESULTADOS-C01R.md) y [resultado C04](revision-estructural/RESULTADOS-C04.md). Ambas candidatas quedan rechazadas por regresión en la matriz completa aunque pasen controles funcionales y mejoren casos dirigidos. Base 0.0.32 y catálogo intactos. Se preservan parches, perfiles por pila, ensayos negativos y pruebas en los ZIP de evidencia de esta carpeta. No reintentar sin atribución nueva; [protocolo LG](revision-estructural/VALIDACION-LG.md) pendiente.
