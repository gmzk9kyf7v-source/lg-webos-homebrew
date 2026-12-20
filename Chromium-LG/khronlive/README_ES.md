# Epic Live 1.5.3 (antes KhronLive)

Navegador independiente para ARM32 basado en WebOS-Chromium 1.1.26. Mismo ID `com.local.khronlive`, clave de extensión, ruta de perfil, preferencias, marcadores, bloqueador y otras extensiones. Actualizar desde Homebrew Channel sin desinstalar. Referencia: LG 55NANO866PA / webOS 6.5.3. No modifica Chromium original. Nuevo icono azul con Play; el lanzador azul existente pasa a abrir Epic Live (0.6.1). El lanzador negro se retira del catálogo sin eliminar versiones históricas.

## Correcciones 1.5.3 / 0.6.3

- HLS VOD: acepta ENDLIST en cualquier posición válida y conserva la comprobación de segmentos asociados a EXTINF, listas finalizadas sin cifrado y CORS estándar.
- Fetch: conserva URL final, tipo y redirección de respuestas HLS filtradas incluso al clonar; los errores de clonación y consumo siguen el comportamiento nativo.
- RAM: espera acotada de 1,5 s para lectura y JSON, con cancelación cuando está disponible. Antes de una recuperación excepcional verifica una muestra reciente; no añade sondeo periódico ni modifica los umbrales.
- Descarga de pestañas: comprueba de nuevo el candidato tras reservar; incluye vídeo/audio en marcos accesibles anidados. Si no puede verificar un marco, conserva la pestaña. Puede liberar menos pestañas con marcos de otro origen; no añade permisos ni accesos a su contenido.
- Ajustes: normaliza solo campos inválidos al leer, conserva preferencias válidas, serializa operaciones de usuario y compatibilidad, valida agente personalizado, confirma escritura antes de cambiar la interfaz y permite reintentar. La importación aplica exactamente el texto confirmado.
- Lanzador: ignora pulsaciones repetidas de apertura/confirmación; usa reloj monotónico para demoras y cooldown; distingue versión instalada del lanzador y versión del navegador en el catálogo, sin afirmar conocer la instalada.
- Pruebas: regresiones de los casos anteriores, clonación mediante HTTP local, fallos inyectados de almacenamiento y lectura RAM, actualización de perfil y seis simulaciones de 72 h lógicas. Pendiente reproducción y actualización física LG.
- Se mantienen IDs, clave, datos, permisos, iconos, binarios nativos, códecs y configuración de seguridad heredada. Sin desinstalar.

## Correcciones 1.5.2 / 0.6.2

- RAM: cero válido es presión crítica, no una lectura ausente. El diagnóstico usa la misma validación de frescura y coherencia que la protección de memoria.
- Directo: invalida respuestas atrasadas de pantalla completa, descarta vídeo oculto o con error y exige posición finita al confirmar recuperación.
- HLS: no confunde comas dentro de atributos entrecomillados; conserva la respuesta original si la transformación falla, si el texto no es UTF-8 válido o si la lista maestra es ambigua.
- VOD: exige segmentos asociados a EXTINF y ENDLIST final; no espera una cancelación de lector que podría quedar pendiente, respeta abortos antes/después de leer, mantiene CORS, límites y credenciales omitidas.
- Guardia: tolera kernel sin PSI; verifica de nuevo renderer antes de actuar y solo registra éxito si la señal se envió. Las copias pequeñas se sustituyen de forma atómica.
- Lanzador: versión del pie coherente, recupera foco perdido del mando sin excepción, conserva el resultado del lanzador si falla la segunda consulta del catálogo y gestiona errores de creación/cancelación XHR.
- Sin cambios al motor Chromium, claves, ID, ruta del perfil, iconos, límites de memoria ni permisos. Las copias de seguridad antiguas siguen siendo compatibles.
- Auditoría local: suites JavaScript ampliadas, pruebas del lanzador, actualización de perfil poblado y guardia shell, simulación de 72 h lógicas. La compilación ARM en CI verifica insumos fijados; reproducción y actualización física LG pendientes.

## Correcciones 1.5.1 / 0.6.1

- Limita a 1,5 s la inspección opcional de una copia de manifiesto HLS/DASH; si tarda demasiado o falla, cancela únicamente la copia y devuelve la respuesta original. Segmentos y respuestas 206 no se interceptan.
- Marca las muestras de RAM con su hora; rechaza las ausentes, futuras o de más de 20 s. No cambia la cadencia ni los umbrales de protección. Una lectura inválida al arrancar no fuerza el modo ligero automático.
- Seleccionar de nuevo un valor activo no escribe los ajustes ni cambia el perfil Directo estable.
- Reintentos HLS: valida área visible y visibilidad del reproductor; comparte la protección contra otros vídeos o audios activos. El reintento manual se cancela al ocultar o abandonar la página. Conserva CORS estándar y límites anteriores.
- Sincroniza los getters del agente de usuario con la configuración de compatibilidad; restablece los descriptores nativos al seleccionar Escritorio.
- Mide tamaños de los registros temporales durante la copia de diagnóstico existente cada cinco minutos; no trunca registros abiertos ni añade un monitor permanente.
- Lanzador: conserva el estado de apertura aceptada hasta el cambio de visibilidad, evita reinicios de cuenta atrás y muestra versiones del catálogo de ambas apps. Un único paquete de publicación, con los iconos azules intactos y permisos normales.

## Refinamiento de bajo riesgo conservado de 1.5.0

- Durante el directo saludable, el muestreo local conserva la cadencia y los criterios de progreso, fotogramas, ventana del directo y visibilidad. Las lecturas de rangos de búfer son perezosas: solo ante un posible atasco; el margen de desplazamiento solo para validar la recuperación final. No cambia la política de recuperación ni el intervalo de 10 s.
- Descarta callbacks de observación de una fuente anterior. Conserva el control de generación y la comprobación final antes de actuar.
- Protección de memoria: comprueba MemTotal/MemAvailable numéricos y coherentes antes de actuar. Una muestra ausente/inválida rompe la secuencia de presión en lugar de simular cero RAM; un cero válido se mantiene. Contadores PSI/swap inválidos o decrecientes no generan falsos positivos. No cambia umbrales, prioridades ni frecuencia de comprobación.
- Reduce escrituras: no actualiza la marca de arranque repetidamente; compara instantáneas de registros y solo guarda cambios. Copias de diagnóstico en flash limitadas a 128 KiB/400 líneas (browser.log) y 256 KiB/1500 líneas (media.log), manteniendo los registros de memoria y guardia y última sesión. No trunca archivos nativos abiertos ni modifica su registro en RAM.
- Epic Live Tools cambia nombre e icono conservando la identidad de la extensión, los ajustes y el identificador de las copias de seguridad antiguas.
- Reintento automático de VOD 1.4.0 conservado con las validaciones anteriores: después de una acción del usuario y fallo compatible, solo comprueba listas finalizadas no cifradas accesibles mediante CORS estándar, sin credenciales ni redirecciones. No solicita segmentos/llaves durante la comprobación; límite de 6 s, ocho listas y 512 KiB. No cambia permisos ni seguridad, códecs, GPU, búfer, flags, caché ni motor. La reproducción manual que funcionó en 1.3.1 sigue disponible. El automático todavía requiere validación real.
- No se añaden monitores continuos ni interfaces de medición; usar Resource Monitor en el Mac. No se instala ningún bloqueador automáticamente.

## Validación y prueba en televisión

Catorce suites JS, sintaxis JS/shell, seis escenarios de 72 h lógicas, prueba de actualización sobre perfil poblado, pruebas guardia y copias limitadas, laboratorio HLS HTTP local si FFmpeg disponible y pruebas de lanzador (incluyendo ID de destino, temporizadores, ciclo de vida, favoritos, red y errores). Se verifican los hashes del binario nativo y todos los archivos originales no sustituidos. Los porcentajes de ahorro real de CPU/RAM no se deducen de las simulaciones.

1. Actualiza Epic Live primero y luego Epic+ TV (web) azul. No desinstales.
2. Confirma los favoritos/extensiones, ajustes y pantalla completa. Abre un canal en directo y cambia de canal varias veces.
3. Prueba vídeo autorizado bajo demanda (imagen y sonido), luego vuelve al directo. Si hace falta: Epic Live Tools > Comprobar vídeo ahora > Comprobar CORS y reintentar HLS (prueba).
4. Prueba 30 minutos y una sesión de 4–5 horas. Si falla, apunta minuto y estado de memoria/congelación; usa Resource Monitor. Las simulaciones de 72 horas no equivalen a 72 horas de reproducción física.
5. Opcional: desinstala solo el lanzador negro cuando confirmes el azul. Se conserva Chromium original como alternativa y las versiones 1.5.2, 1.5.1 y 1.5.0 como respaldo.

Los nombres nativos internos de Chromium y el ID histórico pueden seguir apareciendo; no se recompila el motor. Proyecto personal no oficial, sin afiliación con servicios de streaming. El port heredado ejecuta Chromium sin sandbox; mantener sus controles CORS no equivale a seguridad completa. Evita cuentas sensibles. Los registros nativos pueden contener URLs; revisa antes de compartir.

Base y licencias: WebOS-Chromium v1.1.26 https://github.com/sarahahzub/WebOS-Chromium/tree/v1.1.26 y recursos de localización Debian Snapshot Chromium 151.0.7922.108-2, con hash exacto de 1.0.0. Avisos y licencias en la IPK. El flujo verifica hashes de los insumos y los binarios no modificados.
