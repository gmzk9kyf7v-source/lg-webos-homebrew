# Epic Live LAB 0.1.16 — candidato de compatibilidad multimedia

Motor objetivo WebOS-Chromium 1.1.39, TV Tools 3.9.20 y lanzador 0.1.16. Diagnóstico de vídeo activo, detalles HLS de solo lectura y menor trabajo de XHR en listas multimedia. [Auditoría y límites](AUDITORIA_0.1.16.md). La publicación está condicionada a CI y no certifica reproducción HEVC en webOS antiguo ni en la LG real.

# Epic Live LAB 0.1.15 · revisión de integración

WebOS-Chromium 1.1.38, Chromium 151.0.7922.108 y Epic Live Tools 3.9.19.

- La reparación de la extensión comprueba también los iconos empaquetados. Si faltan o están dañados, verifica la copia de sustitución antes de activarla.
- El diagnóstico HLS identifica una lista recibida con UTF-8 inválido. El reintento rechaza la lista y conserva el estado del vídeo. Se mantienen los límites de lectura y la política de origen.
- La revisión automatizada cubre los dos fallos, el resto de las regresiones de LAB y las actualizaciones simuladas desde 0.1.11, 0.1.12, 0.1.13 y 0.1.14.

# Epic Live LAB 0.1.14 · candidato de integración

WebOS-Chromium 1.1.38, Epic Live Tools 3.9.18 y lanzador LAB 0.1.14. El catálogo sigue ofreciendo LAB 0.1.11. El flujo de esta rama solo genera artefactos de prueba. No instala ni publica.

- En Ajustes → Preparar un experimento LAB, la opción **Inicio de Epic en cada pestaña nueva** genera `newtab=home`. Con LAB cerrado sigue el procedimiento de [controles de prueba](#controles-de-prueba-no-son-ajustes-de-la-versión-estable). Solo actúa al crear una pestaña nativa activa y sin destino confirmado por el navegador. Si faltan datos o se detecta otra navegación, conserva el comportamiento de Chromium. Quita la opción y reinicia para volver al manifiesto clásico. `newtab=lite` sigue aligerando la página de Chromium. `startpage=lite` afecta solo al inicio sin destino ni restauración.
- La página local usa la ruta `home.html` del parche 0081 y conserva el enlace histórico. En la variante opcional se pueden consultar los sitios frecuentes y sus iconos o usar el buscador predeterminado. Cada acción requiere permiso del navegador. La consulta de sitios muestra como máximo seis orígenes HTTPS, sin rutas ni títulos. **Retirar permisos opcionales** elimina las concesiones desde la propia página. El manifiesto de serie no pide esos permisos.
- **Comprobar estado** indica el nivel de memoria y el motivo al arrancar. La selección de los experimentos nativos sigue usando `media.opts`. Se conserva el perfil de vídeo. **Recalcular el perfil automático** prepara una petición de recálculo para el próximo arranque. El identificador se consume una vez. Volver a elegir esta opción genera otro identificador.
- Los reintentos de VOD fallido verifican las declaraciones de rangos de bytes antes de autorizar una recarga. El diagnóstico diferencia listas parciales, errores HTTP observables, tipo de contenido y rangos no verificables. No obtiene segmentos ni claves.
- [Alcance de la migración y pruebas](AUDITORIA_0.1.14.md). Se conservan los respaldos independientes [0.1.3](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/tree/backup/epic-lab-0.1.3) y [0.1.13](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/tree/backup/epic-lab-0.1.13).

## Historial LAB

# Epic Live LAB 0.1.13 — contexto comprobado y diagnóstico de duración HLS

- Reintentos VOD (manual/auto) reutilizan la comprobación acotada de medias activas en Shadow DOM abierto y frames. Contexto no verificable: sin recarga, diagnóstico read-only aún independiente.
- Diagnóstico de solo lectura suma EXTINF y cuenta segmentos por lista ya leída; no descarga segmentos, no certifica reproducción y no modifica límites ni clasificación.
- TV Tools 3.9.17, motor e identidad intactos; sin cambios de calidad, buffers, flags nativos ni configuración de directo 0.1.12. Launcher solo versión.
- [Auditoría y puertas de aceptación](AUDITORIA_0.1.13.md). CI solamente; ningún cambio de release o Homebrew. Validación física y película exacta pendientes.

## Historial LAB

# Epic Live LAB 0.1.12 — memoria y estabilidad del directo

- Ajustar límite de pestañas o tiempo de descarga en Directo estable conserva el perfil y su política de recuperación, sin modificar límites de calidad. No reclasifica ajustes guardados anteriormente.
- Mantenimiento adaptativo opt-in: cambios aislados de título/icono no invalidan el snapshot; se mantienen RAM, watchdog, descarte seguro y fallback clásico. Sin activar experimentos predeterminados.
- TV Tools 3.9.16: mismos IDs, permisos, perfil, iconos y motor; nueva versión coordinada del lanzador. Scripts de medios y arranque nativo idénticos a 0.1.11.
- [Auditoría y puertas de aceptación](AUDITORIA_0.1.12.md). Compilación CI solamente; no cambio de Homebrew/azul. HLS exacto y pruebas físicas prolongadas pendientes.

## Historial LAB

# Epic Live LAB 0.1.11 — diagnóstico HLS sin recarga y medición swap

- Mitigación de la regresión observada en la película larga: auto VOD solo hasta 128 KiB por lista, diagnóstico/prueba manual hasta 256 KiB. No cambia el motor ni desbloquea CORS. La prueba manual puede recargar; el diagnóstico de solo lectura nunca lo hace.
- TV Tools LAB 3.9.15; conserva identidades, permisos, perfiles, iconos negros y motor. Lanzador con versión coordinada, sin cambio funcional.
- Medición externa v2: swap ocupada global, pswpin/out en páginas/s, PSI full si existe, analizador compatible con v1. Ninguna consulta adicional durante reproducción normal.
- [Auditoría, limitaciones y puertas de aceptación](AUDITORIA_0.1.11.md). Solo compilación CI de LAB; no publicación ni cambio de Homebrew/azul. Falta prueba en LG y diagnóstico de la película exacta.

## Historial LAB

# Epic Live LAB 0.1.10 — recuperación de películas largas

- Misma corrección acotada que Epic Live 1.5.6: 256 KiB por manifiesto VOD, 512 KiB acumulados, ocho archivos y seis segundos. Mantiene CORS y no modifica la reproducción normal.
- La fuente estable 1.5.5 permanece congelada; la preparación LAB aplica exactamente el cambio de límite. Pruebas de listas de 3/4/5 horas, 132.019 bytes, límites y retorno al directo.
- TV Tools LAB 3.9.14. Los dos paquetes LAB conservan sus IDs, perfiles, iconos negros y motor 1.1.38. El lanzador solo recibe la nueva versión coordinada; ninguna modificación de comportamiento.
- Actualización sin desinstalar. No implica certificación de ausencia de tirones en LG: falta probar la película del proveedor y medir reproducción prolongada en hardware.

## Historial LAB

# Epic Live LAB 0.1.9 — identidad negra y distribución experimental

**Experimental.** La distribución en Homebrew Channel de los dos IDs LAB independientes se autoriza expresamente para 0.1.9; nunca reemplazan las entradas estables. El código procede de la rama `epic-live-chromium-migration`; la fuente heredada de 1.5.5 permanece intacta. La release experimental exige ambos trabajos CI exitosos y el catálogo se actualiza por separado tras comprobar los IPK publicados.

- Motor ARM de WebOS-Chromium 1.1.38 exacto (SHA-256 fijado, commit
  c383f9721b2aebfa71d5aafa1aa424e7a1cd8eba). Empaquetador valida cada
  archivo nativo conservado y cada archivo de nuestra extensión.
- IPK navegador `com.local.khronlive.lab`; companion
  `com.local.epicplus.tv.lab`. Ambos 0.1.9. No cruzan perfiles,
  temporales, caché, extensiones ni datos persistentes de Epic Live.
  El bloque de traspaso entre IDs de upstream se ha retirado.
- Conserva sin modificaciones los scripts de HLS, VOD, DNR, UA por sitio, puntero, ahorro, protecciones de pestañas y diagnóstico. TV Tools LAB 3.9.13 conserva el mantenimiento adaptativo opcional y el inicio ligero; acota las esperas, conserva reservas verificadas y añade un diagnóstico manual. El lector de hardware conserva el comportamiento conservador de 0.1.1; permisos, clave, límites de vídeo, protección de reproducción y scripts HLS/VOD no cambian. No elimina ni desactiva
  globalmente CORS, aislamiento o validaciones para reproducir.
- La extensión bloqueadora, si se necesita en el portal, debe volver a
  instalarse/configurarse en el perfil LAB; no se copia automáticamente.
  No probar los dos navegadores simultáneamente al medir memoria.

## Refuerzo de 0.1.9
- Mismos logotipos de las aplicaciones azules, con fondo negro para LAB; conserva los símbolos blanco y blanco/verde. Versiones de paquete 0.1.9 para facilitar la actualización sin desinstalar. TV Tools permanece en 3.9.13: no cambia su código ni su identidad.
- Release experimental independiente, sin tocar las versiones o IPK azules; la publicación en Homebrew identifica el carácter LAB y no implica aceptación física.

## Refuerzo de 0.1.8
- Movimiento RAM→flash dentro de LAB mediante copia en un directorio reservado y publicación por renombrado. No se toca un perfil persistente existente ni se elimina el original si falla la copia. Si queda una copia interrumpida y desaparece el original en RAM, conservarla y detener el arranque para recuperación manual.
- Publicación atómica de estados de hardware, perfil adaptativo, salvapantallas y versión de la extensión, rechazando destinos no regulares y sin seguir enlaces a directorios al instalar las muestras. Ante fallo de publicación de la versión se conserva el overlay anterior.
- El companion conserva la señal de tentativa de apertura aunque expire la espera de webOS, y no reabre automáticamente al volver a primer plano. Se puede reintentar manualmente o con un relanzamiento explícito.
- [Auditoría y protocolo](AUDITORIA_0.1.8.md).

## Refuerzo de 0.1.7
- Cancela una supresión pendiente si llega una solicitud más reciente de modo automático, sin solapar mensajes nativos.
- Una corrección hacia atrás del reloj no prolonga el intervalo de reintento tras un fallo de restauración ni la tolerancia de falta de foco; se cancela la comprobación diferida al recuperar foco o volver a auto.
- Las pruebas reproducen solicitudes durante consultas de foco y estado, y fallos nativos con cambio de reloj. Sigue pendiente la validación en webOS físico, incluido el caso de mensaje nativo ya iniciado.
- [Auditoría y protocolo](AUDITORIA_0.1.7.md).

## Refuerzo de 0.1.6
- Consulta acotada de foco y estado del salvapantallas; sin supresión si el foco no se confirma. Sin solapar acciones nativas.
- CI amplía la prueba real de escritorio con CORS, HLS Fetch/XHR, HTTP Range y MSE H.264/AAC sobre dos orígenes locales controlados. La prueba no valida NDL ni el portal real.
- Medición externa opt-in (fuera de IPK): `measure-webos.sh` y `measure-summary.py`. No añade carga al uso ordinario; debe medirse y considerarse la sobrecarga mientras se ejecuta. RAM RSS no es PSS, CPU excluye cambios de procesos, GPU no inferida.
- [Auditoría y protocolo](AUDITORIA_0.1.6.md).

## Refuerzo de 0.1.5
- Ajustes y popup aceptan mensajes de su propia página de extensión, incluida una pestaña de nivel superior identificada por Chromium. No se admiten páginas ordinarias, otras páginas de la extensión, orígenes diferentes ni subframes. La misma validación se reutiliza para estado y accesos rápidos.
- Ajustes vuelve a leer las capacidades al cambiar hardware, H.264 o memoria; las respuestas antiguas se descartan y no pisan preferencias nuevas. No añade timer periódico.
- CI añade un trabajo independiente de integración desktop con Playwright fijado, extensión real, perfil temporal, vídeo VP8 local y red de páginas restringida. No es Chromium ARM 1.1.38, ni una prueba NDL, CORS del portal, HDR, Dolby o rendimiento de TV. La evidencia de ejecución se registra en Actions; no declarar aprobada sin resultado exitoso.
- [Auditoría y protocolo de aceptación](AUDITORIA_0.1.5.md).

## Controles de prueba (no son ajustes de la versión estable)

En Developer Mode, con LAB cerrado, antes de iniciar LAB, escribir las opciones deseadas
como líneas exactas de `/tmp/com.local.khronlive.lab/media.opts` y
reiniciar LAB. Sin opciones se conserva la política de 1.5.5; el
motor nativo distinto requiere validar reproducción de nuevo.
La carpeta temporal puede perderse tras reinicio. No tocar las rutas de producción. Las opciones LAB se leen una vez; el archivo debe tener como máximo 255 bytes y no contener valores contradictorios. Las opciones de diagnóstico preexistentes en media.opts se conservan; el archivo browser.flags temporal y los argumentos CLI arbitrarios ya no se reenvían para impedir que redirijan el perfil. Se acepta el target HTTP(S) y fullscreen del lanzador.

| Opción | Por defecto | Experimento |
|---|---|---|
| memprofile=legacy/auto/full/medium/saver | legacy (Lite antiguo) | Auto empieza por RAM total válida (1700/1000 MiB); baja un nivel tras dos arranques con RAM insuficiente, sin contar reintento de cnrun. Reinicia cálculo al volver desde perfil manual/legacy o cambiar RAM total; si falla persistencia se usa legacy. Medium y Saver aligeran componentes NTP; Saver activa Lite solo si no existe una selección explícita. Los perfiles no alteran límites de vídeo ni buffers. |
| memreset=32 caracteres hexadecimales | sin reset | Cambiar ID reinicia decisión Auto, consumo atómico. |
| storage=separate/in-process | separate | Almacenamiento en proceso del navegador; medir bloqueo del hilo IO y persistencia. |
| navtrim=off/on | off | Recuperación nativa diferida de heap al navegar; comprobar páginas con iframes y vídeo. |
| cachetrim=legacy/saver | legacy | Purga a 250 MiB; nunca anula mempressure=off; verificar ausencia de pausas. |
| hdr=off/on | no anuncio HDR | Solo HDR si NDL nuevo y la consulta de capacidades devuelve una respuesta completa y válida del mismo arranque; si tardía, incompleta, ambigua, distinta de forma reconocida o ausente, SDR. |
| dolby=off/on | no nuevos códecs Dolby anunciados | Respeta capacidades AAC/Opus existentes; opt-in AC3/EAC3 si cnrun los anuncia. No demuestra decodificación real. |
| newtab=classic/lite/home | classic | Opción lite desactiva componentes pesados de NTP nativo (por defecto en Medium/Saver); classic prevalece si se selecciona. Solo home abre el inicio en pestañas nuevas compatibles y declara permisos opcionales. |
| maintenance=classic/adaptive | classic | Reduce consultas redundantes de pestañas solo con presión normal, datos verificables, RAM ≥140 MiB, snapshot reciente e invalidación por cambios. La alarma RAM sigue a 30 s; máximo un ciclo omitido. |
| startpage=classic/lite | classic | En un arranque sin target ni restauración personalizada, abre el inicio ligero de la propia extensión. También accesible desde Todos los ajustes. No modifica la página de cada nueva pestaña, Chrome URL overrides ni Preferences. |

No habilitamos el filtro de alarma 0080: el JSON rico de Epic puede
superar 128 bytes, una muestra obsoleta puede bloquear el despertar, y
la histéresis 100/120 de Epic necesita ejecutar recuperación aunque la
RAM haya vuelto a valores normales. Se conserva la alarma de 30 s y las comprobaciones conservadoras. El adaptador LAB opcional evita como máximo una consulta redundante, manteniendo la muestra RAM y las protecciones. Desde 0.1.14 se ofrece la página de nueva pestaña como variante opcional. Se conserva la aplicación manual de los perfiles nativos.

## Refuerzo de 0.1.4

- NDL antiguo: la señal nativa `hw.state=bad` se refleja en un marcador
  de RAM del arranque actual y en el heartbeat existente de 5 s. Se
  vuelve a intentar publicar hw.json si falla la escritura. El worker
  observa una señal fresca de ese heartbeat en su arranque y en las
  muestras habituales; conserva Lite, memoria de arranque y mantenimiento,
  desautoriza el modo hardware y mantiene H.264 conservador. No hay
  promoción dinámica ni recarga del vídeo. Solo el NDL antiguo confirmado
  añade una lectura de RAM al arranque; con mantenimiento desactivado,
  observa en la alarma existente de 30 s hasta detectar la señal. NDL
  nuevo no añade consultas ni temporizadores.
- Cambios de capacidad local serializados: una escritura real pendiente
  y el último objetivo. Las lecturas se acotan, la escritura no se
  cancela a ciegas; el mantenimiento no espera por ella. Si se rechaza,
  se reintenta en la alarma normal. El diagnóstico manual diferencia
  fallo, capacidad anunciada y escritura no confirmada. Si el almacenamiento
  no responde, no se puede prometer que las páginas vean el nuevo estado.
- Los controles shell heredados (guard, mempressure, webgpu, omnibox,
  js, language) se extraen una vez de una instantánea en RAM, con
  coincidencia de línea/valor exactos. Rechaza NUL, >255 bytes y
  valores contradictorios; comentarios o subcadenas ya no desactivan
  por accidente la protección. El parser nativo cnrun no se recompila;
  escribir media.opts solo con LAB cerrado.
- Todos los ajustes → Preparar un experimento LAB: genera un archivo
  de texto con una opción, más el identificador de recálculo si se solicita, sin acceso nativo al
  sistema de archivos ni activación automática. Permite elegir base
  y 14 variantes (memoria, inicio, mantenimiento, NTP, almacenamiento,
  navtrim, caché, HDR, Dolby), no combina cambios ni incluye el bypass
  del guard. El usuario debe conservar copia de media.opts previo,
  transferir al tmp de LAB con su herramienta de desarrollo, reiniciar
  y restaurar la copia para revertir. No se verificó la descarga ni
  la interfaz física en webOS.

## Refuerzo de 0.1.3
- Las mutaciones de almacenamiento de sesión o descarga de pestañas tienen
  un plazo de respuesta de 5 s; el plazo no cancela la API. Su puerta permanece
  ocupada hasta el resultado real y no se autoriza otra mutación mientras
  tanto. La alarma sigue muestreando RAM; no se promete publicar una muestra
  en storage mientras esté bloqueada la escritura.
- Antes de descargar una pestaña se guarda una reserva confirmada en
  `chrome.storage.session`, junto con el cooldown existente. La reserva se
  limpia solo después de comprobar el resultado, incluso si se rechazó
  sin quedar pendiente. Ante timeout o error de limpieza, queda en cuarentena
  hasta cerrar completamente LAB y abrirlo de nuevo; no basta con reiniciar
  el worker. No borra pestañas, ajustes ni credenciales. Storage.session es
  memoria de sesión del navegador, no escritura persistente en flash.
- Las recuperaciones consecutivas se limitan a una petición en curso; las
  restantes responden negativamente sin acumularse o actuar después.
  Pantalla completa acota las consultas bloqueadas.
- Todos los ajustes → Estado del mantenimiento LAB → Comprobar estado:
  muestra el modo efectivo, estado de reserva y esperas agotadas. Solo se
  consulta al pulsar; no registra historial ni envía datos.
- Se cotejan todos los JS, HTML y CSS empaquetados al arrancar. Si la
  copia instalada se ha deteriorado, se usa el intercambio ya auditado,
  previa verificación completa del nuevo staging. Si falla, no se carga
  código inconsistente ni se toca el perfil. El inicio añade una comprobación
  de lectura del código (~292 KiB de tamaño asignado localmente; tiempo en
  TV pendiente).
- Accesos locales: tiempo de respuesta acotado, bloqueo de escrituras
  simultáneas, máximo cuatro solicitudes pendientes, confirmación honesta
  ante resultado tardío. No se envían URI ambiguas al buscador. El
  bloqueo de accesos es por worker; la atomicidad frente a muerte forzada
  del worker con escritura local pendiente requiere prueba real.

## Refuerzo heredado de 0.1.1

La extensión se verifica tras la copia (marcador de paquete, manifiesto, worker, scripts y capacidad de escritura); si falla se detiene LAB con diagnóstico, sin tocar el perfil anterior. Se comprueba el enlace de RAM y se escribe hw.json de forma atómica; la pérdida del decoder conserva el estado Lite. La lectura del worker tiene deadline de 1.5 s y no autoriza hardware con datos ausentes, ambiguos o vencidos por timeout. Esto puede limitar temporalmente un inicio a un perfil conservador si el hardware no se confirma.

Consulta [AUDITORIA_0.1.1.md](AUDITORIA_0.1.1.md) y [AUDITORIA_0.1.2.md](AUDITORIA_0.1.2.md) y [AUDITORIA_0.1.3.md](AUDITORIA_0.1.3.md) y [AUDITORIA_0.1.4.md](AUDITORIA_0.1.4.md) para hallazgos, novedades, riesgos restantes y criterios de aceptación.

## Criterios de validación

El CI ejecuta las 18 suites JS de regresión, pruebas de shell,
fallos de intercambio de extensión; HLS sintético (verificado localmente, repetido en CI cuando FFmpeg está disponible) con segmentos
y respuesta HTTP Range, control de Dolby/HDR, muestras RAM
inválidas, reset y reintento, launcher aislado; empaqueta solo si
pasan. Validar in situ webOS y NDL antes de activar cualquier novedad:
control 1.5.6 vs LAB con mismos streams legales, mismas condiciones y
mando; directamente HLS en vivo, VOD HLS/DASH/MP4, seeking, pausa,
reanudación, cambios de calidad, AAC/AC3/EAC3, SDR/HDR/SDR, retorno
de suspensión, 2 h continuas de directo/VOD, cierre/arranque en frío,
3 pestañas y reproducción en segundo plano. Medir RAM disponible y
RSS, CPU, GPU/fallback, fotogramas perdidos, buffering y errores,
tiempo de carga y navegación, con recolección externa. Activar cada
opción por separado, no simultáneamente. No considerar aceptada
ninguna mejora si perjudica reproducción; volver a baseline LAB
quitando sus líneas y reiniciando; para volver a producción abrir
Epic Live 1.5.6 / Launcher 0.6.4 sin desinstalar nada.
