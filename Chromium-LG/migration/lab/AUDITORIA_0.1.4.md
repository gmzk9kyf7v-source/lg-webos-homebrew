# Epic Live LAB 0.1.4 — quinta fase de migración (21/12/2026)

**GO para continuar en LAB; NO-GO para promoción estable.**
Base experimental: 23c2597e5ce37ffb7cd5fe9bd3c20ab9964a1ba5.
Motor ARM WebOS-Chromium 1.1.38 exacto fijado por SHA-256. No se
recompila ni se sustituye el motor; no se modifican Epic Live 1.5.5,
Launcher 0.6.4, Homebrew, rama HLS/CORS o releases. IDs LAB independientes.
Ambos IPK LAB 0.1.4; TV Tools LAB 3.9.9.

## Hallazgos corregidos
1. El watcher previo ante un fallo de NDL antiguo actualizaba hw.json
   pero el worker normalmente no lo releía hasta reiniciarse. Además
   abandonaba después del primer intento de publicación aun si fallaba.
   Se conserva el watcher existente (5 s), se publica un marcador
   simple en RAM de este arranque y se reintenta hw.json solo si falla.
   El JSON de memoria existente añade decoderFailed sin un timer nuevo.
   El worker observa una muestra fresca (0–20 s de antigüedad) con
   boolean true explícito, solo cuando se confirmó hardware H.264
   antiguo y el launcher solicitó vigilancia. No interpreta fechas
   futuras, muestras obsoletas, valores de cadena o señal en NDL nuevo.
   El worker antiguo comprueba una vez heartbeat al iniciar (incluso
   si hw.json se quedó sin actualizar); durante el uso se reutilizan
   las muestras de RAM y en configuración sin protección/recovery
   se consulta solo mientras vigila el NDL antiguo, en la alarma
   ya existente de 30 s. Se detiene la vigilancia al detectar fallo.
   No hay recarga, seek ni cambio forzado de vídeo. Conserva Lite,
   memoria de arranque, perfil y modo adaptativo; solicita límites
   conservadores de hardware/codec, sin prometer que reconstruya una
   sesión física de descodificación. NDL nuevo no añade consulta.
2. Una lectura de storage.local podía impedir actualizar la capacidad.
   Se acota lectura a 1.5 s y se serializan escrituras por grupo de
   capacidad (una en curso más último objetivo), sin bloquear la cola
   de memoria. Una respuesta antigua no puede ganar sobre un objetivo
   más conservador dentro del mismo worker: tras asentarse se aplica
   el último. Rechazos reintentan en alarma normal, no en bucle.
   No se puede cancelar una escritura local nativa pendiente, ni
   garantizar que el port preserve su orden si el worker muere.
   El diagnóstico manual muestra capacidad y estado sin confirmar.
3. Los grep originales del inicio aceptaban subcadenas (ej. comentario
   guard=off, valor js=fuller) y consultaban el archivo varias veces:
   un texto ambiguo podía desactivar una protección. Se lee una única
   instantánea de máximo 255 bytes en RAM, se comprueba longitud,
   rechazan NUL/conflictos y se interpretan valores exactos. Las
   opciones shell guard/mempressure/webgpu/omnibox/js/language se
   congelan en ese arranque. El parser binario de cnrun ya leyó el
   archivo y no ha sido modificado; no modificar media.opts en marcha.
4. Preparador de experimentos en ajustes: una alternativa base y 12
   experimentos exclusivos; salida 0/1 línea de texto acotada,
   no contiene bypass del guard ni mempressure=off. No modifica
   preferencias, no invoca native messaging, no solicita otros
   permisos ni escribe automáticamente en la ruta nativa. El
   usuario puede preparar el archivo, respaldar el anterior y
   transferirlo con su herramienta existente a
   /tmp/com.local.khronlive.lab/media.opts con LAB cerrado.
   La aplicación directa desde interfaz queda pendiente; no se
   ha comprobado descarga/visualización real del LG.
5. Se conserva identidad/clave/permisos, todos los scripts de
   reproducción page/bridge/auto-vod/vod-retry/live-policy/view/memory,
   política HLS/CORS, buffers, flags GPU, límites de memoria y
   protección de pestañas. El cambio específico de señal NDL solo
   aplica la política conservadora que ya existía. No activación
   nueva de 0080, storage, navtrim, caché, HDR, Dolby por defecto.

## Evidencia
- Inyección de NDL antiguo fallido, marcador válido, caduco,
  futuro y malformado; relectura en arranque del worker, sin
  promoción en caliente, fallo de escritura con resultado tardío
  y reintento sin solapamiento. Verificación de NDL nuevo sin lecturas
  añadidas, NDL antiguo con protecciones desactivadas y cese de
  vigilancia tras fallo; test del watcher real extraído que falla
  primera publicación, conserva marcador y reintenta, y del JSON
  real que se emite con/sin marcador.
- Pruebas contra coincidencias parciales, comentarios, opciones
  contradictorias, fichero con NUL y demasiado largo, y snapshot
  congelado. Se adaptó solo el ancla de extracción del test shell
  heredado y el metadato de versión: las aserciones de guardia,
  memoria inválida y logs se conservan.
- Preparador: 13 variantes, solo una línea admitida (o vacío de
  base); rechazo de claves falsas, valores múltiples y bypass,
  ninguna descarga de forma automática. UI y pruebas de mando
  son simulaciones JS/DOM, no pruebas en TV.
- Se preservan las regresiones anteriores de mantenimiento adaptive,
  cuarentena de descarte, inicio, permisos, HLS sintético H.264/AAC
  y HTTP Range, intercambio transaccional, launcher, tests de
  72 h de mantenimiento sintético. No hay medición real de FPS,
  RAM, CPU, GPU, HDR o Dolby ni de rendimiento del arranque.

## Qué falta y criterios de aceptación
1. Instalar los dos IPK ARM aislados en el LG; probar coexistencia,
   actualización 0.1.3→0.1.4, configuración del bloqueador,
   favorito/arranque, mando, teclado, fullscreen, cambio de apps y
   reinicio completo. Ensayar comportamiento de NDL antiguo/nuevo,
   señal hardware y momento de aplicación, almacenamiento de
   sesión real y reparación de extensión. Dimensionar latencia
   del arranque y sobrecarga del chequeo.
2. A/B contra 1.5.5, primero LAB base. Un experimento cada vez:
   maintenance, NTP/inicio, perfiles, storage, navtrim, cachetrim,
   HDR, Dolby. Probar HLS live/VOD y MP4/DASH si soportados, audio,
   subtítulos, cambios de calidad, pausa, seek, reconexión,
   vídeo activo en segundo plano, SDR→HDR→SDR. Usar material legal
   y autorizado. Mantener el modo anterior si cualquier métrica
   o reproducción empeora. No afirmar soporte de DRM.
3. Cinco arranques en frío, tres sesiones comparables, dos horas
   de directo, dos de VOD y una sesión final de ocho horas;
   medir tiempo a primer fotograma, buffering, errores, frames,
   RAM/PSS, swap, CPU/GPU/fallback. No ejecutar dos navegadores a
   la vez para medir. Confirmar que no hay reapertura automática
   del vídeo al detectar fallo.
4. Controles de aplicación gráfica directa solo si existe vía
   nativa mínima, reversible y de alcance exclusivo LAB; no
   aumentar permisos ni incorporar un host de escritura general
   solo por comodidad. NTP universal/sitios frecuentes/favicon
   se mantienen opcionales y pendientes de justificación real.
5. Seguridad del port: el sandbox y aislamiento de sitios
   reducidos heredados siguen sin solventar. Revisar viabilidad en
   webOS, no inferir seguridad de Chromium de escritorio. Fuente
   upstream Homebrew: https://repo.webosbrew.org/apps/io.github.sarahahzub.chromium/
6. La validación física constituye el bloqueo de la promoción.
   No seguir activando optimizaciones nativas únicamente con mocks.
   Solo publicar estable después de resultados comparables y
   autorización del propietario; Homebrew no se ha modificado.
