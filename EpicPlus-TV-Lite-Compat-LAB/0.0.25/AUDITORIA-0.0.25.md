# Auditoría Epic+LG 0.0.25 — refinamiento corregido
Fecha: 29/12/2026. Edición independiente de 0.0.22.

## Identidad y alcance
- Candidata: 123534 bytes, SHA-256 `171c612e0d5d7ce8545912292614fe9dd59cfa247781dbd25c69723c297028f2`. Las dos copias del script empaquetado son idénticas (96.067 unidades UTF-16, 2.237 de margen respecto al límite de 98.304). El servicio y el motor multimedia no cambian excepto metadatos de versión.
- Base exacta 0.0.24: SHA-256 `9e07ad9f82ab9dbc94a922fee96254c7af63de7556fbdf01c2258c78fd4d82e9`.
- Ensayos locales reproducibles con Chromium 79 y Chromium moderno, fixtures de la estructura de catálogo y vídeo sintético. No se conectó a una cuenta ni a la web real; no se midieron RAM total, temperatura, swap ni decodificador físico.
- Evidencia real de la 0.0.24: sesión 4812 s, 79 muestras, 0 sin avance; canal 1920×1080 con 54290 fotogramas y 0 descartes en una captura. Resource Monitor se congeló mientras la serie siguió, sin evidencia de fallo de la aplicación.

## Aislamiento de las ocho intervenciones
126 acciones por pasada, CPU 2× con modificaciones continuas de catálogo. Cada variante g1–g8 incorpora solo un grupo sobre fuente 0.0.24, con el compactador CSS 0.0.25. a-1 incorpora los ocho grupos de la candidata A previa; g7cache y g7nav separan las dos subintervenciones del grupo 7. Cuatro controles reensamblados y dos controles del IPK original. La variabilidad de los controles impide atribuir todo pico a una única causa. La compilación de una variante durante el final de la serie pudo añadir ruido en las últimas pasadas; se vuelve a validar el IPK final por separado.

| Variante | P95 (ms) | P99 (ms) | Máx. acción (ms) | Fallos |
|---|---:|---:|---:|---:|
| a-1 | 52.6 | 75.8 | 118.5 | 0 |
| base-1 | 77.2 | 101.2 | 107.1 | 0 |
| base-2 | 67.4 | 95 | 149.5 | 0 |
| base-3 | 54.2 | 56.3 | 63 | 0 |
| base-4 | 46.3 | 56.9 | 57.1 | 0 |
| exact-1 | 55 | 66.6 | 93.6 | 0 |
| exact-2 | 47 | 57.1 | 67.7 | 0 |
| exact-focusA | 48.1 | 66.3 | 70.1 | 0 |
| exact-focusB | 58 | 71.2 | 82.9 | 0 |
| g1-1 | 59.1 | 61.8 | 66.5 | 0 |
| g1-2 | 50.7 | 62.4 | 67.7 | 0 |
| g2-1 | 49.1 | 72.3 | 75.3 | 0 |
| g2-2 | 49.1 | 59.5 | 81.7 | 0 |
| g3-1 | 51.7 | 59.7 | 66.1 | 0 |
| g3-2 | 50.1 | 72.5 | 73.4 | 0 |
| g4-1 | 56.2 | 91.8 | 114.4 | 0 |
| g4-2 | 54 | 68.7 | 139 | 0 |
| g5-1 | 61.8 | 135.2 | 139.9 | 0 |
| g5-2 | 49.1 | 58.6 | 59.7 | 0 |
| g6-1 | 51.7 | 69.5 | 88.8 | 0 |
| g6-2 | 48.2 | 64.8 | 81.3 | 0 |
| g7-1 | 65 | 73.6 | 85.1 | 0 |
| g7-2 | 68.6 | 95 | 107.4 | 0 |
| g7cache-1 | 55.2 | 68.9 | 82.9 | 0 |
| g7cache-2 | 49.7 | 61.6 | 127.7 | 0 |
| g7nav-1 | 47.2 | 54.2 | 69 | 0 |
| g7nav-2 | 51.6 | 64.3 | 66 | 0 |
| g8-1 | 63.4 | 75.3 | 92 | 0 |
| g8-2 | 45.8 | 47.6 | 50.4 | 0 |

El grupo 7 (caché de ascendencia y reutilización del subconjunto de barra) elevó P95 en las dos corridas aisladas, por lo que se restaura el módulo de navegación original, byte por byte. Las dos subintervenciones también se aislaron: caché por separado y subconjunto de barra por separado. Sus resultados mixtos no identifican una causa única concluyente; no se afirma que todas las tareas largas fueran causadas por él. Se corrigió asimismo el punto inicial del reloj de presupuesto (grupo 8): debe comenzar tras la preparación, como en 0.0.24, y no reutilizar el reloj total del observador. Se limita la memoria temporal a lotes grandes, se mantiene el reintento incremental original y el filtro de texto childList se aplica in situ únicamente en pantalla completa.

## Observadores con vídeo activo (CPU 4×)
1000 cambios de reloj, 2000 de texto de catálogo, 2000 de clase y 10 de raíz, 720p. Se contabilizan únicamente los callbacks instrumentados.

| Prueba | Registros entregados | Tiempo acumulado (ms) | Pico callback (ms) |
|---|---:|---:|---:|
| probe-exact-repeat | 10030 | 183.87 | 29.64 |
| probe-exact | 10030 | 244.34 | 40.92 |
| probe-g1 | 7030 | 139.98 | 21.45 |
| probe-g2 | 10030 | 167.62 | 25.32 |
| probe-g3 | 10020 | 161.89 | 28.07 |
| probe-g4 | 7030 | 141.84 | 20.27 |
| probe-g5 | 10030 | 181.61 | 20.61 |
| probe-g6 | 10030 | 287.97 | 62.33 |
| probe-g7 | 10030 | 271.44 | 39.54 |
| probe-g8 | 10030 | 216.85 | 16.6 |
| probe-refined-repeat | 4020 | 116.26 | 37.02 |
| probe-refined | 4020 | 127.71 | 33.51 |

Los 3000 cambios characterData no llegan a ninguno de los dos observadores globales en la candidata; los cambios de estilo y avisos sí se conservan. El trabajo pasa de 10030 a 4020 registros en dos repeticiones. No equivale al ahorro porcentual de CPU total del televisor.

## Navegación con el IPK exacto
530 acciones por pasada (110 normales, 420 con CPU 2× y carga DOM). P95, P99 y máximos son por pasada, no se confunden con todos los fotogramas ni con latencia extremo a extremo.

| Prueba | P95 normal | P95 estrés | P99 estrés | Máx. acción | Máx. tarea larga | Fallos |
|---|---:|---:|---:|---:|---:|---:|
| stress024a | 45.9 | 56.2 | 66.2 | 135 | 153.6 | 0 |
| stress024b | 58.8 | 62.1 | 107.8 | 127.6 | 170 | 0 |
| stress025a | 46.8 | 49.5 | 60.8 | 86.4 | 151.4 | 0 |
| stress025b | 45.7 | 53 | 73.7 | 80.2 | 74.2 | 0 |

Regla de no regresión fijada antes de finalizar los controles: geometría idéntica (30 casos por pasada, seis secciones, cinco resoluciones), cero errores de acción o JS; diferencias de mediana entre pasadas P50 ≤3 ms, P95 ≤5 ms, P99 ≤10 ms; sin regresión repetida de las tareas largas.

## Pruebas funcionales del IPK exacto
Código de salida 0: aprobado; los fallos de plazo fijo se conservan explícitamente y se interpretan con las repeticiones pareadas, no se borran. En la auditoría de la batería se corrigieron dos rutas heredadas que apuntaban a 0.0.22/0.0.23; se repitieron con el IPK exacto 0.0.25 (y control 0.0.24 donde corresponde); se excluyeron los resultados obsoletos.

- all-sections: APROBADO (0)
- capacity: APROBADO (0)
- controller-node8: APROBADO (0)
- css: APROBADO (0)
- diagnostics: APROBADO (0)
- focus: APROBADO (0)
- focus-split: APROBADO (0)
- gate: APROBADO (0)
- gate-mse: APROBADO (0)
- large024: APROBADO (0)
- large025: APROBADO (0)
- lifecycle: APROBADO (0)
- local-ui: APROBADO (0)
- media: APROBADO (0)
- memory-strict-024a: APROBADO (0)
- memory-strict-024b: APROBADO (0)
- memory-strict-024c: APROBADO (0)
- memory-strict-025a: APROBADO (0)
- memory-strict-025b: APROBADO (0)
- memory-strict-025c: APROBADO (0)
- memory-strict025: FALLO (1)
- memory024: APROBADO (0)
- memory025: APROBADO (0)
- modern-focus: APROBADO (0)
- mse025: APROBADO (0)
- mutation-correctness: APROBADO (0)
- observer: APROBADO (0)
- observer-burst: APROBADO (0)
- play-generation: APROBADO (0)
- probe-exact: APROBADO (0)
- probe-exact-repeat: APROBADO (0)
- probe-g1: APROBADO (0)
- probe-g2: APROBADO (0)
- probe-g3: APROBADO (0)
- probe-g4: APROBADO (0)
- probe-g5: APROBADO (0)
- probe-g6: APROBADO (0)
- probe-g7: APROBADO (0)
- probe-g8: APROBADO (0)
- probe-refined: APROBADO (0)
- probe-refined-repeat: APROBADO (0)
- remote: APROBADO (0)
- remote-modern: APROBADO (0)
- stress024a: APROBADO (0)
- stress024b: APROBADO (0)
- stress025a: APROBADO (0)
- stress025b: APROBADO (0)
- transition-edge: APROBADO (0)
- transitions: APROBADO (0)
- upgrade: APROBADO (0)

### observer-burst
```
PASS fullscreen and install hint recognized
PASS 2000 text updates delivered to neither global observer
PASS 2400 textContent mutations filtered in place without forcing a full reconciliation
PASS textContent change in a notice still detected amid a large burst
PASS notice remains restorable after textContent replacement
PASS previously hidden notice changing to login becomes visible
PASS notice text still observed after scope reduction
PASS ancestor hidden leaves fullscreen scope
PASS catalogue reconciled at exit
PASS direct stylesheet text edits repaired
PASS stylesheet mounted in body repaired
PASS dynamic stylesheet text observed
PASS geometry and style observation suspended when hidden
PASS stylesheet and catalogue reconcile when resumed
PASS ancestor shown restores fullscreen
PASS no exceptions
TOTAL 16 PASS
```

### memory024
```
INITIAL { heap: 1905808, nodes: 614, listeners: 63 }
CHECKPOINT 10 { heap: 1961832, nodes: 614, listeners: 63 }
CHECKPOINT 20 { heap: 1980088, nodes: 614, listeners: 63 }
CHECKPOINT 30 { heap: 1998184, nodes: 614, listeners: 63 }
CHECKPOINT 40 { heap: 2004096, nodes: 614, listeners: 63 }
TIMING {"late":0,"max":174,"samples":[138,135,136,140,140,137,138,143,138,141,137,142,136,136,139,138,135,138,143,139,143,138,141,139,135,174,143,137,140,137,139,136,135,135,137,140,145,137,135,138]}
FINAL { heap: 1972112, nodes: 13, listeners: 63 }
PASS 12,000 card creations/replacements, no retained adaptation nodes in 64 MiB V8 heap test. Forced GC is test-only.
```

### memory025
```
INITIAL { heap: 1908496, nodes: 614, listeners: 63 }
CHECKPOINT 10 { heap: 1972672, nodes: 614, listeners: 63 }
CHECKPOINT 20 { heap: 1984984, nodes: 614, listeners: 63 }
CHECKPOINT 30 { heap: 1999544, nodes: 614, listeners: 63 }
CHECKPOINT 40 { heap: 1999664, nodes: 614, listeners: 63 }
TIMING {"late":0,"max":178,"samples":[141,153,143,140,135,138,137,140,139,151,140,141,151,145,146,141,137,139,137,138,148,139,138,136,135,135,143,148,137,143,143,144,140,178,141,135,138,138,137,142]}
FINAL { heap: 1974032, nodes: 13, listeners: 63 }
PASS 12,000 card creations/replacements, no retained adaptation nodes in 64 MiB V8 heap test. Forced GC is test-only.
```

### large024
```
INITIAL after 800ms {
  count: 1347,
  bad: 0,
  budget: 102,
  diag: 'Presupuesto geométrico: 102/600 · lotes acotados 10 · ocultos omitidos 177 · referencias desplazadas 0 · scroll 0 · foco por muestreo 0',
  active: 'vista-pelis',
  scroll: 0
}
INITIAL settled 905 {
  count: 1347,
  bad: 0,
  budget: 102,
  diag: 'Presupuesto geométrico: 102/600 · lotes acotados 10 · ocultos omitidos 177 · referencias desplazadas 0 · scroll 0 · foco por muestreo 0',
  active: 'vista-pelis',
  scroll: 0
}
PASS over 1300 cards have correct geometry and bounded observed references
PASS focus from bottom bar reaches visible deep-grid card
720p after 800ms {
  count: 1347,
  bad: 0,
  budget: 24,
  diag: 'Presupuesto geométrico: 24/600 · lotes acotados 18 · ocultos omitidos 226 · referencias desplazadas 0 · scroll 3 · foco por muestreo 0',
  active: 'vista-pelis',
  scroll: 41638
}
720p settled 1081 {
  count: 1347,
  bad: 0,
  budget: 24,
  diag: 'Presupuesto geométrico: 24/600 · lotes acotados 18 · ocultos omitidos 226 · referencias desplazadas 0 · scroll 3 · foco por muestreo 0',
  active: 'vista-pelis',
  scroll: 41638
}
PASS 720p resize updates all active card proportions within 2500ms
4K after 1500ms {
  count: 1347,
  bad: 0,
  budget: 37,
  diag: 'Presupuesto geométrico: 37/600 · lotes acotados 26 · ocultos omitidos 339 · referencias desplazadas 0 · scroll 4 · foco por muestreo 0',
  active: 'vista-pelis',
  scroll: 40768
}
4K final 1824 {
  count: 1347,
  bad: 0,
  budget: 37,
  diag: 'Presupuesto geométrico: 37/600 · lotes acotados 26 · ocultos omitidos 339 · referencias desplazadas 0 · scroll 4 · foco por muestreo 0',
  active: 'vista-pelis',
  scroll: 40768
}
PASS 4K resize updates all active card proportions within 2500ms
SEARCH {
  count: 32,
  bad: 0,
  budget: 17,
  diag: 'Presupuesto geométrico: 17/600 · lotes acotados 34 · ocultos omitidos 1735 · referencias desplazadas 0 · scroll 4 · foco por muestreo 0',
  active: 'vista-buscar',
  scroll: 0
}
PASS search channel geometry no longer starved by movies
PASS channel geometry correct and refs released
PASS rapid section switches converge to correct active section
PASS removed nodes released, ordinary catalogue recovered
PASS no JS exceptions
TOTAL 9 PASS
```

### large025
```
INITIAL after 800ms {
  count: 1347,
  bad: 1136,
  budget: 18,
  diag: 'Presupuesto geométrico: 18/600 · lotes acotados 4 · ocultos omitidos 145 · referencias desplazadas 0 · scroll 0 · foco por muestreo 0',
  active: 'vista-pelis',
  scroll: 0
}
INITIAL settled 1636 {
  count: 1347,
  bad: 0,
  budget: 18,
  diag: 'Presupuesto geométrico: 18/600 · lotes acotados 9 · ocultos omitidos 177 · referencias desplazadas 0 · scroll 0 · foco por muestreo 0',
  active: 'vista-pelis',
  scroll: 0
}
PASS over 1300 cards have correct geometry and bounded observed references
PASS focus from bottom bar reaches visible deep-grid card
720p after 800ms {
  count: 1347,
  bad: 16,
  budget: 15,
  diag: 'Presupuesto geométrico: 15/600 · lotes acotados 11 · ocultos omitidos 177 · referencias desplazadas 0 · scroll 2 · foco por muestreo 0',
  active: 'vista-pelis',
  scroll: 44641
}
720p settled 2351 {
  count: 1347,
  bad: 0,
  budget: 14,
  diag: 'Presupuesto geométrico: 14/600 · lotes acotados 15 · ocultos omitidos 226 · referencias desplazadas 0 · scroll 2 · foco por muestreo 0',
  active: 'vista-pelis',
  scroll: 40942
}
PASS 720p resize updates all active card proportions within 2500ms
4K after 1500ms {
  count: 1347,
  bad: 0,
  budget: 55,
  diag: 'Presupuesto geométrico: 55/600 · lotes acotados 26 · ocultos omitidos 339 · referencias desplazadas 12 · scroll 5 · foco por muestreo 0',
  active: 'vista-pelis',
  scroll: 45587
}
4K final 2030 {
  count: 1347,
  bad: 0,
  budget: 55,
  diag: 'Presupuesto geométrico: 55/600 · lotes acotados 26 · ocultos omitidos 339 · referencias desplazadas 12 · scroll 5 · foco por muestreo 0',
  active: 'vista-pelis',
  scroll: 45587
}
PASS 4K resize updates all active card proportions within 2500ms
SEARCH {
  count: 32,
  bad: 0,
  budget: 17,
  diag: 'Presupuesto geométrico: 17/600 · lotes acotados 34 · ocultos omitidos 1735 · referencias desplazadas 12 · scroll 5 · foco por muestreo 0',
  active: 'vista-buscar',
  scroll: 0
}
PASS search channel geometry no longer starved by movies
PASS channel geometry correct and refs released
PASS rapid section switches converge to correct active section
PASS removed nodes released, ordinary catalogue recovered
PASS no JS exceptions
TOTAL 9 PASS
```

### mse025
```
moria del decodificador)"]}
SAMPLE {"time":181.755057,"width":1920,"height":1080,"paused":false,"ready":4,"frames":4548,"dropped":21,"appends":48,"removes":34,"errors":[],"sourceUnchanged":true,"rate":1,"muted":true,"rotations":181,"geometry":18,"adapt":["Carga de adaptación: lotes 3 · ratios completos 3 · lecturas 122 · relaciones 2","Modo: reproducción · ámbito de pantalla completa sí · tipo CSS · cambios 1 · tareas diferidas 362 · referencias liberadas 119","Observación pasiva: muestras 3 · sin avance 0 · montón JS actual/pico 43/43 MiB (no es RAM total ni memoria del decodificador)"]}
SAMPLE {"time":211.773073,"width":1920,"height":1080,"paused":false,"ready":4,"frames":5298,"dropped":23,"appends":56,"removes":40,"errors":[],"sourceUnchanged":true,"rate":1,"muted":true,"rotations":211,"geometry":18,"adapt":["Carga de adaptación: lotes 3 · ratios completos 3 · lecturas 122 · relaciones 2","Modo: reproducción · ámbito de pantalla completa sí · tipo CSS · cambios 1 · tareas diferidas 422 · referencias liberadas 119","Observación pasiva: muestras 3 · sin avance 0 · montón JS actual/pico 43/43 MiB (no es RAM total ni memoria del decodificador)"]}
SAMPLE {"time":241.788861,"width":1920,"height":1080,"paused":false,"ready":4,"frames":6049,"dropped":25,"appends":63,"removes":46,"errors":[],"sourceUnchanged":true,"rate":1,"muted":true,"rotations":241,"geometry":18,"adapt":["Carga de adaptación: lotes 3 · ratios completos 3 · lecturas 122 · relaciones 2","Modo: reproducción · ámbito de pantalla completa sí · tipo CSS · cambios 1 · tareas diferidas 482 · referencias liberadas 119","Observación pasiva: muestras 4 · sin avance 0 · montón JS actual/pico 43/43 MiB (no es RAM total ni memoria del decodificador)"]}
SAMPLE {"time":271.808504,"width":1920,"height":1080,"paused":false,"ready":4,"frames":6799,"dropped":29,"appends":71,"removes":52,"errors":[],"sourceUnchanged":true,"rate":1,"muted":true,"rotations":271,"geometry":18,"adapt":["Carga de adaptación: lotes 3 · ratios completos 3 · lecturas 122 · relaciones 2","Modo: reproducción · ámbito de pantalla completa sí · tipo CSS · cambios 1 · tareas diferidas 542 · referencias liberadas 119","Observación pasiva: muestras 4 · sin avance 0 · montón JS actual/pico 43/43 MiB (no es RAM total ni memoria del decodificador)"]}
SAMPLE {"time":301.839708,"width":1920,"height":1080,"paused":false,"ready":4,"frames":7550,"dropped":30,"appends":78,"removes":58,"errors":[],"sourceUnchanged":true,"rate":1,"muted":true,"rotations":301,"geometry":18,"adapt":["Carga de adaptación: lotes 3 · ratios completos 3 · lecturas 122 · relaciones 2","Modo: reproducción · ámbito de pantalla completa sí · tipo CSS · cambios 1 · tareas diferidas 602 · referencias liberadas 119","Observación pasiva: muestras 5 · sin avance 0 · montón JS actual/pico 43/43 MiB (no es RAM total ni memoria del decodificador)"]}
PASS geometry restored after simulated fullscreen
SUMMARY {"wallSeconds":300.577,"playbackSeconds":300.216977,"frames":7505,"drops":30,"appends":75,"removes":58,"rotations":300,"adapt":["Carga de adaptación: lotes 3 · ratios completos 3 · lecturas 122 · relaciones 2","Modo: reproducción · ámbito de pantalla completa sí · tipo CSS · cambios 1 · tareas diferidas 602 · referencias liberadas 119","Observación pasiva: muestras 5 · sin avance 0 · montón JS actual/pico 43/43 MiB (no es RAM total ni memoria del decodificador)"]}
PASS 300s 1080p VP8 MSE append/remove, unchanged source, mute, rate and dimensions under 2x CPU throttle
```

### gate-mse
```
Playback 300.216977 s; frames 7505 drops 30 % 0.4 append 75 remove 58 rotations 300
MSE GATE PASS
```

## Límites y política de publicación
En el ensayo aislado de 0.0.24 documentado anteriormente se contabilizaron 7506 fotogramas y 50 descartes (0,67 %); el ensayo aislado de 0.0.25 ha obtenido 7505 y 30 (0,40 %). Se conserva la calidad de origen en el entorno de prueba, sin certificar calidad percibida o decodificación en hardware real. El reproductor, bitrate, resolución de origen, audio, códecs, búfer, peticiones, recuperación y decodificación del sitio permanecen intactos. Se mantienen los LAB, 0.0.22 estable y archivos históricos de 0.0.24. La comprobación de varias horas en el LG físico sigue siendo necesaria para confirmar CPU, swap, fluidez y estabilidad prolongada.
Datos detallados en `RESULTADOS-0.0.25.json`. La prueba de memoria con límite fijo de 130 ms inicialmente falló una vez por lectura anticipada de la geometría. Se repitió sin cambio de código tres veces por versión, alternadas: 0.0.24 3/3, 0.0.25 3/3, todos los 12.000 reemplazos por corrida y sin retención. El resultado fallido se conserva; no se ha reproducido y no demuestra una fuga. La convergencia se comprobó también por separado bajo el mismo límite de 250 ms. Criterios funcionales, latencia y vídeo superados; apta para publicación de la edición independiente con validación física LG pendiente.
