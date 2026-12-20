# KhronLive 1.3.0 — directo ligero y prueba HLS autorizada

Actualización de 1.2.0 para ARM32, mismo identificador `com.local.khronlive`, misma base nativa WebOS-Chromium 1.1.26 (Chromium 151.0.7922.108). Modelo de referencia LG 55NANO866PA / webOS 6.5.3. Actualizar desde Homebrew Channel sin desinstalar. No modifica Chromium original ni los lanzadores Epic+.

## Rendimiento y estabilidad
- Se evitan escrituras de capacidades del televisor que no han cambiado al reactivarse el servicio de TV Tools; se preservan las preferencias y el comportamiento si la lectura falla.
- Una sola lectura de cada objeto TimeRanges por muestra del detector de directo, sin modificar la cadencia, las comprobaciones de avance o los límites de recuperación.
- Las comprobaciones previas al descarte de pestañas solamente consultan si existe vídeo y si está en reproducción. No calculan geometría, fotogramas, búfer ni diagnóstico HLS. Se conserva la protección activa, audible, fijada y en reproducción.
- Se conserva la eliminación de telemetría periódica e historial de 1.2.0; las mediciones de recursos se realizan externamente con webOS Resource Monitor en el Mac. Diagnóstico de vídeo y audio solo cuando se solicita.
- No se cambia el motor nativo, GPU, decodificación por hardware, búfer nativo, red, caché, frecuencia de recuperación ni umbrales de RAM/swap; tampoco se instala un bloqueador ni se borra el perfil.

## HLS a demanda: prueba experimental manual
En la LG, la prueba sintética reprodujo vídeo en mismo origen y en otro origen autorizado con CORS explícito. Fallaron el origen autorizado sin atributo CORS y los dos casos sin autorización. El error interno fue `Range requests are not allowed for cross-origin content`, seguido de error de lectura HLS y del demultiplexor. Se observó el mismo mensaje en el servicio de vídeo a demanda. Las respuestas HTTP inspeccionadas mostraron CORS y rangos permitidos en algunos recursos; esto no acredita todos los segmentos ni redirecciones ni derechos de acceso al servicio.

Se añade un único reintento experimental solicitando CORS anónimo mediante el atributo estándar del elemento de vídeo, sin cambiar su dirección o las protecciones del navegador. La respuesta del servidor y el motor siguen decidiendo si la petición se admite. No se realiza automáticamente ni durante una emisión en directo; solo ante un vídeo HLS accesible, fallido, detenido prácticamente al inicio, de duración finita, sin DRM activo y sin atributo CORS previo. No se modifica la reproducción normal. La opción no aparece si el vídeo no es accesible, no cumple las condiciones o su error no llega al diagnóstico HTML5. No se confirma todavía que resuelva todas las películas ni que el motor pueda gestionar todas las variantes HLS. El motor nativo no se ha recompilado.

1. Intenta reproducir un vídeo a demanda al que tengas acceso autorizado.
2. Si falla, abre el modo navegador y el icono TV Tools / KhronLive de la barra superior.
3. Pulsa **Comprobar vídeo ahora**. Si aparece **Reintentar HLS autorizado (prueba)**, pulsa una vez, cierra el menú y pulsa Play en el reproductor.
4. Si no funciona, recarga la página para volver al estado original. No desactives protecciones ni compartas URLs de medios, cookies o tokens.
5. Para contrastar de forma controlada, usa la prueba propia `tests/hls-origin-lab.py` que ya está en el repositorio. Repite el origen autorizado sin atributo CORS y los casos sin autorización; estos últimos deben seguir bloqueados. La prueba genera un vídeo sintético; no se ha confirmado audio en la TV (el diagnóstico manual muestra silencio, volumen y número de pistas si el navegador lo expone). El laboratorio no se incluye en la IPK.

El port heredado ejecuta Chromium sin sandbox: conservar CORS y otras comprobaciones disponibles no equivale a seguridad completa; evita cuentas sensibles. No se concede ningún permiso nuevo a TV Tools.

## Validación reproducible
Once suites JS, sintaxis JS y shell, prueba Python de actualización con perfil poblado; seis escenarios de 72 h lógicas (incluidos RAM medida, swap lleno, presión, memoria inválida y red). En escenario estable siguen siendo 8.641 comprobaciones de protección y una sola escritura lógica de sesión al inicio; ningún descarte de pestaña activa. Las pruebas nuevas verifican el reintento CORS manual y sus rechazos, la lectura única de rangos y la ausencia de nuevas escrituras de hardware cuando no cambian los valores. Son pruebas de lógica, no mediciones de CPU/RAM reales, ni una ejecución de 72 horas en una LG. Falta validar en la TV la reproducción, audio, estabilidad durante 4–5 horas y el efecto real sobre RAM, swap y CPU.

## Actualización
Id, clave de extensión, ruta de perfil, preferencias, marcadores, bloqueador y demás extensiones se mantienen. La prueba de actualización sobre un perfil poblado preserva esos datos. Conservar 1.2.0 y 1.0.0 como referencias. No borrar el perfil para diagnosticar. Los registros nativos preexistentes pueden contener URLs y deben revisarse antes de compartirlos.

Base y licencias: WebOS-Chromium v1.1.26 https://github.com/sarahahzub/WebOS-Chromium/tree/v1.1.26 y recursos de localización de Debian Snapshot Chromium 151.0.7922.108-2, con hash exacto de 1.0.0. Avisos y licencias en la IPK. El flujo verifica hashes de los insumos y los binarios no modificados.
