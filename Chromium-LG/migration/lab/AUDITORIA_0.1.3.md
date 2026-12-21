# Epic Live LAB 0.1.3 — cuarta fase de migración (21/12/2026)

**GO para continuar en LAB; NO-GO para promoción estable.** Sin cambios
en Epic Live 1.5.5, Launcher 0.6.4, Homebrew, rama HLS/CORS o releases.
Base 0.1.2: d62e6cb919d7c53f5e01b1aa9427838aed5654ac; motor ARM
WebOS-Chromium 1.1.38 fijado por SHA-256, sin cambios binarios. IDs LAB
independientes y versiones 0.1.3 en ambos paquetes.

## Hallazgos y cambios
1. Bloqueo global de la cola de memoria al no resolver set o discard:
   `klMutation` acota la espera del solicitante a 5 s, pero mantiene
   exclusivamente la operación hasta el resultado real. Ninguna respuesta
   tardía autoriza una descarga o recuperación que ya fue denegada.
   Lecturas ordinarias y muestras RAM siguen recibiendo su oportunidad
   cada 30 s; la publicación en session puede verse temporalmente impedida.
2. Una reserva volátil no sobrevivía a la sustitución del proceso interno:
   junto al cooldown se escribe `klDiscardJournal:true` en storage.session
   ANTES de invocar tabs.discard; se comprueba como lectura autoritativa
   (no fallback sucio). Marcador ausente/null es el único estado libre.
   Si el descarte responde (éxito o rechazo), se intenta limpiar; si la
   llamada o reserva agota espera, o la limpieza no se confirma, se
   mantiene el marcador mientras persista la duda. No hay recuperación
   automática a ciegas: cerrar completamente LAB y reabrirlo limpia una
   sesión de navegador. La recuperación auxiliar también se deniega
   mientras exista una reserva incierta. El guard nativo no cambia.
   La antigua protección de vídeo activo, audible, fijado, probes
   finales, cooldown y presupuesto global siguen intactos.
3. Peticiones de recuperación acumuladas podían trabajar tarde sobre
   otro estado del vídeo. Se acepta una sola petición pendiente,
   sin cola ilimitada; las repetidas reciben denegación. Lectura de
   settings y consulta de fullscreen tienen límites de espera y
   coalescencia original; una consulta tardía no modifica la decisión.
4. Se añade consulta de diagnóstico manual desde los ajustes LAB
   (remitente ID y URL de extensión exactos), sin nuevas permissions,
   intervalos, historial ni escritura. Informa modo, reserva, bloqueo
   y número de timeouts del proceso, nunca identifica tabs o URLs.
5. Se verifica la copia de todos los archivos de código/UI en cada arranque
   y el staging ANTES del intercambio. Si la versión coincide pero hay
   corrupción, se recopia usando el intercambio transaccional anterior;
   conserva perfil, favoritos, bloqueo y extensiones ajenas. Ante fallo
   de copia / integridad se detiene el arranque LAB; no se ejecuta una
   copia parcial. No se borra el perfil. Este chequeo añade lectura a
   cada inicio (tiempo real en TV pendiente).
6. Inicio ligero: guardado de accesos con límite de respuesta de 2 s,
   sin solapar escrituras que sigan pendientes en el worker, máximo
   cuatro solicitudes pendientes. Si llega una confirmación tardía se
   actualiza con el evento normal de storage, no se afirma que la
   escritura se canceló. Se rechazan URI ambiguas o con esquema
   no admitido antes de enviarlas a búsqueda. No hay búsqueda automática.
7. Conservación: SHA/código de page.js, bridge.js, live-policy.js,
   live-view.js, memory.js, vod-retry.js, auto-vod.js y demás contenido
   de reproducción idéntico al estable. Manifest: clave, host
   permissions y permisos idénticos; solo versión y worker nuevo.
   No se activa la alarma nativa 0080 ni se cambian CORS, límites de
   vídeo, UA, renderer, GPU o buffers. Todas las novedades ópt-in
   de 0.1.2 mantienen el valor conservador por defecto.

## Evidencia y límites
- Inyección de descarte sin respuesta: las muestras RAM siguen
  avanzando, no se ejecuta otra acción, reinicio de worker conserva la
  reserva; se simula sesión limpia y recupera descarte.
- Reserva tardía, escritura normal tardía, ausencia de solapamiento,
  rechazo de 50 peticiones de recuperación concurrentes, journal
  malformado y limpieza fallida, fullscreen lento.
- Diagnóstico autorizado / remitente ajeno, sin escritura; UI simulada.
- Integridad de startup: corrupto con misma versión se recopia;
  staging corrompido antes de publicación se rechaza; marcador de
  perfil queda intacto. Pruebas heredadas del swap (copia, fallo de
  intercambio e interrupción) sobre bloque original.
- Inicio ligero: persistencia tardía y rechazo de URI ambiguas, sin
  bloquear navegación. Las pruebas son Node/DOM simulado, no una TV.
- Las pruebas de regresión incluyen seis simulaciones de 72 h de
  mantenimiento con 8641 alarmas cada una, HLS sintético H.264/AAC
  y HTTP Range, presión, recuperación, lanzamiento y copia heredada.
  No son 72 h de reproducción real ni miden CPU/GPU.
- Referencia de Chrome: storage.session conserva datos durante una
  sesión de navegador y entre ejecuciones del worker
  https://developer.chrome.com/docs/extensions/reference/api/storage .
  La semántica real del port de webOS debe probarse.
- Límites: no se puede cancelar una mutación nativa arbitraria.
  La protección conservadora puede impedir descargas y recuperación
  auxiliar durante el resto de una sesión LAB después de un fallo.
  No se garantiza persistencia/orden de las escrituras locales si se
  fuerza la terminación de worker mientras storage.local está pendiente.
  No se promete aislamiento de seguridad equivalente a Chromium de
  escritorio: se hereda no-sandbox y aislamiento reducido de sitios.

## Pendiente antes de una promoción
1. Instalar LAB ARM en el LG; validar coexistencia y actualización
   0.1.2→0.1.3, perfil del bloqueador, arranque/foco/mando/teclado,
   fullscreen, suspensión, cierre/reinicio. Medir overhead de
   integridad y comprobar que la reserva session vive entre workers y
   desaparece al cerrar completamente el navegador.
2. Ejecutar A/B individual de maintenance adaptive y de las opciones
   storage in-process, navtrim, cachetrim, perfiles y NTP ligero; medir
   RSS/PSS/RAM disponible, swap, CPU, GPU/fallback, primer fotograma,
   buffering y frames. No extrapolar métricas sintéticas.
3. Validar audio AAC/Opus/AC3/EAC3, SDR→HDR→SDR, NDL viejo/nuevo, HLS
   directo/VOD, DASH/MP4 si soportados, subs, pausa, seek, reconexión,
   fuentes legales, navegación y bloqueo en perfil aislado. Repetir
   5 arranques, 3 sesiones comparables, 2 h directos y 2 h VOD,
   8 h finales. No abrir ambas versiones al medir.
4. Controles experimentales gráficos: el diagnóstico manual ya está,
   pero los flags nativos se siguen activando mediante media.opts,
   sin ampliar el host nativo. Preparar activación gráfica y rollback
   independiente tras evaluar interfaz nativa. No sustituir NTP de
   cada pestaña ni solicitar historial/topSites sin necesidad real.
5. Revisar aislamiento/sandbox heredado y confirmar compatibilidad del
   port antes de decidir qué mejoras nativas conviene incorporar. El
   usuario debe autorizar cualquier promoción a Homebrew estable.
