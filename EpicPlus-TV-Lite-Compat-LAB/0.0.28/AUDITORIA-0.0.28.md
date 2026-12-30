# Epic+LG 0.0.28 — auditoría de la base R5

Fecha: 30/12/2026. Validación con contenido sintético y entorno Chromium de laboratorio; no equivale a una sesión física de 6/12/24 horas en el LG.

## Procedencia y alcance

- Base recuperada de 0.0.27 R5 (IPK 157.530 bytes, SHA-256 `b7b24265e12264edadf6238a1faf1c6d1018964cbd77b439da1606c1a9ea9f52`). Sin incorporar R6/R7.
- Se conserva el identificador de instalación `com.local.epicplus.tv.lite.compatservice.longplay` y se aumenta la versión técnica a 0.0.28. La actualización no requiere cambiar la identidad web ni migrar las claves de preferencias existentes.
- Epic Buffer Control: script empaquetado idéntico a R5, SHA-256 `8e6df48a6563863d20902f39728e22b7fa77826af779850a3e80d25a342aa64a`. No cambia parámetros de calidad, ABR, fuente, audio, política de limpieza o protección. HLS nativo: observación sin limpieza controlable; HLS.js verificado: conserva las protecciones de R5.
- CSS idéntico, código geométrico R5 preservado. El foco y el mando son idénticos a R5. El límite de observación sigue siendo 600 referencias. Los experimentos de planificación que retrasaban la geometría se han descartado.

## Compilación seleccionada (conservadora)

- Peso IPK: 157.682 bytes; SHA-256 `8fbe77047b85c54a627853cbf174c77422f1cee0a7c734e216e9df2ddc7cc2f8`.
- Fuente ZIP: 453.965 bytes; SHA-256 `2417572431b9b2f201cbda4a79a9281b405c1ee5546d2bc99feeb33bad420067`.
- Única optimización de ejecución: clasificar cambios de texto en una entrega grande de MutationObserver (a partir de 64 registros), con WeakMap temporal. No se conserva entre entregas. La rama de entregas pequeñas ejecuta exactamente el filtro original de R5. Se procesan los cambios estructurales, de estilo o texto desconocido. ResizeObserver conserva la vigilancia de cambios reales de anchura.
- Chromium 79 y Chromium moderno: una ráfaga de 1.200 cambios de texto sobre etiquetas repetidas redujo las llamadas a `matches` de 2.400 a 16 (99,33%). En esta prueba, recuentos de trabajo del foco y geometría y destinos de mando idénticos a R5. No es una medición de CPU real de LG.

## Candidatas descartadas

Las primeras candidatas probaron ajustes de planificación, reducción de búsquedas del foco y agrupación de texto desde 16 registros. Se encontraron retrasos de convergencia de grandes catálogos y picos repetidos de latencia p99. Se descartó toda variación de geometría, temporizadores y del foco; se elevó el umbral del caché temporal de texto a 64 registros para mantener el camino ordinario de R5.

Las cuatro rondas preliminares de 1.347 carátulas (R5 y candidata intermedia) convergieron en 6 s; el umbral estricto inicial 2,5 s fluctuó también en R5. La candidata intermedia hizo 530 acciones correctas por ronda pero presentó p99 estrés 168,8 y 144,2 ms frente a 115,3 y 110,3 ms de R5; por ello no se publica esa IPK. El arranque del lanzador (idéntico excepto versión) pasó 38/38 para ambas compilaciones cuando se amplió la espera de laboratorio de 550 a 1.250 ms. Pruebas iniciales de tiempos estrictos registraron fallos intermitentes.

## Revalidación del paquete seleccionado

### Comparación intensiva Chromium 79 a ralentización CPU 2x

| Medida | R5 | 0.0.28 conservadora |
|---|---:|---:|
| Acciones correctas | 530 | 530 |
| Mediana normal (ms) | 43,0 | 43,0 |
| P95 normal (ms) | 61,7 | 65,9 |
| P95 estrés (ms) | 85,5 | 86,5 |
| P99 estrés (ms) | 131,2 | 124,5 |
| P95 hasta siguiente frame estrés (ms) | 101,9 | 103,5 |
| Número tareas largas | 39 | 40 |
| Máximo duración tarea larga (ms) | 255,1 | 176,4 |
| Nodos tras GC | 1482 | 1482 |
| Escuchas de eventos | 91 | 91 |
| Errores JS | 0 | 0 |

Navegación ordinaria y cambios de sección en cinco resoluciones (1280×720, 1366×768, 1920×1080, 2560×1440, 3840×2160); sin fallos funcionales. Tiempos de estrés próximos a R5: algunas métricas mejoran, otras empeoran ligeramente y los máximos puntuales del mando son variables. No se afirma una reducción general de latencia ni de CPU en LG. El montón V8 tras GC fue 2.434.400 y 2.485.848 bytes respectivamente; no es RAM total ni memoria del decodificador.

### Pruebas de estabilidad, memoria y reproducción

- 21 casos independientes de 6 h de presión de búfer virtual, modelos 24 h directo, 12 h película y 6 h serie, y modelo 24 h de atraso inicial. Incluyen persistencia, límites manuales, recuperación ante interrupción, cambios de bitrate, desconexión, reversión a ajustes originales y perfiles independientes. No son horas reales transcurridas en LG.
- 1.000 generaciones MSE, 250 cambios simulados de fuente y 100 cambios de fuente de navegador (480×270 / 720p); sin errores de fuente en la prueba final. 12.000 creaciones/sustituciones de carátulas, sin referencias de adaptación retenidas tras GC explícito en laboratorio.
- 1.347 carátulas: 9/9 comprobaciones finales de proporciones y foco, tamaño 720p/4K, retirada de referencias y cambios rápidos de sección. 27/27 comprobaciones de secciones, 38/38 del lanzador con margen de inicialización de 1.250 ms, 44/44 del controlador, 10/10 ciclo de vida, 40/40 mando, 31/31 trazas de rueda.
- CSS generado idéntico a R5 tanto en Chromium 79 como moderno. Los nueve controles de Epic Buffer Control se manejan con mando, sin solapar pie de diagnóstico, a 720p, 1080p y 2160p. Se comprueba recarga de página y recuperación de preferencias en navegador, no reinicio físico ni reinstalación real del televisor.
- Ensayo audiovisual sintético MSE VP8 720p de 60 s al 2x de ralentización CPU: 60,04 s de avance, 1501 fotogramas, 17 descartes, 15 adiciones y 9 eliminaciones del propietario MSE; fuente, resolución, velocidad y silencio preservados. Esto no demuestra cero descartes ni fluidez de un decodificador LG. No se modificó la gestión de un MSE no verificado.

- Ensayo audiovisual sintético HLS.js VOD H264+AAC silencioso de 84 s: perfil película aplicado tras unos 60 s de calibración, configuración original `backBufferLength: 0` restituida al desactivar, sin reinicio, sin cambio de fuente, velocidad, resolución ni nivel de calidad. 7 descartes adicionales en el navegador de laboratorio. Primer intento no pudo empezar por ausencia del fixture `test.m3u8`; se restauró el fixture y la repetición pasó íntegramente (sin modificación del IPK).

Resultado: 38 etapas del plan completadas satisfactoriamente tras repetir el ensayo HLS con los recursos de prueba correctos (incluye construcción y comparación R5). Se mantienen los fallos iniciales documentados; no se ocultan variaciones de latencia. Características de navegación y vídeo preservadas por el código, con pruebas físicas pendientes: reproducción nativa HLS en el LG, 6/12/24 horas reales, RAM de sistema, decodificador y consumo CPU. Se recomienda probar una película completa y al menos cuatro horas de directo. No se afirma la eliminación de búfer nativo ni estabilidad física demostrada.

## Publicación

La versión 0.0.28 sustituye las entradas en los tres catálogos anunciados (main, epic-lg-0.0.26-validacion y epic-lg-0.0.27-validacion). Los antiguos archivos y ramas históricas permanecen intactos para respaldo. No se desinstala ninguna app del televisor ni se modifica el proveedor.
