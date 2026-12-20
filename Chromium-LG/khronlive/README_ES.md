# KhronLive 1.4.0 — recuperación HLS automática bajo demanda

Actualización de 1.3.1 para ARM32, mismo identificador `com.local.khronlive`, misma base nativa WebOS-Chromium 1.1.26 (Chromium 151.0.7922.108). Modelo de referencia LG 55NANO866PA / webOS 6.5.3. Actualizar desde Homebrew Channel sin desinstalar. No modifica Chromium original ni los lanzadores Epic+.

## Qué se ha confirmado y qué cambia

El usuario confirmó en su LG que la comprobación manual de 1.3.1 consiguió iniciar una película que antes no arrancaba, con imagen y sonido. No es una validación de todo el catálogo. En 1.4.0 se conserva exactamente la comprobación CORS autorizada y se automatiza el inicio tras una interacción real con el reproductor y un error compatible, sin cambiar el motor nativo.

- Activado por defecto: **Recuperación automática bajo demanda**, ajuste independiente del perfil de directo, visible en TV Tools y desactivable. También respeta la desactivación de ajustes de vídeo para una web.
- El procedimiento escucha eventos de interacción y error en el documento principal. No explora la página en cada fotograma, no realiza consultas periódicas, no precarga ni verifica listas durante una reproducción correcta. Tras una interacción del usuario, un fallo HLS compatible en un vídeo visible puede iniciar una comprobación acotada.
- Se verifica la lista HLS finalizada y sin cifrado como en 1.3.1: máximo ocho listas de 128 KiB cada una, 512 KiB en total y 6 segundos; sin credenciales, redirecciones, claves ni solicitudes de segmentos en el comprobador. Se respetan las autorizaciones y la política CORS normal de la página. Las listas maestras sencillas requieren validar todas las variantes y pistas del mismo origen que la lista maestra.
- Solo si la comprobación concluye correctamente, no hay otro vídeo/audio accesible reproduciéndose y la fuente sigue siendo la misma, se inicia un único reintento con CORS anónimo en el elemento existente y se llama a Play. La política normal de reproducción automática puede exigir otra pulsación de Play. No se silencian vídeos ni se modifica esa política.
- Si se detecta cambio de fuente, el ajuste CORS introducido por KhronLive se restaura mediante observación exclusiva del elemento modificado. No recarga el siguiente vídeo ni sobrescribe un atributo que la propia web cambie. La reutilización de reproductores y las transiciones reales a directo requieren prueba en la LG.
- Se limita a un intento por interacción, con un máximo de tres comprobaciones automáticas en 60 s por documento y sin repetir la misma fuente en esa ventana. Se cancela cuando la pestaña se oculta, cambia la interacción del usuario, se inicia otra reproducción o se desactiva el ajuste. Los vídeos que ya funcionan no se tocan. Un directo fallido cuya naturaleza todavía sea desconocida puede originar una lectura acotada; se rechaza al no poder confirmar contenido finalizado, sin recargarlo.
- Automático en el documento principal; los vídeos dentro de marcos pueden necesitar la comprobación manual. Se mantiene **Comprobar vídeo ahora** y **Comprobar CORS y reintentar HLS (prueba)** como respaldo, sin compartir direcciones ni tokens. El diagnóstico manual informa si el automático comprueba, inicia Play, necesita otra pulsación o rechaza el reintento.
- Conserva las optimizaciones de 1.2.0–1.3.1: sin historial ni telemetría periódica, escrituras de hardware solo si hay cambios y descarte sin diagnóstico de vídeo. Sin nuevos permisos, sin cambios de RAM/swap, GPU, decodificación por hardware, búfer, frecuencia de recuperación del directo, caché ni política nativa de red. No instala bloqueadores ni borra perfiles.

## Cómo probarlo

1. Actualiza sin desinstalar. Abre un vídeo a demanda autorizado e intenta reproducirlo como siempre.
2. Si se produce el fallo compatible, espera la comprobación automática (hasta 6 s). Si se inicia la carga pero no Play, pulsa Play una vez en el reproductor.
3. Si no funciona, abre **TV Tools → Comprobar vídeo ahora** y, si el diagnóstico lo ofrece, usa **Comprobar CORS y reintentar HLS (prueba)**. Si el mecanismo ya reintentó la fuente y el vídeo no funciona, recarga la página para volver al estado original.
4. Prueba varias películas, un episodio y después vuelve a un canal en directo en la misma sesión. Comprueba reproducción continua durante varias horas. El ajuste automático puede desactivarse desde la sección Automatización de TV Tools sin cambiar la recuperación del directo.

Las listas que requieren credenciales, redirecciones, otros orígenes para las listas hijas o estructuras no reconocidas quedan fuera de esta prueba. No se garantiza la compatibilidad con todos los servicios. El motor y el servidor siguen decidiendo si se admiten los recursos. El port heredado ejecuta Chromium sin sandbox: conservar CORS y otras comprobaciones disponibles no equivale a seguridad completa; evita cuentas sensibles.

## Validación reproducible

Doce suites JS, sintaxis JS y shell, prueba Python de actualización con perfil poblado; seis escenarios de 72 h lógicas (incluidos RAM medida, swap lleno, presión, memoria inválida y red). En escenario estable siguen siendo 8.641 comprobaciones de protección y una sola escritura lógica de sesión al inicio; ningún descarte de pestaña activa. Pruebas nuevas: automatización tras interacción confiable y error previo a los metadatos, ausencia de tráfico/escaneo en reproducción directa sana, rechazo de listas inaccesibles, directos/cifrados, bloqueo si hay otra reproducción, restauración de CORS al reutilizar fuente, cancelación, límite, modo desactivado, marcos, rechazo de Play automático y respaldo manual. El laboratorio `tests/hls-origin-lab.py` (solo en el repositorio) comprueba generación H.264/AAC y respuestas HTTP reales de loopback, rangos y CORS. Las pruebas JS simulan el navegador y no son pruebas físicas de la LG. La prueba exitosa del usuario fue de 1.3.1 manual; la automatización 1.4.0 y sus transiciones al directo aún necesitan validación en el televisor.

## Actualización

Id, clave de extensión, ruta de perfil, preferencias, marcadores, bloqueador y demás extensiones se mantienen. La prueba de actualización sobre un perfil poblado preserva esos datos. Conservar 1.3.1 y 1.0.0 como referencias. No borrar el perfil para diagnosticar. Los registros nativos preexistentes pueden contener URLs y deben revisarse antes de compartirlos.

Base y licencias: WebOS-Chromium v1.1.26 https://github.com/sarahahzub/WebOS-Chromium/tree/v1.1.26 y recursos de localización de Debian Snapshot Chromium 151.0.7922.108-2, con hash exacto de 1.0.0. Avisos y licencias en la IPK. El flujo verifica hashes de los insumos y los binarios no modificados.
