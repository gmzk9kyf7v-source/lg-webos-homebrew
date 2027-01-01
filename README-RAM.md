# Epic+LG 0.0.32 RAM — auditoría de candidata independiente
Fecha: 1 de enero de 2027. Estado: experimental, no publicada.

## Identificación e integridad
- Base: 0.0.32 R1 (C09), 164.900 bytes.
- Candidata: 172.350 bytes, +7.450 bytes (+4,52%).
- Identificador propio: `com.local.epicplus.tv.lite.compatservice.longplay.ram`; versión IPK 0.0.32, título Epic+LG 0.0.32 RAM.
- SHA-256 candidata: `04a65c2ec9c154f0ee5120d977231186ac6934c8c433478306666f06f165b18c`.
- SHA-256 R1: `b5c247188bcc14ae4da27f8912560f1415bd771172554918e6c10664cf279090`.
- SHA-256 0.0.32: `7c94e965f502a57e413110136ba0c1a4852c906a058f6dd26768f3e1590ffc40`.
- Se comprobaron los hashes de las dos IPK originales tras el trabajo. No se modificaron los catálogos ni se publicó ninguna versión. Empaquetado oficial `ares-package --no-minify`; contenido extraído idéntico al de staging; sintaxis JS validada.

## Arquitectura: 12 mejoras
1. Reutiliza el muestreo de JavaScript de 60 s; lectura opcional de `/proc/meminfo` mediante el watchdog existente, sin procesos nuevos, con validación y plazo de espera. No confundir heap JS, RAM del sistema, RSS del proceso, GPU, caché multimedia o memoria del decodificador.
2. Presión de memoria detectada por tendencias, tres muestras consecutivas e histéresis; N/D si faltan datos.
3. Retirada selectiva de referencias propias desconectadas, foco, colecciones y trabajos geométricos obsoletos. No se borra DOM conectado, caché web, datos del sitio o búfer multimedia. No hay GC forzado.
4. Cadencia adaptativa: retroceso de 2 a 15 min cuando no hay referencias prescindibles. Si hay presión sostenida, busca en porciones de trabajo acotadas sin barrer todo el DOM.
5. Guarda de vídeo: sin pausa/búsqueda/transición/errores; readyState 4, velocidad 1, reserva futura de al menos 12 s y reproductor en estado seguro. No reinicios ni cambios de calidad por RAM Control. Observación en motores no verificables.
6. Prioridad de mando, actividad geométrica y contexto. No añade observador geométrico. Puede actuar en catálogo cuando no existe vídeo y el contexto está estable.
7. Guarda compartida con Buffer Control: evita actuar durante calibración, espera o cambio reciente de política; no cambia los límites de Buffer Control por sí mismo.
8. Presupuesto de porciones de trabajo aproximado 1,5 ms; si la ejecución supera 8 ms o devuelve resultado inválido, protege volviendo a observación. No es un plazo de tiempo real garantizado.
9. Modos desactivado, observación (predeterminado), automático y manual protegidos, intervalo de 60/120/180/240 s, umbral de crecimiento JS de fábrica 24 MiB y RAM disponible 15%, ajustables. No son límites absolutos de RAM.
10. Ajustes y calibración estable guardados localmente en espacio de nombres propio. Confirma estabilidad tras 10 muestras sanas; preserva ajustes de R1 por separado. Sin persistencia válida, solo observación.
11. Fallo de limpieza devuelve a observación y guarda la incidencia; datos obsoletos o ausencia de permisos no bloquean la sesión.
12. Diagnóstico con 24 barras de heap e historial circular de 120 muestras (5760 bytes), sin repintar el gráfico cerrado ni añadir temporizador periódico de limpieza.

## Errores encontrados y resueltos
- La instrumentación inicial excedía el límite del script principal; se separó y compactó el módulo, preservando reglas CSS y funciones. Prueba de 8 configuraciones con prefijo: 98.238 de 98.304 unidades UTF-16 (margen 66). Equivalencia CSS en ambos motores. Este margen estrecho es una restricción para futuras ampliaciones: mantener código nuevo fuera del script principal.
- El identificador de un temporizador geométrico ya concluido bloqueaba la limpieza. Se sustituyó por comprobación de trabajo efectivamente pendiente; prueba con 15 referencias retiradas y elemento conectado conservado.
- Se ajustaron pruebas antiguas que asumían el espacio de nombres de R1, y prueba de layout que apuntaba por error a la página de búfer. La prueba corregida verifica aislamiento real y página RAM. No se desactivaron aserciones de protección.

## Resultados de estrés y regresión
- Chromium 79 y Chromium moderno: 6, 12 y 24 h simuladas con HLS.js 1.5.20 real y reloj/rangos de medios simulados. Política original de búfer futuro 30 s, anterior 180 s; sin órdenes extra de play/seek, sin excepciones, historial 120, dos temporizadores compartidos. Frente a presión simulada continua sin referencias obsoletas, 98 intentos acotados en 24 h, ninguno retira elementos válidos. Máximo de limpieza en prueba larga: 0,16 ms (79), 0,30 ms (moderno).
- 12 h película y 6 h serie, HLS nativo probable modelado, 3840×2160: sin manipulación de fuente o de búfer nativo. **No son una reproducción nativa real de LG.**
- 21 escenarios de 6 h de calibración Buffer Control; 100 cambios de fuente y pruebas de cambios intensivos, hambre de datos, recuperación, pausa, búsqueda, errores, transiciones y perfiles.
- 150 ciclos de abrir/cerrar RAM Control (75 por motor); se verifica foco, mando, persistencia, desactivación y restauración. Layout 720, 1080, 2160, siete controles navegables y pie no solapado, en ambos motores.
- Inyección de referencias obsoletas en código real: se retiraron 15 entradas propias en 0,24 ms; la referencia conectada permanece. No implica medición de bytes físicos recuperados.
- Servicio Node 8: 44 comprobaciones existentes, cinco de telemetría y 10 de ciclo de vida; sesiones independientes, sin acceso cruzado al servicio, rechazo de muestras malformadas, tardías o de navegación anterior.
- Vídeo real sintético HLS.js H.264 + AAC silencioso: 84 s, 640×360, 8 fotogramas descartados; sin reinicio, fuente/rate/resolución conservados y restauración literal de configuración de búfer anterior cero.
- Vídeo real sintético MSE VP8: 90,1 s en 1080p, Chromium 79 con ralentización CPU 2×, 2253 fotogramas y 55 descartes; 23 appends y 16 eliminaciones propias del fixture (ninguna extra de RAM Control). Fuente/velocidad/resolución intactas.
- Vídeo real sintético MSE VP8 2160p: 30,03 s, 360 frames y 1 descarte; 7 appends y 3 eliminaciones del fixture; dimensiones 3840×2160 intactas. La duración es inferior al intervalo periódico de RAM Control: esta prueba verifica no interferencia inicial, no eficacia de limpieza prolongada en 4K.

## Comparativa reproducible R1 vs RAM
Chromium 79, CPU 2×, binarios extraídos de IPK, secuencia R1/RAM/RAM/R1. Fixture de navegación: 48.000 creaciones/sustituciones de tarjetas, dos horas aceleradas de muestreo y limpieza final. Media de diferencias entre builds:
- Heap JS adicional modo observación: 22.568 bytes (0,0215 MiB).
- Heap JS adicional modo automático: 29.128 bytes (0,0278 MiB).
- Heap residual adicional después de limpieza: 31.308 bytes (0,0299 MiB).
- Nodos 614 al inicio y 13 al terminar en ambas versiones. Listeners estables por ejecución: 80 R1 y 85 RAM.
- Convergencia geométrica (sondeo >=130 ms, no latencia real del mando): p95 R1 308/258 ms, RAM 194/211 ms; p99 R1 346/371 ms, RAM 206/212 ms. No se observó degradación en este escenario, no se puede atribuir causalidad a la mejora sin más repeticiones.
- Fixture reproducción HLS.js, 1 h acelerada, secuencia R1/RAM/RAM/R1: heap adicional final medio 25.828 bytes, 131 nodos en todas las ejecuciones, listeners 99/104 respectivamente. Tiempo acumulado de tarea medido no aumentó (delta medio -38,72 ms); no es un porcentaje de CPU del televisor.
- No existe aquí medición emparejada de RAM física, GPU, memoria de decodificador, CPU total o fotogramas en la LG real. Los descartes reales de los clips del laboratorio no se compararon con R1 en idéntica decodificación.

## Validación pendiente antes de publicación
En LG real: verificar disponibilidad de telemetría del servicio sin permisos adicionales; ejecutar R1 y RAM en el mismo canal/contenido y red, primero observación y después automático; registrar Resource Monitor, RSS, RAM disponible, swap, GPU, CPU P95/P99, fotogramas y eventos de espera. Pruebas reales de 6/12/24 h, película nativa larga y 4K autorizado, cambios de canal y suspensión/reinicio de TV. Si faltan métricas, permanecer en N/D; si hay regresión, mantener observación o retirar la herramienta. No se afirma que el problema histórico de congelación haya quedado resuelto, ni que RAM Control pueda vaciar RAM de terceros o del decodificador.

## Reproducción de auditoría en el espacio de trabajo
Fuentes y pruebas: `root-ram/`; registros `root-ram/logs/`. `node root-ram/compact.js && bash root-ram/build.sh` reconstruye; los hashes pueden diferir en recompilaciones por metadatos de empaquetado. Pruebas: `test-ram.js`, `test-ram-service.js`, `test-ram-browser.js`, `test-ram-native.js`, `test-ram-references.js`, `test-ram-layout.js`, `test-ram-paired.js`, `test-ram-media-paired.js`, `test-coexist.js`, `test-script-budget.js`, `test-calibration-matrix.js`, `test-switching.js` y demás regresiones. Logs de reproducción real: `actual-hls.log`, `actual-mse.log`, `actual-4k.log`. Todos los archivos `.exit` de la ejecución final contienen 0. No se modificó ninguna IPK original y no se publicó esta candidata.
