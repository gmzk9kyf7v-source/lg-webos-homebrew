# Epic+LG 0.0.30 — auditoría técnica y validación
Fecha: 31/12/2026. Base: IPK publicada 0.0.29 (161.522 bytes; SHA-256 `d7e918fec174166474fdeaa75ac7914e90c1e76d24803df54ab4bb3fbff99b4f`).
Candidata definitiva: **163.102 bytes** (+1.580; +0,98 %), SHA-256 `27f74315616e9e621eb131abfa5dd415183a1a3a0034e1d8eaac45dd7bd92be9`. ID de aplicación conservado.

## Diez refinamientos
1. Omitir scroll automático únicamente si se demuestra que no existe recorrido desplazable en documento ni ancestros; mantener scroll original en contenedores desplazables y casos ambiguos.
2. Eliminar consultas redundantes de ámbito y diálogo, reutilizar la validación de candidato en una fase de lectura síncrona.
3. Reutilizar la lista modal y el estado oculto de hermanos durante la búsqueda alternativa del foco, conservando orden, puntuación y ventana de candidatos.
4. Reutilizar el contexto ya validado sólo al drenar la primera flecha pendiente antes de OK; revalidar el resto de acciones, sin cambiar temporizadores ni semántica del mando.
5. Priorizar una sección activa de hasta 64 candidatos en la reconciliación grande y compartir estado de hermanos durante una porción; no eliminar la reconciliación de elementos ajenos a la sección ni virtualizar la web.
6. Filtrar mutaciones de la propia interfaz de diagnóstico y deduplicar inspección de atributos por padre en lotes acotados; mantener cambios estructurales, diálogos y elementos protegidos.
7. Acortar relaciones CSS de hermanos mediante selector de hijo directo cuando la lista supera 12 comprobaciones; conservar alternativa compatible y comprobar conexión antes de escribir.
8. Limitar a 8 ms el trabajo de ratios auxiliar no urgente cuando se detecta presión de trabajo propio (presupuesto preexistente menor se respeta).
9. Histéresis sobre coste real de porciones: tres muestras superiores a 18 ms activan límite y seis inferiores a 10 ms lo retiran; no añade temporizador, no cambia parámetros multimedia.
10. Medición escalar por fase (foco, estilos, relaciones, ratios y observador) con muestreo 1/16 en navegación, sin referencias DOM ni escritura periódica nueva.

## Correcciones durante la auditoría
Se descartó la primera comprobación de visibilidad mediante geometría antes de cada scroll por su coste y se sustituyó por prueba conservadora de ausencia de recorrido. Se limitó la reutilización de contexto al primer trabajo estrictamente síncrono. Se conservaron las consultas originales cuando el ámbito o visibilidad es ambiguo. Se repitieron pruebas de límites, foco, diálogos, cierre de catálogo, CSS, geometría, cola ordenada y medición aislada de las diez intervenciones, más interacción 8/9. Las variantes intermedias mostraron picos de latencia y no se publicaron. No se afirma que todas las optimizaciones reduzcan cada medición individual.

## Comparativa A/B: Chromium 79, CPU emulada 2x, misma carga
110 acciones normales y 420 bajo estrés por versión, cinco tamaños 720p–2160p, 30 mediciones geométricas exactamente iguales, cero acciones fallidas y cero errores JS registrados.

| Indicador | 0.0.29 | 0.0.30 |
|---|---:|---:|
| Acción normal p50 (ms) | 42,4 | 43,5 |
| Acción normal p95 (ms) | 52,3 | 79,7 |
| Acción normal p99 (ms) | 58,6 | 141,6 |
| Acción normal máximo (ms) | 118,2 | 192,0 |
| Acción estrés p50 (ms) | 45,6 | 45,5 |
| Acción estrés p95 (ms) | 74,0 | 74,9 |
| Acción estrés p99 (ms) | 97,9 | 97,8 |
| Próximo frame estrés p95 (ms) | 86,5 | 79,0 |
| Próximo frame estrés máximo (ms) | 284,9 | 200,3 |
| Intervalos frame >50 ms | 30 | 32 |
| Intervalos frame >100 ms | 11 | 7 |
| Tareas largas | 35 | 30 |
| Duración p95 de tarea larga (ms) | 200,3 | 160,5 |
| Tiempo acumulado de layout (s) | 2,410 | 1,937 |
| Tiempo acumulado de script (s) | 8,651 | 9,178 |
| Montón JS final tras GC (bytes) | 2.497.912 | 2.508.600 |
| Nodos DOM final tras GC | 1.482 | 1.482 |
| Listeners final | 91 | 91 |

Layout acumulado -19,6 %, tareas largas -14,3 %, intervalos superiores a 100 ms -36,4 %, p95 próximo frame bajo estrés -8,7 %. Sin embargo, p95 de acción normal y script acumulado subieron en esta ejecución; el p95 de acción bajo estrés es prácticamente similar (+1,2 %). El montón JS final aumentó 0,43 %. Son datos de Chromium de laboratorio; no son CPU/RAM del hardware LG. La medición normal se repite en orden ABBA para evaluar la variación, con las mismas acciones.

## Repetición específica de navegación normal ABBA (sin otras pruebas concurrentes)
Se ejecutaron dos tandas de 110 acciones por versión, alternando 0.0.30, 0.0.29, 0.0.29, 0.0.30. Geometría idéntica en las cuatro tandas y cero errores/acciones fallidas.

| Indicador por 220 acciones | 0.0.29 | 0.0.30 |
|---|---:|---:|
| Acción p50 (ms) | 44,6 | 44,6 |
| Acción p95 (ms) | 71,3 | 61,3 |
| Acción p99 (ms) | 113,0 | 74,7 |
| Acción máximo (ms) | 135,8 | 99,7 |
| Próximo frame p95 (ms) | 81,7 | 76,0 |
| Próximo frame p99 (ms) | 121,5 | 101,2 |

P95 de acción -14,0 %, p99 -33,9 % en repetición; la primera tanda 0.0.30 obtuvo p95 60,1 ms y la segunda 67,1 ms. La 0.0.29 obtuvo 87,1 y 62,7 ms respectivamente. La regresión puntual de la primera comparativa no se reprodujo en este ensayo alternado, aunque subsiste dispersión; no se certifica ausencia de picos. Junto con las pruebas funcionales y de reproducción completadas, la candidata supera el criterio de publicación de laboratorio. Se conserva 0.0.29 históricamente para retorno si una prueba física detecta regresión.

## Validación de estabilidad y reproducción
- 41 ejecuciones de regresión finales con salida 0, además de aislamiento, comparación A/B y chequeos pareados. 27 casos de navegación, sin excepciones JS; catálogo de 1.347, foco y geometría concordantes; rueda, entrada, diálogos, autenticación sin interacción, regreso y ciclo de vida.
- 12.000 sustituciones de carátulas bajo límite de 64 MiB V8 y GC forzada sólo en laboratorio; nodos finales liberados. Fuente persistente, cambios intensivos de secciones, reutilización en Chromium 79 y moderno.
- Simulaciones de reloj 24h directo, 12h película, 6h serie y 21 escenarios independientes de 6h; 250 cambios simulados de fuente, 1.500 generaciones del guardia, 6.000+ eventos, pérdida de conexión, calibración persistente, límites de memoria estimada, 4K de bitrate alto simulado. No son horas reales de vídeo.
- Directo HLS.js 1.5.20 sintético real 480x270, ~120 s: reserva manual 90 s, rango inicial pasó de 0 a 24 s, dos intervalos de evicción observada y 12 eventos fin de limpieza. Desactivación restaura configuración original; 2.997 cuadros, 19 descartes durante ensayo concurrente, cero errores JS, sin cambiar fuente/resolución/velocidad ni reiniciar.
- Película HLS.js real sintética H264/AAC silencioso 640x360 durante ~84 s: aplicación y restauración del valor original 0, sin reinicio ni cambio de resolución; 6 descartes durante ensayo concurrente.
- MSE VP8 720p ~60 s a CPU emulada 2x: 16 appends, 9 removes, 1.503 cuadros, 15 descartes; sin cambiar fuente, silencio, velocidad o dimensiones.
- CSS de página idéntico en Chromium 79 y moderno. Epic Buffer Control idéntico en ambos caminos de inyección (SHA-256 `11330e0b59cc56ba4e57a45f9ad5233b201c756072c1feac9c4bd5afde140a85`), guardia de directo fuente idéntica, servicio y controlador idénticos. Ocho configuraciones del script, 96.135 unidades UTF-16 incluyendo prefijo, margen 2.169 respecto al presupuesto 98.304.

## Política y límites
Conserva el mismo ID de app, sesión, configuración, mandos, CSS, calidad original y motor. No modifica carátulas, resolución, ABR, bitrate, códecs, FPS ni sesión/autorización web. En directo HLS.js se conserva gestión automática y manual protegida; HLS nativo permanece sólo como observación y no se fuerza otro motor. Los rangos y eventos no equivalen a RAM liberada. No se ejecutó una sesión real autorizada de Epic TV ni un ensayo físico en LG durante 6/12/24h, ni 4K real en dicho hardware. Queda por comprobar con Resource Monitor en LG; estos ensayos no garantizan ausencia de tirones en todo dispositivo o red. Los descartes reales se registran expresamente.

Los scripts de fuentes se incluyen junto con el paquete preparado. La regeneración desde el generador diferencial requiere el árbol anterior 0.0.29 (`tv029`); los ensayos requieren arnés local `lite-compat-lab/harness`, navegadores de prueba, fixtures y CLI webOS con Terser. Esos binarios externos no se incluyen en el ZIP. Los resultados JSON de navegación corresponden a contenido sintético, no a credenciales ni datos del servicio web.
