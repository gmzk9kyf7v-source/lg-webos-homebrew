# Epic+LG 0.0.31 — auditoría técnica y validación
Fecha: 31/12/2026. Base: IPK publicada 0.0.30 (163.102 bytes; SHA-256 `27f74315616e9e621eb131abfa5dd415183a1a3a0034e1d8eaac45dd7bd92be9`).
Candidata: **164.096 bytes** (+994; +0,61 %), SHA-256 `276516ade871f8cd6272fffb4e7fb2ff5ad0ae94c83d2160df8b8cdf9d9bc659`. Mismo ID de app.

## Doce refinamientos implementados
1. Filtro común de mutaciones del informe propio, aplicado a los dos observadores; conserva cambios estructurales fuera del informe y ámbito protegido.
2. Reutilización de consultas de subárbol por nodo durante una sola entrega de mutaciones suficientemente grande (WeakMap temporal), sin retener registros ni alterar el estado final.
3. Recorte de observación geométrica de nodos sin caja que además estén ocultos/inertes; conserva prioridad del foco, candidatos de región próxima y la reconciliación completa de catálogo.
4. Fase de escrituras: aplazar eliminación de altura CSS propia de nodos conectados hasta terminar la fase de lectura; si la eliminación cambia geometría, continuar en otra porción. Los nodos **retirados** se liberan inmediatamente, sin crear una escritura de layout ficticia. Verificación del valor antes de eliminar.
5. Reutilización de la prueba de cercanía durante la misma porción de poda de catálogo grande; invalidación inmediata ante eliminación que pueda modificar el layout, no se guardan rectángulos entre turnos.
6. Índice alternativo del foco en WeakMap, sólo se reutiliza si la lista actual contiene exactamente el mismo nodo en ese índice; conserva algoritmo, candidatos, orden y desplazamiento.
7. Evitar inspeccionar varias veces el mismo resultado de hit-test en búsqueda de foco y geometría (misma malla de 49 posiciones, sin reducir cobertura).
8. Un trabajo incremental de ratios en curso es dueño de su continuación; la cola nueva se procesa al terminar; los cambios críticos de CSS, relaciones y reconciliación completa conservan prioridad.
9. Reservar tiempo de escritura y comprobar coste con más frecuencia bajo presión auxiliar medida, sólo para trabajo no urgente (histéresis 0.0.30, sin temporizador adicional).
10. Mantener hasta 32 observaciones de estilos si la secuencia exacta de nodos no cambia; resuspensión y cambios reales reinstalan los observadores. Lectura de texto y adaptación CSS conservadas.
11. Actualizar diferencialmente paneles de diagnóstico generales 0/1/2/5 sin reconstruir sus controles, preservar scroll y foco; no modifica panel Epic Buffer Control.
12. Medición acotada de coste del foco por seis secciones y otros, n/media/máximo, sin referencia DOM ni nuevo temporizador. Exposición de métricas de navegación ya existentes.

## Incidencias detectadas y correcciones
La primera candidata empaquetada aplazaba incluso la limpieza de nodos retirados. La prueba de 300 carátulas detectó convergencia excesivamente lenta y el ensayo de retirada de 200 nodos evidenció elementos temporales aún observados. Se aisló la intervención y se corrigió para liberar de inmediato nodos desconectados, reservando la cola de escritura para cambios de layout en nodos conectados. Se regeneró y extrajo la IPK; no es la primera candidata. También se corrigieron la expectativa de versión de una prueba heredada y la ruta al fixture VOD; las pruebas concurrentes con contención de CPU no se toman como comparativa limpia. El primer aislamiento simultáneo tuvo una diferencia de scroll; la repetición sin concurrencia de las 12 intervenciones pasó (mismo foco, scroll dentro de ±4 px, confirmación ordenada y dimensiones). No se afirma que cada intervención mejore cada indicador individual. No se altera el buffer ni se fuerza HLS nativo.

## Pruebas funcionales y de retención
- Aislamiento separado de las doce intervenciones en catálogo de 665 carátulas; foco, acción de confirmación y dimensiones iguales, desplazamiento dentro de tolerancia de 4 px. Pruebas pareadas adicionales en Chromium 79 y Chromium moderno: geometría y foco idénticos.
- 43 ejecuciones de regresión con salida 0 tras repetir las que habían fallado; las pruebas específicas de la corrección se repitieron sobre la IPK definitiva. 31 casos de rueda y mando (sin excepciones JS), 23 de ráfagas/contención y orden de entrada, catálogo grande y cambios de vista, visibilidad, relaciones CSS directas, recarga/cierre, foco y suspensión.
- 12.000 sustituciones de carátulas, 64 MiB máximo de V8, GC forzada exclusivamente en laboratorio: geometría convergente en 40 ciclos (máximo observado 190 ms, un ciclo necesitó espera adicional). Nodos de 614 a 13 tras vaciar el catálogo; escuchadores 63 a 63; montón JS 1.969.960 a 2.045.632 bytes. No se detectaron nodos de adaptación retenidos. No es RAM total del televisor.
- En ambos motores, los paneles generales conservan objetos DOM de informe y botones, foco y scroll al pulsar Actualizar. El filtro conserva cambios estructurales fuera del informe y elementos protegidos. La invalidación y restauración de altura propia de un nodo conectado se verifica. La métrica por sección registra muestras con el mando real de laboratorio. Panel del búfer: nueve controles accesibles sin solapamiento a 720p, 1080p y 2160p.
- CSS de página exactamente igual al de 0.0.30 en ambos motores: 13.968 bytes, `ecd3f862555caaa4033ed56b22c687b6ee6713e30e8808912be231eddba1ee23`. Script de compatibilidad empaquetado con ocho configuraciones y prefijo del controlador: 97.446 unidades UTF-16, margen 858 frente a 98.304.

## Reproducción y política multimedia
- Epic Buffer Control idéntico byte a byte en los dos caminos de inyección (SHA-256 `11330e0b59cc56ba4e57a45f9ad5233b201c756072c1feac9c4bd5afde140a85`); fuente del guardia de directo, servicio, controlador, memoria, actividad, CSS y capacidades idénticos a 0.0.30. Identidad de app y configuración conservadas.
- Reloj simulado: 24h directo, 12h película, 6h serie y escenarios independientes, 250 cambios simulados de fuente, 1.500 generaciones del guardia, más de 6.000 eventos; 1.000 generaciones MSE; pérdida de conexión, calibración persistente y alta tasa 4K modelada. No equivalen a vídeo real reproducido durante esas horas.
- Película real HLS.js H264/AAC silencioso sintético local 640×360 durante ~84 s, 2.045 fotogramas al último muestreo, 1 descarte. Se aplica el objetivo posterior 600 s y se restaura exactamente el valor original 0, sin reinicio, cambio de fuente, velocidad, nivel ni dimensiones. No es el HLS nativo de la web real.

- Directo sintético HLS.js 1.5.20 real ~120 s a 480×270: objetivo manual posterior 90 s, rango inicial pasó de 0 a 24 s, dos intervalos de evicción y 12 eventos fin de limpieza HLS. 2.993 cuadros y 18 descartes, cero esperas con reserva en la lectura del panel y cero errores JS. Al desactivar, vuelve exactamente a configuración anterior y la reproducción sigue (misma fuente, velocidad y resolución). No implica RAM física liberada.
- MSE real VP8 720p sintético, CPU emulada 2x, 60,09 s de vídeo en 60,44 s de reloj: 15 appends y 9 removes realizados por el reproductor de prueba, 1.502 cuadros y 8 descartes. 60 rotaciones de sección simuladas, geometría restaurada, origen/dimensiones/velocidad/silencio intactos. El controlador no impone limpieza a un MSE no verificado como su propio HLS.

## Comparación 0.0.30/0.0.31, Chromium 79 y CPU emulada 2×
Dos tandas completas por versión (110 acciones normales + 420 bajo estrés cada una) y ocho tandas específicas de navegación normal en orden alternado (440 acciones por versión). Malla y dimensiones idénticas en los cuatro ensayos completos. Mismas acciones, tamaño de catálogo y frecuencia de cambios periódicos (120 ms); el número real de cambios varía con la duración y planificación de cada ejecución (421–460). No es la carga CPU/RAM del hardware LG.

| Estrés: 840 acciones por versión | 0.0.30 | 0.0.31 |
|---|---:|---:|
| Mediana acción (ms) | 46,5 | 46,8 |
| P95 acción (ms) | 82,9 | 77,3 |
| P99 acción (ms) | 133,2 | 113,8 |
| Máximo acción (ms) | 410,5 | 227,4 |
| P95 próximo frame (ms) | 98,7 | 89,1 |
| P99 próximo frame (ms) | 154,5 | 136,4 |
| Máximo próximo frame (ms) | 415,1 | 247,5 |
| Tareas largas (suma) | 81 | 57 |
| Intervalos frame >100 ms (suma) | 29 | 17 |
| Layout acumulado (suma, s) | 5,824 | 5,099 |
| Script acumulado (suma, s) | 21,481 | 22,043 |
| Nodos final GC (en cada ejecución) | 1.482 | 1.482 |
| Escuchadores final (en cada ejecución) | 91 | 91 |

P95 estrés −6,8 %, p99 −14,6 %, intervalos superiores a 100 ms −41,4 %, tareas largas −29,6 %, layout acumulado −12,4 %; script acumulado +2,6 %. Hay variabilidad: la primera referencia coincidió parcialmente con tareas de recompilación, por eso se añadió la referencia sin concurrencia y una segunda candidata. En la repetición limpia, p95 de acción 76,2 → 78,6 ms; p99 119,7 → 103,5 ms; máximo 150,5 → 145,6 ms; layout 2,050 → 2,490 s; script 9,758 → 10,615 s; tareas largas 23 → 26. No se afirma que todas las mediciones de CPU o latencia hayan mejorado. Montón JS final GC: 0.0.30 2.523.024/2.531.984 bytes, 0.0.31 2.539.976/2.528.480 bytes; tamaño muy similar, no RAM total.

| Navegación normal: 440 acciones por versión, ABBA/BAAB | 0.0.30 | 0.0.31 |
|---|---:|---:|
| Mediana acción (ms) | 44,3 | 44,1 |
| P95 acción (ms) | 64,3 | 65,5 |
| P99 acción (ms) | 98,8 | 96,4 |
| Máximo acción (ms) | 163,5 | 127,4 |
| P95 próximo frame (ms) | 79,1 | 78,8 |
| P99 próximo frame (ms) | 108,9 | 111,5 |
| Máximo próximo frame observado (ms) | 169,2 | 152,6 |
| Acciones con frame no confirmado en plazo de prueba | 0 | 2 |

Medición por acción recibida, incluida la pareja con confirmación de frame no disponible. Las dos pulsaciones ocurrieron en una única tanda a 1366×768: acción registrada a 46,5 y 42,5 ms, pero callback de frame ausente en la ventana original de sondeo (~250–300 ms). No se consideran éxitos completos; 438/440 completas frente a 440/440. Las tres mediciones con diferencia de posición posterior a ese tramo son desplazamientos horizontales de 4 px en búsqueda, sin variación de anchura/altura. Resto de mediciones geométricas de esas tandas idénticas. Los cuatro ensayos completos de estrés tienen cero acciones fallidas y cero errores JS; las ocho tandas normales también tienen cero errores JS. Se conserva la evidencia original sin descartar los casos adversos.

### Comprobación adicional del frame tras las dos notificaciones ausentes
Se amplió **sólo la ventana de espera del arnés de prueba** (no la app) y se comprobó la recepción semántica por separado, con 110 acciones por versión. Ambas: 110/110 aceptadas y frame confirmado, cero errores JS. P95 acción 58,0 → 61,7 ms; p95 frame 76,3 → 71,3 ms. Máximo acción 151,6 → 187,4 ms; máximo frame 153,2 → 236,6 ms. En 0.0.31 una flecha tardó más de 200 ms en notificar frame, sin pérdida del foco correcto. No se reprodujeron las notificaciones ausentes; subsiste la latencia ocasional y no se atribuye su causa exclusivamente al host ni exclusivamente a la aplicación. La comparación agregada muestra respuesta típica equivalente y mejora del extremo de la carga intensa, con ligeras subidas aisladas de coste y sin regresión funcional reproducida. Por ello se considera apta para publicación de laboratorio con validación física pendiente, no una garantía de ausencia universal de picos.

## Límites y actualización
No se cambia resolución de carátulas, CSS visual, ABR, bitrate, códecs, FPS ni sesión/autorización web. No se fuerzan motores adicionales. El HLS nativo permanece sólo como observación; el HLS.js verificado mantiene gestión automática y manual protegidas de la 0.0.30. Los rangos y eventos no equivalen a RAM liberada. No se dispone de sesión autorizada de Epic TV en LG ni de ensayos físicos de 6/12/24h y 4K real en dicho hardware. Las pruebas reales de vídeo son locales y breves; las horas de larga duración son simuladas. El cierre y reconexión de la TV, la red y el pipeline nativo no se han certificado en hardware. Se recomienda probar al menos dos horas de directo y una película completa con Resource Monitor, misma fuente y ajustes. Conservación de la 0.0.30 como histórico, sin anunciar versiones LAB ni listados duplicados.

Fuentes y herramientas de reproducción del paquete: árbol `source/`, `buffer/`, `stage/`, compilador, generador diferencial y pruebas. `apply-031.py` necesita el árbol de `tv030`, disponible en el histórico de fuentes. Arnés de Chromium, ejecutables, CLI webOS con Terser, HLS.js y fixtures multimedia locales se requieren externamente; no incluidos en el ZIP. Los resultados incluyen únicamente contenido sintético, no cookies ni credenciales.
