# Epic+ TV Lite · Compat Service Lab 0.0.7

Versión experimental del 27 de diciembre de 2026. Actualización del mismo identificador de aplicación, sin root ni nuevo motor de navegador. Mantiene el icono existente, la apertura directa de la web y el diagnóstico (botón azul). Las versiones 0.0.5 y 0.0.6 se conservan como respaldo.

## Cambios de interfaz y navegación

- Inicio, Pelis, Canales, En vivo, Buscar y Perfil: tamaños calculados según el viewport CSS que webOS expone, no las pulgadas ni necesariamente la resolución física del panel. Barra al 66,7 % del ancho en los viewports ensayados. Sin zoom global. En ventanas pequeñas (menos de 1000 px) se conserva la interfaz original; se aplica el tema al modo TV.
- Referencia 1920 × 1080: barra 1280 px, iconos 46 px, etiquetas 22 px, carátulas estáticas 220 × 330 px, ranking 72 px, tarjetas de eventos 340 × 176 px, canales en rejilla de 3 columnas (en el CSS archivado, 609 px de ancho por tarjeta). Se conservan relaciones de aspecto y controles del vídeo. Se ajustan también resultados, listas, seguir viendo, series y botones de perfil.
- Carriles virtualizados: ampliación local mediante zoom CSS sólo si el motor lo admite, manteniendo el paso lógico original de 130 px (120 + 10), los espaciadores y la ventana virtual. Si no es compatible, se mantiene su geometría original. No se cargan todas las carátulas del carril.
- Publicidad visual en En vivo: se ocultan el banner superior cerrado y el alternativo entre bloques, tanto la rueda promocional cerrada (que también puede mostrar una tarjeta promocionada de Arcade) como el enlace hueco. No se oculta un panel ya abierto ni se modifican los controles de reproducción. Se mantienen las reglas anteriores de otros apartados. Ocultar visualmente no garantiza que el sitio deje de descargar publicidad; no se alteran solicitudes, autenticación ni políticas del sitio.
- Cruceta: prioridad al foco local entre tarjetas, marco exterior verde lima, OK sobre la selección y desplazamiento hasta el elemento. La rueda agrupa ráfagas y evita duplicar el desplazamiento nativo. Se preserva la entrada en formularios/diálogos y los controles originales del reproductor.
- Atrás: cierra primero elementos contextuales conocidos y sigue el historial de secciones; en la raíz, muestra «Pulsa Atrás de nuevo para salir» durante tres segundos. Una segunda pulsación independiente confirma; mantener pulsada la tecla no cuenta como dos pulsaciones. No se reinicia el lanzador. Configuración de webOS: disableBackHistoryAPI (https://webostv.developer.lge.com/develop/guides/back-button).
- Rendimiento: se evita un barrido de proporciones duplicado, se filtran cambios de texto irrelevantes, se limita el trabajo de selección/rueda y se elimina el desenfoque de fondo de la barra. La adaptación se ejecuta por eventos, sin nuevos sondeos periódicos. No cambia la gestión multimedia, fuente, códec, bitrate, resolución, velocidad, búfer, sesión ni servicio/controlador de 0.0.6. No se prometen ahorros de RAM total ni se reduce la calidad deliberadamente.

## Integridad del paquete

- ID: com.local.epicplus.tv.lite.compatservice
- IPK: 85 754 bytes (0.0.6: 79 070 bytes; +6 684 bytes).
- SHA-256: `52679283361e24c6cfbdb3f3465ccb3c27eb38fff2956356aef290b748102c06`
- Ambos scripts empaquetados son idénticos: 53 339 bytes, SHA-256 `cbc0aef40a8435244b7afcd8114d265f4413f1901ea2b36185bfc423724a65f4`. Inferiores al límite de 65 536 bytes del servicio. El empaquetador minifica el código fuente.
- Sólo cambian app.js, appinfo.json, index.html y las dos copias del script de adaptación dentro del paquete frente a 0.0.6. Los demás archivos, incluidos iconos y servicio, permanecen idénticos.

## Validación de la compilación definitiva

| Prueba | Resultado |
| --- | --- |
| Interfaz, navegación, salida, banners, diálogos, 720p / FHD / 4K | 27 comprobaciones correctas, 0 fallos |
| Carril virtual de 500 tarjetas | 30 movimientos de cruceta cruzando ventanas, OK exacto y última tarjeta alcanzable; máximo 26 nodos de tarjeta en la prueba |
| Comparación de entrada con 0.0.6 | 12 pulsaciones: 0.0.6 desplaza sin avanzar el foco de tarjeta; 0.0.7 alcanza tarjeta 12 y la enmarca, una activación OK; rueda nativa 330 px en ambos, sin duplicación |
| Regresiones heredadas | Todas las suites de regresión ejecutadas correctas; 64 comprobaciones incrementales y 16 del modo reproducción, además de entrada, pantalla completa y cambio de fuente |
| Memoria sintética de adaptación | 12 000 creaciones/sustituciones; heap 1 815 552 → 1 816 832 bytes después de GC forzada sólo en el ensayo; 51 listeners al inicio y final |
| Reproducción sintética MSE VP8 720p | 300,17 s de avance en 300,17 s de reloj; 7 505 fotogramas, 0 descartados; 76 append y 49 remove |
| Reproducción sintética MSE VP8 1080p | 90,02 s de avance en 90,05 s de reloj; 2 251 fotogramas, 4 descartados (0,18 %); 23 append y 16 remove |
| Cambio repetido de fuentes | 100 cambios correctos (480 × 270 / 720p) |
| Pantalla completa | Estado simulado validado; pantalla completa real en navegador moderno correcta; Chromium 79 headless no la ofreció |
| Revisión con CSS archivado | Los selectores y tamaños conocidos funcionan con tarjetas sintéticas, sin reproducir ni acceder al catálogo real |

Ambas pruebas MSE finales ejecutadas con CPU limitada 2×, mutaciones repetidas de interfaz y fuente, dimensiones, velocidad y mute intactos. Se repitió el ensayo 720p tras la corrección del fixture (viewport equivocado), y después sobre los bytes finales de la IPK. El resultado previo no se usa como resultado de la compilación definitiva. El ensayo 1080p tuvo cuatro fotogramas descartados, por lo que no se afirma ausencia absoluta de pérdidas. No hay medida comparable de RAM total/decodificador o CPU integrada; la prueba con GC no representa esa RAM. La comparación de script fue 6,059 ms y 9,726 ms respectivamente, realizando la nueva versión más trabajo útil de foco; no demuestra menor CPU global.

Los registros de validación se adjuntan en logs/. Los ensayos se ejecutaron con Chromium de escritorio 79 y moderno, clips VP8 generados para pruebas, y el arnés de laboratorio existente; los scripts son material de pruebas y no se incluyen en la IPK. Necesitan el arnés, navegadores, fixtures sintéticos y rutas de laboratorio correspondientes. No se publica la captura HTML privada ni credenciales.

**Pendiente de validar en un LG real**: mando Magic Remote (eventos y dos pulsaciones Atrás), interfaz web actual y posibles cambios futuros de selectores, reproducción autorizada con los códecs y aceleración de hardware del televisor, y estabilidad durante 15/30/60 minutos o más. No se ha realizado esa prueba física ni una emulación oficial WAM de esta compilación. Se recomienda probar de forma supervisada y conservar el respaldo de 0.0.6; si el televisor se reinicia, interrumpir la prueba.
