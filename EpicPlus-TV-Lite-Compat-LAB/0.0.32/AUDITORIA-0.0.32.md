# Epic+LG 0.0.32 — auditoría técnica y de rendimiento
Fecha: 31/12/2026. Base: IPK publicada 0.0.31, 164.096 bytes, SHA-256 `276516ade871f8cd6272fffb4e7fb2ff5ad0ae94c83d2160df8b8cdf9d9bc659`.
Candidata: **164.762 bytes** (+666, +0,41 %), SHA-256 `7c94e965f502a57e413110136ba0c1a4852c906a058f6dd26768f3e1590ffc40`. Mismo ID de app, sin root adicional. La IPK se extrae de nuevo y se hacen las pruebas sobre sus bytes, no sobre una aproximación del código.

## Ocho intervenciones
1. Agrupar hasta 32 invalidaciones estructurales consecutivas de alturas propias conectadas, sin leer geometría tras el inicio de la fase de retirada. Se verifica el valor propio antes de eliminarlo. La invalidación que necesita verificar el ratio CSS calculado conserva el límite conservador de fase. Las retiradas de elementos desconectados siguen siendo inmediatas.
2. En la siembra geométrica, evitar volver a consultar el mismo subárbol de tarjeta; terminación al alcanzar el límite de candidatos; se conserva malla y prioridad del foco.
3. Permitir trabajo urgente entre porciones finitas de poda, si hay capacidad de observación y presupuesto restante. Los candidatos medidos antes de terminar la poda se verifican de nuevo en el recorrido autoritativo completo. Los cambios de sección y de viewport siguen cancelando/reconciliando. La siembra de scroll programa el trabajo temprano.
4. En el recorrido alternativo del foco, evitar repetir las validaciones de un candidato ya aceptado y evitar copia de la lista de navegación. Se conserva puntuación, orden, elegibilidad, alcance, coordenadas y scrolling nativo.
5. Conocer la referencia del diagnóstico propio sólo mientras está abierto; limpiar al cerrar o desconectar; mantener el filtro legado para entregas grandes y las salvaguardas de ámbito/mutaciones externas.
6. No crear una copia temporal de la lista de estilos si la secuencia de hasta 32 nodos es idéntica. Conservar lectura del texto cuando la reconciliación CSS se solicita y reinstalar observadores al cambiar el conjunto. No suprimir una adaptación por suposición.
7. Incluir el tiempo de preparación CSS/relaciones/siembra en el presupuesto del primer lote de geometría, y el de hit tests en el presupuesto de scroll; los trabajos críticos siguen atendidos. Ningún nuevo temporizador periódico.
8. Evitar mapas de mutaciones/subárboles cuando no se usan (hojas reutilizan una lista vacía interna), preservar deduplicación y evitar doble medición del mismo tiempo de callback. Las referencias de entrega no se retienen entre turnos.

## Regresión reproducida y corregida
Chromium 79, CPU emulada 2×, 665 carátulas, exactamente 200 cambios simultáneos de clase en elementos conectados. Medición desde cambio de clase hasta que desaparecen las 200 alturas propias (polling ~40 ms). Repeticiones en orden A-B-B-A, sin otras pruebas concurrentes.

| Versión | Prueba 1 | Prueba 2 | Promedio |
|---|---:|---:|---:|
| 0.0.31 | 1.295,3 ms | 1.887,2 ms | 1.591,2 ms |
| 0.0.32 | 198,2 ms | 162,3 ms | 180,3 ms |

Reducción del promedio 88,7 % en este escenario concreto. El caso mixto (clase, ocultar, retirar, propiedad externa que no debe borrarse, restauración y resize) converge en las cuatro pruebas, 665 carátulas correctas y cero errores JS. Restaurar los ratios tardó 239–284 ms en 0.0.32 y 233–234 ms en 0.0.31: no se afirma mejora en esa operación. El protocolo mide el coste de adaptación en el fixture, no una pausa física del televisor.

## Auditoría de identidad y límites
- `buffer-script.js` y `bufferScript.js` conservados byte a byte; SHA-256 `11330e0b59cc56ba4e57a45f9ad5233b201c756072c1feac9c4bd5afde140a85`. Guardia de directo igual, servicio, controlador, actividad, muestreo de memoria, capacidades y CSS del lanzador iguales. Sólo cambian compatibilidad de catálogo/diagnóstico, etiquetas de versión y metadatos de versión. No se altera HLS nativo, ABR, resolución, velocidad, pistas, autenticación ni políticas de memoria/búfer.
- CSS propio de página exactamente igual al de 0.0.31: 13.968 bytes, SHA-256 `ecd3f862555caaa4033ed56b22c687b6ee6713e30e8808912be231eddba1ee23` en Chromium 79 y Chromium moderno.
- Tamaño real del script completo de compatibilidad con los ocho perfiles/prefijos de controlador: 98.064 unidades UTF-16, por debajo de 98.304 (margen 240). El margen es menor que en 0.0.31; se debe comprobar en futuras versiones.
- 12.000 sustituciones de tarjetas, V8 con 64 MiB máximo, GC forzada sólo en laboratorio: 40/40 ciclos a tiempo, máximo 171 ms, montón JS 1.971.736 → 2.049.968 bytes; nodos 614 → 13; escuchadores 63 → 63. No se detecta retención de nodos de adaptación en ese escenario. No es RAM de televisor ni VRAM.
- Ocho etapas acumulativas aisladas: mismo foco y confirmación, dimensiones, scroll dentro de ±4 px. Se usa el mismo DOM sintético en las dos versiones. Validación adicional sobre IPK empaquetada en Chromium 79 y moderno, incluyendo el panel de diagnóstico y mandos.

## Límites
Pruebas exclusivamente de laboratorio, no en la sesión real de Epic ni sobre un LG físico. Los vídeos reales de prueba son sintéticos generados localmente y silenciosos/propios, sin contenido ni credenciales de usuarios. Las simulaciones de larga duración aceleran el tiempo lógico y no acreditan reproducción continua en hardware durante 24 horas. Tiempos de JS, cálculo de layout, heap V8 y rAF son métricas del banco de pruebas, no CPU/RAM total ni prueba física de imagen visible. HLS nativo permanece en observación: no se presenta la limpieza de HLS.js como limpieza nativa.

## Estrés de navegación comparativo
Chromium 79, CPU emulada 2×, exactamente 420 acciones y 420 ciclos de mutación por versión en cada tanda; además 110 acciones normales. Orden A (031→032), B (032→031). Los dos percentiles y máximos son tiempos de respuesta en milisegundos, no latencia física del mando de un LG.

| Tanda | Métrica | 0.0.31 | 0.0.32 |
|---|---|---:|---:|
| A | p95 acciones | 76,8 | 81,5 |
| A | p99 acciones | 103,0 | 103,7 |
| A | máximo acciones | 152,8 | 139,1 |
| A | máximo siguiente frame | 159,7 | 148,5 |
| B | p50 acciones | 52,1 | 46,6 |
| B | p95 acciones | 91,8 | 79,0 |
| B | p99 acciones | 119,5 | 96,3 |
| B | máximo acciones | 343,2 | 111,1 |
| B | máximo siguiente frame | 374 | 187 |
| B | ejecución JS (s) | 8,330 | 6,221 |
| B | tiempo layout (s) | 1,730 | 1,431 |
| B | tiempo tareas (s) | 34,204 | 25,944 |
| B | tareas largas | 31 | 23 |
| B | huecos de frame >50 ms | 38 | 25 |
| B | heap tras GC (bytes) | 2.546.032 | 2.487.656 |
| B | p95 normal | 60,8 | 64,7 |
| B | máximo normal | 76,2 | 148,7 |

Ninguna acción fallida ni error JavaScript de página en las dos tandas. En A la ejecución JS de la segunda mitad (210 acciones iguales) fue 2,960→3,189 s (+7,7 %); las cifras de A son checkpoints de consola porque el propio registrador de la prueba falló al finalizar (referencia a un temporizador inexistente en modo exacto). Corregido el registrador, B guardó datos brutos y terminó correctamente. En B los tiempos se calculan restando las métricas iniciales a las finales antes de GC, no incluyen el arranque. Resultado: mejora clara del caso de invalidación masiva y de los máximos bajo estrés; variación de percentiles y coste JS entre tandas, y en navegación normal B hay un pico peor. No se garantiza reducción universal en todas las interacciones o equipos. Los archivos brutos B y los logs de checkpoints A se conservan.

## Regresión y reproducción
43 comprobaciones finales con estado de salida 0. Entre ellas: ciclo de vida, navegación, CSS, foco, mando/rueda, transiciones, diagnósticos, persistencia, 100 cambios de fuente de vídeo, 12.000 sustituciones de tarjetas, auditoría de límites. En la primera ejecución del caso de 100 cambios faltaba el fixture sintético 720p del ZIP anterior; se restauró y se repitió correctamente. No es un fallo del reproductor.
- Simulaciones de directo 24 h, películas 12 h, series 6 h; 21 simulaciones de presión de seis horas, 250 cambios de fuente, modelo de bitrate 4K. Tiempo lógico acelerado.
- Reproducción real sintética HLS.js directo ~120 s 480×270: 2 intervalos de evicción y 12 avisos HLS de flush, 2.997 frames, 5 descartados, cero errores JS; al desactivar se restauran valores originales sin cambiar fuente/nivel/resolución/velocidad.
- VOD HLS H264/AAC sintético ~84 s 640×360: 2.055 frames, 8 descartados; política tras 60 s y recuperación del valor original sin reinicio.
- MSE sintético VP8 720p: 60,09 s de vídeo en 60,46 s de reloj; 1.503 frames, 4 descartados; 15 appends y 9 removes del banco, 60 rotaciones de sección, misma fuente/resolución/velocidad.
- Se mantienen los resultados técnicos de calidad y estabilidad del motor original; no se ha medido calidad audiovisual perceptiva ni 4K real en televisor. El consumo global de RAM/CPU y las retransmisiones largas reales requieren validación en LG.

## Criterio de publicación
El paquete se aprueba para actualización dentro del catálogo Homebrew existente tras las pruebas de laboratorio y la revisión de identidad. Se preserva la posibilidad de consultar las versiones históricas, pero no se listan como aplicaciones alternativas. El diagnóstico de búfer queda intacto. Los resultados mixtos de navegación normal y el margen del inyector son pendientes explícitos de seguimiento; no se ocultan ni se convierten en garantías de hardware.
