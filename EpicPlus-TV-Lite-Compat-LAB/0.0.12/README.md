# Auditoría Epic+LG 0.0.12 — 28/12/2026

**Paquete:** 94.872 bytes (SHA-256 d6d167382d1d0b5dbda79754a76ff80980dba0b79821ee9df770cf70a08db236). ID com.local.epicplus.tv.lite.compatservice; actualiza 0.0.11 sin desinstalar. Root no requerido. Código extraído en app/ y service/, edición legible de scripts modificados en source/. Esta publicación no modifica las otras aplicaciones ni retira el respaldo 0.0.11.

## Cambios realizados
- Presupuesto de 600 referencias fuertes conserva el límite de observación. Cache débil sin retener nodos retirados; alturas calculadas conservadas para evitar saltos. En catálogos grandes, cálculo dividido en lotes de 180, con observación prioritaria de elementos cercanos y actualización localizada al desplazar. Secciones ocultas y fuera de un reproductor nativo a pantalla completa dejan de ocupar las referencias. Al regresar se recuperan proporciones.
- Foco desde barra inferior hacia tarjetas realmente visibles en una sección grande y desplazada; preserva protecciones de eventos nativos, OK, rueda y control de formulario. Ajuste de viewport y perfiles existente se conserva.
- El sondeo de perfil de recursos se inicia durante carga del lanzador, sin cambiar el límite de espera de 180 ms ni las verificaciones de preparación. Diagnóstico pesado bajo demanda; se evita duplicar eventos waiting/stalled idénticos; se mantiene muestra de estabilidad cada minuto.
- No se cambia el motor de reproducción, resolución, bitrate, códecs, source buffer ni DRM; servicio de preparación y cliente de depuración son idénticos byte a byte a la 0.0.11. Ambas copias de script temprano en el IPK coinciden byte a byte. El empaquetador oficial se ejecutó sobre app y service, con Node 8.12 para regresiones de servicio.

## Geometría y carga
Chromium 79, motor moderno y estilos archivados de la web con sustitutos locales, sin carga de catálogo/medios de terceros. En 30 combinaciones (6 secciones × 720p, 1366×768, 1080p, 1440p y 4K), la distribución y dimensiones de los elementos de prueba coinciden con la 0.0.11, sin cartas de tamaño vacío ni barra fuera de la vista. No implica tamaño físico/pulgadas determinado por resolución lógica.

| Escenario | 0.0.11 | 0.0.12 |
|---|---:|---:|
| 1.128 candidatos gráficos (Chromium 79), carátulas Pelis de altura cero | 481 | 0 |
| 1.128 candidatos, carátulas Buscar visibles de altura cero | 9 | 0 |
| 1.347 tarjetas en sección Pelis, errores de proporción | no ensayado | 0 |
| Referencias observadas al iniciar reproducción real con fullscreen simulado, tras 100 rotaciones de catálogo | comparador 0.0.9: 20 | 0 |
| Cambio de resolución con catálogo grande | no ensayado | aprobado |
| Motor moderno con 1.128 candidatos | aprobado | aprobado |

Prueba adicional de memoria: 12.000 creaciones/reemplazos, sin nodos de adaptación retenidos al eliminar tarjetas; GC forzada solamente en el ensayo, heap 1.849.504 → 1.873.736 bytes, listeners 55 → 55. No mide RAM total, GPU ni decodificador.

## Mando, estrés, resultados y anomalía no reproducida
Cada ejecución: 110 acciones normales y 420 bajo estrés; CPU 2× ralentizada; 180 tarjetas adicionales; cambios continuos del DOM. P95 desde evento de teclado a foco/activación, no desde mando físico ni latencia de red. La primera pasada de 0.0.12 registró seis flechas no resueltas (Buscar y En vivo) durante carga concurrente; cero excepciones JS. No se pudo identificar la causa exacta. Dos repeticiones independientes con trazas (1.060 acciones) obtuvieron cero fallos; no se ha modificado la IPK entre repeticiones. No se afirma que la anomalía esté corregida causalmente. Se recomienda supervisar mando físico y reportar si reaparece.

| Medida | 0.0.11 | 0.0.12 primera | 0.0.12 repetición 1 | 0.0.12 repetición 2 |
|---|---:|---:|---:|---:|
| Acciones fallidas de 530 | 0 | 6 | 0 | 0 |
| P95 estrés, ms | 40,8 | 38,8 | 38,3 | 38,6 |
| P95 siguiente frame, ms | 52,5 | 52,4 | 51,8 | 52,2 |
| Tiempo script durante estrés, s | 1,735 | 1,324 | 1,278 | 1,209 |
| Tiempo tareas durante estrés, s | 6,959 | 6,587 | 6,178 | 5,328 |
| Lecturas proporciones (ensayo total) | 17.992 | 4.423 | 4.438 | 4.438 |

La reducción de lecturas es ~75%; tiempo de script ~24% en la comparación inicial, hasta ~30% en las repeticiones (condiciones de carga concurrente no idénticas). No equivale a ese porcentaje de CPU total o RAM de una TV. El heap JS al final es ligeramente mayor que en 0.0.11; no se observó crecimiento sostenido en el ensayo delimitado. Las pruebas de ruedas/virtualización (500 elementos), foco, apertura, atrás, suspensión/resume/BFCache, captura, recursos y decodificación sintética fueron aprobadas. Dos primeras aserciones heredadas (texto de versión y expectativa de retener 20 referencias fullscreen) eran incompatibles con cambios intencionales; se ajustaron exclusivamente esas expectativas y se repitieron pasando. La batería incremental también se repitió explícitamente sobre 0.0.12. Ver logs.

## Reproducción sostenida
Dos pruebas de 300 segundos de medios sintéticos WebM VP8 compatibles con MSE (no catálogo Epic ni DRM), CPU 2× ralentizada:
- 1080p 1920×1080 con fullscreen simulado: 300,145 s avanzados, 7.505 fotogramas, 0 descartados, 74 adiciones/59 retiradas de segmentos, 300 modificaciones de catálogo, regreso con geometría recuperada.
- 720p 1280×720 con interfaz activa: 300,142 s avanzados, 7.504 fotogramas, 0 descartados, 75 adiciones/49 retiradas, 300 modificaciones de catálogo.
- En ambas: source, dimensiones, velocidad y mute de fixture sin cambios, cero errores de vídeo o JS; 5 muestras pasivas sin bloqueo. Prueba independiente de fullscreen nativo en Chromium moderno aprobada. No se ha modificado ni comprobado el bitrate real de un canal. Estos resultados no certifican horas de reproducción o decodificación/Firmware real LG.

## Publicación y reservas
Validación **de laboratorio**, no certificación física. Se mantienen los roles y autorización de contenido del proveedor. No se reintentó acceso de red al sitio tras el HTTP 403 del ensayo previo; los ensayos actuales son locales/archivados. Probar en televisor con supervisión, cesar ante aviso, cierre, reapertura o reinicio. Código y registros adjuntos se ejecutaron con un banco local Chromium/CDP, archivos de prueba propios y fixtures; requieren dicho banco y no son un emulador oficial descargable. La 0.0.11, 0.0.9 y las otras aplicaciones permanecen disponibles.
