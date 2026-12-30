# Epic+LG 0.0.29 — auditoría técnica y validación
Fecha: 30/12/2026. Base: IPK publicada 0.0.28 (157.682 bytes; SHA-256 8fbe77047b85c54a627853cbf174c77422f1cee0a7c734e216e9df2ddc7cc2f8).
Candidata: 161.522 bytes (+3.840; +2,44 %), SHA-256 d7e918fec174166474fdeaa75ac7914e90c1e76d24803df54ab4bb3fbff99b4f. ID de aplicación conservado.

## 12 actuaciones
1. Descartar en ráfagas grandes las mutaciones propias del diagnóstico en pantalla completa, sin descartar cambios estructurales ajenos.
2. Deduplicar por elemento/tipo la inspección de atributos de cada lote; sin invalidación persistente.
3. Liberar progresivamente referencias de listas geométricas grandes entre porciones, manteniendo el límite de 600 por lote y las cachés débiles.
4. Actualizar la gráfica del búfer sólo cuando cambia el historial, evitando copias repetidas; sin sondeo gráfico adicional con diagnóstico cerrado.
5. Separar fuentes/generaciones multimedia, cancelar listeners HLS obsoletos y excluir previsualizaciones ocultas del registro.
6. Ceder trabajo auxiliar cuando el búfer medido recientemente es bajo, priorizando reproducción y entrada, sin temporizador nuevo ni cambios de calidad.
7. Medir duración de las propias validaciones, retrasos del sondeo y mutaciones omitidas; validar lectura de montón JS también en captura manual.
8. Bitácora local acotada a 48 entradas escalares, agrupación waiting/stalled, 10 entradas recientes visibles, sin guardar URL ni credenciales ni añadir escrituras periódicas.
9. Separar las evicciones de rangos observadas por fuente/sesión de las notificaciones de limpieza HLS.js; no equiparar un evento con bytes de RAM liberados.
10. Invalidar la evidencia de calibración estable si cambia sustancialmente el régimen de bitrate/segmentos (25 %, 1 s); conservar la política aplicada y los márgenes de seguridad.
11. Resumen compacto del estado de reproducción, resolución, reloj, búfer y contador de cuadros cuando está disponible.
12. Conservar persistencia, configuración manual, automática, retirada y recuperación estable de Buffer Control, sin promover evidencia transitoria como calibración estable.

## Correcciones detectadas durante las pruebas
La bitácora podía registrar previsualizaciones ocultas dentro del contenedor a pantalla completa. Corregido y reproducido el caso de regresión en Chromium 79 y moderno. También se corrigió una lectura manual del montón JS sin validación equivalente a la lectura pasiva. Repetidos los ensayos del paquete definitivo.

## Comparativa A/B: Chromium 79, CPU emulada 2x, misma carga
Cada versión: 110 acciones normales y 420 bajo estrés, 30 mediciones geométricas idénticas entre versiones, cero acciones fallidas, cero excepciones JS observadas.

| Indicador | 0.0.28 | 0.0.29 |
|---|---:|---:|
| Acción normal p95 (ms) | 64,5 | 68,1 |
| Acción normal p99 (ms) | 75,9 | 84,1 |
| Acción normal máximo (ms) | 81,4 | 149,8 |
| Acción estrés p95 (ms) | 69,3 | 62,5 |
| Acción estrés p99 (ms) | 147,1 | 86,5 |
| Acción estrés máximo (ms) | 235,5 | 167,3 |
| Siguiente frame estrés p99 (ms) | 189,9 | 89,2 |
| Intervalos de frame >50 ms | 31 | 20 |
| Intervalos de frame >100 ms | 9 | 8 |
| Tareas largas | 21 | 18 |
| Tarea larga máxima (ms) | 163,3 | 193,8 |
| Montón JS final tras GC (bytes) | 2.408.096 | 2.416.376 |
| Nodos DOM final tras GC | 1.482 | 1.482 |
| Listeners final | 91 | 91 |

El p99 bajo estrés mejora 41,2 %. Hay variabilidad y aumento de algunos picos normales y de la tarea larga máxima; no se certifica una mejora universal. La memoria JS final varía +0,34 %, no mide RAM total ni decodificador. No se midió CPU de una LG en hardware real. No se identifican fallos funcionales pendientes en el conjunto ensayado.

## Validación adicional
- 56 ejecuciones registradas con salida 0 (incluye repeticiones del paquete final y comparación base). Se comprobaron también los fallos funcionales internos del benchmark.
- Simulaciones de reloj 6, 12 y 24 h; 21 perfiles/escenarios de 6 h; cambios de fuente repetidos, 250 cambios simulados y 100 en navegador; 1.000 generaciones MSE; simulación de 4K de bitrate elevado.
- 12.000 sustituciones de carátulas, convergencia de catálogo 1.347, navegación en 27 controles, 9 controles de búfer en 720/1080/2160, persistencia, cambio de perfil, restauración, mando, ciclo de vida e inyección.
- Comparación CSS exacta en Chromium 79 y moderno. Módulo de guardia de directo y política de calidad sin cambios. Script combinado con prefijo: 94.258 unidades UTF-16, margen 4.046 respecto al presupuesto 98.304.
- HLS.js 1.5.20, directo sintético real 480x270 durante ~120 s: reserva manual 90 s, inicio del rango avanzó 24 s, 2 intervalos de evicción y 12 eventos de limpieza HLS. Desactivar restauró configuración original, sin cambiar fuente/resolución/velocidad. 3.002 cuadros, 62 descartes bajo carga concurrente; cero excepciones JS.
- HLS.js VOD real de prueba H264/AAC silencioso 640x360 durante ~84 s: aplicación y restauración del valor original 0, sin reinicio ni cambio de resolución; 23 descartes durante ensayo concurrente.
- MSE VP8 720p, ~60 s a CPU emulada 2x: 15 appends, 9 removes, 1.502 cuadros y 16 descartes; sin cambiar fuente, silencio, velocidad ni dimensiones.

## Límites y decisión
Se conserva gestión HLS.js de R5/0.0.28; HLS nativo permanece sólo en observación. No se fuerza el motor, ni se borra caché multimedia nativa, ni se modifica ABR/resolución/códec/bitrate, ni se añade motor o biblioteca de reproducción. Las notificaciones y rangos no prueban RAM liberada. No se han ejecutado 24 horas reales de vídeo en el televisor, ni sesiones autorizadas en Epic, ni 4K real en LG; todas las duraciones de 6/12/24 h son simulaciones. Los descartes de cuadros se registran, no se ocultan; los tests no certifican ausencia de tirones en todos los dispositivos. Pendiente validación física prolongada: reproducción directa y películas, navegación, consumo RSS/GPU/CPU y continuidad de sesión. Se publica como actualización de la misma aplicación, sin anunciar las versiones antiguas ni las LAB en los tres catálogos, preservando el histórico para restauración.
