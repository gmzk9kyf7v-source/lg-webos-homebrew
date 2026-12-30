# Epic+LG 0.0.27 R5 — auditoría de candidata independiente

Fecha de trabajo: 30/12/2026. La R4 permanece intacta. Esta revisión conserva el ID de aplicación, versión técnica 0.0.27, almacenamiento de perfiles y núcleo de reproducción de la web. No se fuerza el motor, origen, códec, resolución, velocidad o nivel ABR.

## Doce puntos de desarrollo

1. Captura temprana de Hls y de su vinculación a vídeo.
2. Identificación de fuente HTTP directa y HLS nativo probable, no confundir disponibilidad de HLS con instancia activa.
3. Asociación MSE por creación de URL de objeto y conteo de SourceBuffers. Metadatos de máximo 24 URL en memoria, WeakMap por MediaSource; sin instrumentar appendBuffer ni registrar URL, tokens o contenido.
4. Filtro de vídeo activo y comprobación de propiedad de la fuente por el controlador HLS. Recuperación tardía de instancia léxica mediante observación temporal (20 s máx. por fuente) de evento del método trigger de referencia; se retira al detectar o suspender.
5. Verificación de versión 1.5.20, huellas de métodos Hls, bufferController y su cola de operaciones, referencias originales, MediaSource abierto, URL real y totalidad de SourceBuffers propiedad del gestor. Huellas de longitud/dos funciones de hash no criptográficas como comprobación de compatibilidad de métodos, no certificación del binario completo. Compilación distinta o desconocida: solo observación. En el modelo CommonJS se inyecta una prueba de propiedad artificial explícita; el bootstrap del navegador no la expone.
6. Adaptador de control únicamente HLS compatible y fuente verificada. MSE ajeno, blob desconocido, HLS nativo y otros motores no se modifican. No se añade motor o biblioteca.
7. Calibración preventiva y rampa si el exceso a retirar es >300s o >96 MiB estimados. Paso acotado por duración, periodo, bitrate y margen de segmento; no profundiza sin evidencia de evicción. Si la rampa no progresa, restaura configuración. Si la tasa es alta y no hay margen, una nueva asociación queda en observación; una política previa conserva el límite posterior y permite retirar un aumento anterior del mínimo futuro. No se garantiza cantidad exacta de bytes o duración que HLS retire.
8. Comprobación de pertenencia de todas las pistas/búferes de audio/vídeo y método/cola; cambio de propiedad invalida control. Se usa la cola original; nunca se llama directamente a remove, abort, seek o recarga desde este módulo.
9. Separación objetivo, límite aplicado y efecto constatado por intervalos de rangos; inicio/fin, reserva futura continua, memoria estimada y estados explícitos. Dos muestras consecutivas de contadores disponibles sin avance protegen la configuración; no se atribuye fallo a una única muestra.
10. Calibración anticipada preserva perfiles R4, reserva mínima según tipo/segmento, estimación conservadora de bitrate y margen; perfiles automáticos/manuales persisten. No se fuerza la calidad adaptativa ni reduce deliberadamente reserva futura original.
11. Gráficas independientes del anterior y futuro, escala dinámica, color neutro cuando no hay control. Texto de contenido real diferente al perfil editable. Actualización solo si panel está abierto y nuevas muestras, reutiliza mismo temporizador UI. Corregido fallo detectado durante prueba del render (segunda gráfica no inicializada, impedía añadir pie); repetición 720p/1080p/2160p, Chromium 79 y moderno, 9 controles navegables, pie separado y sin excepciones.
12. Restauración independiente de campos propios, latched rollback, conservación de calibración estable, desactivación de hooks y temporizador, mantenimiento de prioridad del reproductor. Verificación del paquete y pruebas físicas pendientes.

## Pruebas sobre scripts extraídos de la IPK definitiva

- 10 casos específicos de motor (HLS nativo simulado, MSE sin dueño, HLS verificado, compilación alterada, descubrimiento tardío, 86 min acumulados con rampa, sin evicción, cambio fuente, 1000 generaciones MSE, volumen alto 4K), 18 pruebas de control, auditorías de bordes y calibración anteriores.
- 21 escenarios de 6 horas virtuales, 2–35 Mbps (126 h); 24 h directo, 12 h película y 6 h serie (42 h); adicional 24 h con acumulación inicial de 5169,8s, 90 min motor nativo modelado y 6h virtuales en cada navegador (12h): 205,5 horas virtuales sumadas. 250 cambios intensivos de fuente. No son horas reales de reproducción LG.
- La nueva política de volumen impide aplicar a 320s ya acumulados a 35 Mbps una purga inicial masiva. En transición súbita de bitrate preserva el límite anterior si no hay margen. Los casos antiguos de calibración temprana se probaron desde inicio de vídeo y se añadieron casos tardíos; las pruebas de memoria conservadora constatan que el caudal alto solo se libera tras avance real del rango, incluso si la evicción corresponde al motor original.
- Prueba real HLS directo sintético 480×270: 112,882 s con verificación de 11 operaciones de limpieza HLS, inicio del rango 22 s, 39,118 s futuros, nivel, velocidad y fuente sin cambio; sin excepciones JS ni errores multimedia fatales. Se detiene el suministro local y se restaura configuración Infinity, preserva fallback; recuperación, cierre de página y reinicio del proceso con el mismo perfil. Hubo descartes de cuadros del host, no una prueba de ausencia absoluta de tirones en TV.
- Prueba real HLS VOD sintético H.264 + AAC silencioso 640×360: ~84 s, SourceBuffer audiovideo, nivel y dimensiones constantes, fuente y velocidad inalteradas; política 0→600→0, 12 descartes de cuadros del host, sin JS/fatal. La pista silenciosa verifica procesamiento y conservación de pista, no calidad audible.
- Pruebas de mando real en Chromium 79 y moderno de tiempo virtual, 9 opciones sin solaparse en 720p/1080p/2160p, persistencia de ajustes y protección de reproducción. Suites de secciones, observador, transición, diagnóstico y supervisor nativo ejecutadas en fase previa de la misma R5; compatibilidad geométrica R4 no alterada salvo etiqueta R5.
- Dos copias de scripts app/servicio idénticas. Presupuesto de núcleo incluyendo prefijo 91160 unidades UTF-16 (margen 7144 de 98304); script independiente del búfer dentro de su presupuesto. Se conserva versión técnica para instalar encima y recuperar preferencias. Homebrew puede no mostrar botón de actualización con la misma versión.

## Paquete

- IPK: 157530 bytes (153,84 KiB); R4: 151310 bytes. Diferencia 6220 bytes (+4,11%).
- SHA-256 R5: `b7b24265e12264edadf6238a1faf1c6d1018964cbd77b439da1606c1a9ea9f52`.
- SHA-256 R4: `11c82125e79ae27061b3ee0d0e126244c4912b828eb10191669c11b13a3e7525`.
- Script de compatibilidad: `2313e3d7aa2400f9e08adde11c0adf6333ab49e3c08c8f9b92a38cdfddc350d6`.
- Script del búfer: `8e6df48a6563863d20902f39728e22b7fa77826af779850a3e80d25a342aa64a`.

## Límites

No se ha controlado el televisor del usuario ni la sesión autenticada de Epic. El HTML previamente capturado muestra rutas nativa y HLS.js; el diagnóstico R5 permitirá determinar la ruta realmente activa en el LG. No hay API pública comprobada de eliminación selectiva del reproductor HLS nativo, y la R5 no borra el búfer cuando ese motor es probable. Tampoco se garantiza disponibilidad, memoria RAM/SWAP del televisor, latencia o temperatura; la condición de bloqueo a las dos horas todavía requiere comparación física con laboratorio y otras versiones. La prueba de 4K es modelada, no decodificación 4K física. Candidata de validación, no certificación de estabilidad 6–24h en el hardware.

## Comparación final de latencia y prueba MSE adicional

- MSE real genérico: 60,082 s de vídeo sintético VP8 1920×1080 en Chromium 79 con CPU ralentizada 2×; 1501 fotogramas, 13 descartes, 17 appends y 10 retiradas realizadas por el gestor original, sin retiradas adicionales de Epic Buffer Control. Fuente, velocidad y resolución intactas; cero errores. No es reproducción 4K ni decodificación del LG.
- Comparación consecutiva de R4 y R5 definitiva en Chromium 79, CPU ralentizada 2×, 110 acciones normales y 420 bajo estrés por versión (530 cada una): cero fallos de mando y cero excepciones JS en ambas. Latencia acción normal p95 67,6→62,2 ms; estrés p50 46,5→44,4 ms; p95 88,0→69,6 ms; p99 133,6→129,7 ms; máximo 237→248,7 ms. Latencia al siguiente frame bajo estrés p95 99,1→88,2 ms, p99 153→179,3 ms, máximo 456,6→294,7 ms. Tareas largas 30→22; máximo 402,9→230,4 ms. Nodos 1482→1482 y listeners 91→91 en ambas ejecuciones tras GC; heap R4 2313912→2446752 bytes y R5 2339112→2465008 bytes. No son mediciones de RAM, GPU o SWAP del televisor.
- La primera ejecución R5, anterior a la protección final de volumen, también fue funcionalmente correcta, pero p95 estrés 90,7 ms, p99 122,4 ms y máximo 254,9 ms; 40 tareas largas. La diferencia entre rondas confirma variabilidad. La R5 definitiva presenta mejores valores habituales en esta pareja, pero no se certifica una reducción universal de picos ni ausencia de regresión de latencia física.
- Las 14 suites finales con ficheros de salida y ambas rondas de la pareja terminan con código 0. Se publica como candidata de validación porque el usuario solicitó publicación; queda pendiente confirmar el motor real y la estabilidad, calidad y latencia sostenidas en el LG.
