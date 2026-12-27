# Epic+ TV Lite · Compat Service Lab 0.0.4 — compatibilidad TV y mando
Fecha: 27 de diciembre de 2026.

**Candidato experimental. Pruebas sobre IPK empaquetado. Validación física de 0.0.4 pendiente.**
Mismo ID `com.local.epicplus.tv.lite.compatservice`; motor integrado LG, sin Chromium adicional ni root.
IPK: 61 464 bytes (60,02 KiB), SHA-256 `41019a0b2ae2ed2398efd68bf345840d3e13d669693e03454a0d533599cccb6c`.
0.0.3: 53 244 bytes (52,0 KiB), incremento 8 220 bytes. El icono y la identidad de instalación se conservan.

## Evidencia del televisor compartida por el usuario
0.0.3 arrancó, mostró catálogo, diagnóstico, identidad JS iPhone, modo standalone y almacenamiento con lectura/escritura.
No aparecían los logotipos/cajas de canales, faltaba el vídeo inicial, no funcionaban el desplazamiento vertical y la selección/retroceso en contenido, pero sí el menú inferior. Epic Live LAB mostró los logotipos, vídeo inicial y carátulas en el mismo aparato, y el usuario confirma que navega correctamente.
No se incluyen fotografías del usuario ni material de terceros en el repositorio.

## Qué se ha adaptado (código propio)
- Capa de CSS condicionada por pruebas reales de capacidades: aspect-ratio, :is(), relaciones :has() acotadas, inset y unidades de viewport dinámicas. Se traduce el estilo inline ya cargado en la página, preservando orden de reglas y sin descargar/duplicar hojas externas; se mantienen reglas nativas en motor moderno. Relaciones no previstas se dejan intactas. Observación por eventos, tamaños y cambios por lotes, límites de 600 elementos, sin escaneo permanente por fotograma. No se modifican las imágenes ni las fuentes de vídeo.
- Se localizó una consulta con :is() en el código de la página previamente capturada; en el motor de referencia 79 lanza SyntaxError. Fallback puntual de selectores para esa consulta, no se simula la API completa. Etiquetas con altura cero, ratio de canal 2:1, tarjeta de eventos y hero se reproducen con fixtures propios. 
- Mando: rueda vertical/horizontal en contenedores desplazables, arrastre de ratón en zona no interactiva, OK con puntero o foco, flechas de navegación. Conserva eventos de sitio ya consumidos, campos de autenticación y controles nativos. Se evita repetir clic en botón enfocado si el navegador o página ya lo emitieron. No se simulan gestos táctiles ni se suplantan acciones de autorización.
- Autoplay: se conserva la política del motor, no se cambia el audio, no se falsifica activación, no se modifica HLS ni se cambia el reproductor. Intento limitado solo para vídeo que ya declara autoplay, está silenciado y dispone de datos; ante NotAllowedError se permite un único reintento con acción real sobre esa pantalla. Si los códecs, política o sesión impiden el vídeo real, no se garantiza arranque automático.
- Diagnóstico azul: capacidades CSS, contadores mando, imágenes, códigos HTTP observados por fetch/XHR, errores JS por tipo, reproducción, soporte HLS.js/MSE y H264/AAC, estado/búfer/fotogramas reales. Eventos limitados, sin URLs, cuerpos, cookies, tokens, credenciales ni datos únicos de dispositivo. El texto se desplaza con flechas; Volver/Azul y Amarillo conservan funciones. El UA anterior a los scripts puede estar ya sustituido por el inspector; no se presenta como UA de hardware.
- Inspiración funcional: normalización y recuperación de WebOSExuTV, navegación y diagnóstico multimedia de Epic Live LAB. No se incorpora código, interfaz ni recursos de WebOSExuTV, no se añade el motor LAB ni sus permisos.

## Pruebas
| Suite sobre el contenido extraído | Aserciones aprobadas | Fallos |
|---|---:|---:|
| Controlador y permisos | 20 | 0 |
| Ciclo de vida Chromium 79 y Node 8.12 (Luna y ActivityManager simulados) | 8 | 0 |
| Lanzador automático, reintentos, casos de error | 38 | 0 |
| Modales, diagnóstico y sesión (4 controles del prototipo 0.0.1) | 22 | 0 |
| Flujo de sesión propio, cookies y reapertura | 12 | 0 |
| CSS, selección, imágenes, mando, 200 tarjetas dinámicas (4 controles de 0.0.3) | 31 | 0 |
| Autoplay y vídeo sintético, rechazo y reintento limitado | 8 | 0 |
| Total | 139 (131 candidato y 8 controles) | 0 |

Pruebas adicionales: CSS real de una captura previa (reproducción local, resto de tráfico bloqueado): caja de ensayo 240×120 px y selector válido, sin excepciones. En Chromium 151 CSS y selector nativos no se reemplazan. Flujo completo con servicio real del paquete, LS2 simulado, tres elementos propios, azul/Volver/amarillo, vídeo sintético WebM 480×270 a 25 fps (75 fotogramas, 0 descartados), recarga correcta. El ensayo de reproducción no usa medios gráficos, de audio ni vídeo de Epic.
 
Web real, modo de lectura: documento 200, cinco opciones visibles, CSS adaptado, identidad y modo standalone, sin excepciones JS observadas. El nuevo diagnóstico distingue 403 de canales y 401 de menú; operaciones POST y medios, externos y reintentos repetidos bloqueados. No se ha establecido una sesión autorizada de Epic ni se ha podido validar su catálogo completo o reproducción real. En un primer ensayo concurrente el watchdog de prueba acortado (3 s) cerró la sesión durante la navegación; repetición aislada con los 30 s de configuración real, correcta en la interfaz. 
La referencia Chromium 79 Linux no tiene códec AVC/AAC MSE; no implica que falten en la LG. La prueba física debe confirmar mando, scroll, imágenes, inicio del vídeo Epic, resolución, cuadros descartados y fluidez. No se afirma compatibilidad desde webOS 4.0.

## Conservación
0.0.3 queda de respaldo. Se retiran IPK y manifiesto 0.0.1 de la distribución actual; código e historial Git se conservan como referencia no instalable desde el catálogo actual. El resto de apps no cambia.
Para reconstrucción: instalar ws 7.5.10 y empaquetar app y service con ares-package. Las pruebas referencian el laboratorio local, sus fixtures originales y las herramientas (no se distribuyen SDK, Chromium, contenido externo, perfiles ni credenciales).
