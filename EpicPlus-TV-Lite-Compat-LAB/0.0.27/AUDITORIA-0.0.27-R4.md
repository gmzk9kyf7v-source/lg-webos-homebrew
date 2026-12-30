# Nota de publicación

Este informe se elaboró antes de publicar; las referencias a «no publicada» describen el estado durante la auditoría. La publicación posterior autorizada distribuye exactamente la IPK identificada por la huella SHA-256 del informe, como candidata de validación independiente. No acredita pruebas prolongadas en un televisor físico.

# Epic+LG 0.0.27 R4 — auditoría local, no publicada

Base R3: IPK SHA-256 `696bc92aee73111ff8064a929578c07ff0289c1fbd42c2b35b280b4562b8af2b`, 149376 bytes. La copia R4 está separada; conserva el identificador de aplicación y la versión numérica 0.0.27 para la actualización y la persistencia, con R4 en el diagnóstico y la pantalla de arranque. No se ha modificado la publicación ni se ha instalado en un LG.

## Cambios correctivos de Epic Buffer Control

- El pico de bitrate se asocia a vídeo y fuente, no a la vida de la calibración. Pausa, cambio de nivel, búsqueda, modo, visibilidad o reanudación no prueban que se hayan desalojado los bytes antiguos. Se rebaja la estimación solo al tener evidencia de que los rangos antiguos han desaparecido o al cambiar de fuente. Es una estimación, no RAM medida.
- Reconoce 0 como limpieza trasera desactivada en HLS.js 1.5.20, permite política finita y restituye literalmente 0; respeta límites positivos existentes.
- Restitución independiente de cada propiedad controlada; verificación de lectura posterior; aviso y bloqueo cuando la propiedad no se puede restaurar, con reintento seguro si vuelve a ser escribible; se preservan cambios externos.
- Protección del futuro incluso cuando temporalmente falta el nivel ABR; no se modifica si la web activa el umbral de limpieza frontal.
- Dos muestras tardías consecutivas sin avance disparan protección; un retraso saludable aislado no causa una intervención.
- Identidad de fuente/instancia antes de atribuir eventos o errores: un error de otra fuente no invalida la calibración anterior.
- Ajustes manuales sin cambio no reinician ni guardan innecesariamente una calibración sana; confirmación explícita de rearmado y protección conservadas.

## Refinamiento interno

- Cálculo de futuro usando nivel de carga, separado de reserva continua y de rangos futuros discontinuos; edad de la muestra y mensajes por fuente. Diagnóstico solo se pinta abierto, cada cinco segundos.
- El observador excluye cambios exclusivamente de texto de etiquetas conocidas si hay ResizeObserver, no los cambios de estructura/estilo ni los de identidad desconocida. La auditoría encontró y corrigió una variable local que ocultaba al observador de tamaño.
- Poda geométrica acotada por tiempo, con descarte de referencias procesadas; evita repetición de pruebas de impacto de un mismo trabajo geométrico y prioriza elementos visibles. Las recalibraciones completas de sección no se difieren por el mando; las incrementales ordinarias pueden esperar hasta 120 ms.
- La entrada real de OK, flechas y rueda se incorpora a la planificación, sin cambiar la arbitraje nativa ni el orden de confirmación.
- Reutilización de rectángulos dentro de una sola pulsación y agrupación de candidatos de filas homogéneas verificadas; no mantiene rectángulos entre eventos.

## Ensayos y límites

- 15 casos específicos de la nueva revisión; 17 de la auditoría anterior y suites de regresión. Pruebas sobre scripts extraídos de la IPK; copia de app y servicio byte a byte idéntica.
- 21 escenarios de 6 horas virtuales (2–35 Mbps), y escenarios independientes de 24 h directo, 12 h película, 6 h serie: 168 h acumuladas modeladas, no horas reales de TV. 250 cambios de fuente; presión 4K modelada. 6 h virtuales adicionales en cada uno de Chromium 79 y Chromium moderno.
- Prueba HLS local real VOD H264 640×360: 84 s; config 0→600→0, sin cambio de fuente, calidad, nivel o velocidad. 15 descartes en el host, no se puede extrapolar al televisor.
- Prueba HLS local real directo 480×270: 113 s, 11 limpiezas nativas verificadas, 38,75 s de futuro y 22 s de desplazamiento de inicio de rango en la muestra; pérdida de manifiesto/restauración de política, recuperación por HLS original, persistencia tras página y reinicio del proceso navegador. Sin afirmar que se probó el servidor real de Epic.
- Prueba MSE real 1920×1080 VP8 bajo limitación CPU 2×: 60,07 s reproducidos, 1501 fotogramas, 18 descartes, 15 adiciones y 10 eliminaciones, sin errores ni cambio de fuente, velocidad ni dimensiones. Una primera prueba 4× en concurrencia no arrancó a tiempo; la repetición aislada 2× pasó. El reproductor MSE no identificado se observa, no se controla.
- Comparativa instrumentada: tres ráfagas de 1200 cambios solo de texto: 267 lecturas CSS y 583 consultas closest por ráfaga (R3) frente a 0 y 0 (R4); adaptación estable. Búsqueda de foco de borde en 235 carátulas: 274→66 rectángulos de elementos, 570→155 closest, y 13 mediciones Range nuevas; todos los 12 destinos de foco iguales. Medición en emulador, no CPU física LG.
- Catálogo de 1347 carátulas: R3 carga inicial 1070 ms, reajuste 720p 1954 ms, 4K 2247 ms; R4 final 1640, 1169 y 2049 ms, respectivamente; 9/9 verificaciones y geometría convergente en ambos. El tiempo total inicial en este escenario sigue siendo un punto de comparación pendiente; no se ha demostrado una mejora universal de latencia.
- No se cambia resolución, bitrate, códec, ABR, fuente, DRM, ni se borra caché del navegador; no se invoca SourceBuffer.remove ni se fuerza recarga del vídeo. Solo se ajustan parámetros comprobados del HLS soportado; para otros motores y versiones, observación. No se puede garantizar RAM, caché del SO, temperatura, continuidad del servidor ni rendimiento de un LG real desde la emulación.

## Pendiente antes de publicar

Validación física A/B en el mismo LG, misma emisora, bitrate y red, sesiones de 6–12–24 h, monitor externo sin suspensión, registrar CPU, RSS, Swap, GPU, fotogramas, avance, rangos y cambios de canal. Comparar ajustar vs observación sin alterar calidad; conservar R3 como base de reversión. No publicar hasta nueva orden.

## Identificación de la IPK candidata

- Archivo: `package/com.local.epicplus.tv.lite.compatservice.longplay_0.0.27_all.ipk`.
- R4: 151310 bytes (147,76 KiB); R3: 149376 bytes (145,88 KiB). Diferencia 1934 bytes, 1,29 %.
- SHA-256 R4: `11c82125e79ae27061b3ee0d0e126244c4912b828eb10191669c11b13a3e7525`.
- SHA-256 del script de búfer (ambas copias): `095ee08964d9a07dcc2bf9530af7fb95f296e635052610e4fa1b8d42b9331bf5`.
- SHA-256 del script de compatibilidad (ambas copias): `ce4183cf8c905f79d8d07a4e9e13e8668f540bd527f20988bc3c4c4e90062df2`.

## Primera pareja de estrés de latencia

Chromium 79, CPU emulada 2×, 110 acciones normales y 420 con mutaciones en cada revisión, viewport de 720p a 2160p. R3: normal p50/p95/p99 43,9/80,4/110,2 ms, estrés 47,5/77,0/107,8 ms y máximo 139,5 ms. R4: normal 42,4/61,8/83,7 ms, estrés 45,0/76,3/116,1 ms y máximo 174,2 ms. Tareas largas 38→20; huecos entre frames superiores a 100 ms 9→6. Duración CDP de layout durante estrés 2,276→1,248 s; script 8,404→7,749 s. Cero entradas fallidas y excepciones en ambas; cero tarjetas inválidas. Tras GC, 1482 nodos y 91 listeners antes y después en ambas. Una sola pareja no demuestra mejora de los picos extremos; repetición independiente prevista. Los valores temporales son del emulador, no de la CPU/GPU física del LG.

## Resultado definitivo de la auditoría (dos pares cruzados)

Cuatro ejecuciones independientes, orden R4/R3 y R3/R4. Resultados agrupados con percentil de rango más próximo. 1060 acciones por revisión (220 normales, 840 en estrés), 2120 entre ambas. Misma versión Chromium 79 y limitación 2×, sin otros navegadores de ensayo concurrentes; las ráfagas espontáneas de mutaciones no fueron idénticas (910 R3, 845 R4).

| Medida | R3 | R4 |
|---|---:|---:|
| Latencia normal p50, ms | 44,3 | 43,5 |
| Latencia normal p95, ms | 74,9 | 63,7 |
| Latencia normal p99, ms | 110,2 | 89,7 |
| Latencia estrés p50, ms | 47,9 | 45,2 |
| Latencia estrés p95, ms | 84,5 | 76,9 |
| Latencia estrés p99, ms | 125,2 | 116,1 |
| Latencia estrés máximo, ms | 231,5 | 174,2 |
| Hasta siguiente frame estrés p99, ms | 149,0 | 130,7 |
| Tareas largas (ambos ensayos de estrés) | 93 | 49 |
| Huecos >100 ms | 28 | 13 |
| Mayor tarea larga, ms | 238,8 | 256,7 |
| Duración layout CDP acumulada, s | 4,4596 | 2,7589 |
| Duración script CDP acumulada, s | 18,1750 | 15,5251 |
| Duración tareas CDP acumulada, s | 75,1913 | 61,7874 |
| Lotes adaptación | 822 | 664 |
| Lecturas proporciones | 9214 | 8849 |
| Acciones fallidas / excepciones JS / geometría inválida | 0 / 0 / 0 | 0 / 0 / 0 |

P95 estrés baja 9,0 % y máximo observado de mando 24,8 %; las tareas largas disminuyen 47,3 %. El mayor episodio de tarea larga aumenta 7,5 %: los picos no están eliminados y la comparación no atribuye causalidad a todos los cambios. La memoria JS tras GC pasa de aproximadamente 2,39 MB R3 a 2,45 MB R4; los nodos (1482) y listeners (91) permanecen iguales en las cuatro pruebas, no es RAM del televisor. El tiempo total de adaptación inicial del catálogo denso sigue siendo mayor en el escenario específico ya documentado. Fuente de datos: `logs/stress-027r3-79-R3A.json`, `logs/stress-027r3-79-R3B.json`, `logs/stress-027-79-R4A.json`, `logs/stress-027-79-R4B.json`.

La última regresión de la IPK definitiva: 20/20 grupos aprobados (`logs/regression-final.log`); 72/72 destinos de foco iguales en cada motor, 40/40 casos extra de mando en cada motor, 27/27 secciones/funciones, 16/16 escenarios del observador, 12.000 sustituciones de carátulas en prueba V8 de 64 MiB sin nodos de adaptación retenidos. Presupuesto de script final: 91160 unidades UTF-16, margen 7144. La prueba de vídeo real anterior se realizó con el mismo script de control de búfer byte a byte; los últimos cambios fueron en la adaptación geométrica. Estado: candidata R4 local, no publicada, R3 intacta. No hay certificación de reproducción prolongada física en LG ni del origen remoto de Epic.
