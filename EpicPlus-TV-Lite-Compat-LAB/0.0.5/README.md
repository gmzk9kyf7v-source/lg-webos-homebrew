> **Revisión 3:** consulta [REVISION-3.md](REVISION-3.md) para el resultado completo de la versión publicada experimentalmente y las advertencias de validación física. Las cifras siguientes son históricas, del primer candidato de 0.0.5.

# Epic+ TV Lite · Compat Service Lab 0.0.5 — candidato de estabilidad
Fecha: 27 de diciembre de 2026. **Experimental, no publicado en el canal de actualizaciones.**

Se parte del IPK 0.0.4 publicado y sus fuentes de desarrollo. Se mantiene el ID `com.local.epicplus.tv.lite.compatservice`, icono, resolución 1920×1080, permisos, destino HTTPS, acceso por Developer Mode y servicio propietario. No se incluye otro motor Chromium, ni root, ni cambios de firmware, decodificador, bitrate, resolución de vídeo, fuente multimedia, audio, autenticación, ni búfer de Epic. El IPK se obtiene con `ares-package`, y se inspecciona el contenido extraído después. `app/webOSUserScripts/userScript.js` y `service/early-script.js` contienen la misma versión para evitar que una inyección alternativa deje el diagnóstico antiguo o duplique envolturas.

## Cambios
- El módulo de adaptaciones de CSS omite cambios de texto ordinarios, elimina el falso positivo de `closest('html')`, distingue estilos/relaciones/tamaños, agrupa cambios, calcula tamaños de los elementos que realmente cambian, limita referencias a nodos y limpia observadores al salir. No cambia la fuente o calidad de imágenes.
- Inspector: no activa `Network.enable` (eventos de tráfico que no se necesitan). Mantiene `Network.setUserAgentOverride`, script temprano y control de origen/propietario. La búsqueda local conserva sus límites; 4 comandos pendientes como máximo, errores de socket liberan referencias; watchdog cada 60 segundos en lugar de 30, que cierra su sesión/actividad pero no recarga app/TV.
- Mando: observación de eventos de entrada reales en captura, contadores separados de las acciones de respaldo, rueda nativa antes de respaldo, OK con foco o puntero, flechas espaciales y protección de formularios, auth, controles multimedia; evita activar dos veces un botón. Respeta `preventDefault()` explícito del sitio. El test no garantiza qué eventos emite físicamente Magic Remote.
- Registro propio acotado: dos estados (origen local y web); no URLs, identificadores, cookies, tokens, credenciales ni datos de contenidos. Un registro por origen; heartbeat web una vez al minuto visible. Se registra el último estado, tiempo y contadores de errores de vídeo/trabajo de ratios; no diagnostica por sí mismo causa de reinicio. Si inicio local en últimos 12 minutos, o almacenamiento no disponible, exige confirmación manual; fuera de esa ventana conserva apertura automática. El mecanismo depende de persistencia del origen local en la LG real.
- Autoplay anterior limitado a previsualizaciones silenciadas con atributo autoplay, un único intento y un posible reintento tras gesto real. Se mantienen política nativa, códecs y calidad; no se sustituye el reproductor de Epic.
- Diagnóstico accesible con azul y Volver, amarillo para centrar vídeo. Se añade medición de trabajo de la propia capa y eventos crudos/repetidos nativos. Se mantiene prueba temporal de almacenamiento y diagnóstico multimedia.
- TiviBro: se utilizan ideas de minimizar trabajo de la UI, liberar referencias y estabilidad controlada; no se incorpora código externo, búfer de TiviBro ni su recolector forzado. Ver `TIVIBRO-NOTAS.md`.

## Pruebas de laboratorio
Las pruebas reproducen una página de ensayo original; la reproducción de 480×270 y 720p usa clips VP8 generados para pruebas, sin audio ni material Epic. Una prueba reutiliza sólo la captura HTML/CSS previamente obtenida para verificar el diseño y bloquea todo el tráfico de contenido. Ninguna prueba reproduce canales o películas externas ni utiliza credenciales.

El hardware de LG, el decodificador específico, la memoria total/VRAM, Magic Remote real y las sesiones de Epic no pueden validarse con un navegador Linux. Se requiere comprobación adicional con emulador oficial/TV antes de promover el candidato a Homebrew. Debido al reinicio completo comunicado, no se recomienda instalar la 0.0.4 ni considerar el candidato aprobado para uso continuado físico. La navegación del sitio puede cancelar eventos; el adaptador no debería anular deliberadamente esas funciones o controles.

| Prueba sobre contenido extraído | Resultado final |
|---|---:|
| Controlador y permisos | 20/20 |
| Ciclo de vida Chromium 79 y Node 8.12 | 9/9 |
| Lanzador y errores | 38/38 |
| Modales, sesión, almacenamiento | 22/22 |
| Gráficos, selección, mando y DOM dinámico | 31/31 |
| Autoplay y vídeo sintético | 8/8 |
| Regresiones del mando y registro | 17/17 |
| Protección de reapertura | 8/8 |
| Doble inyección, ambos órdenes | 2/2 |
| Motor moderno, captura CSS, comparación de carga, memoria, MSE y estabilidad prolongada | 6/6 |
| Total de comprobaciones finales de laboratorio, incluidos controles de versiones anteriores | **161/161** |

- Comparativa: 25 tandas de 80 cambios ordinarios de texto, 120 tarjetas. 0.0.4: 3.000 lecturas de estilos de tarjeta; 0.0.5: 0. Misma geometría (120×60) y reproducción de ensayo activa. Esta cifra representa sólo el trabajo específico medido; **no** es porcentaje global de RAM/CPU LG.
- Memoria: 40 reconstrucciones de 300 tarjetas (12.000 creaciones), límite de 64 MiB para heap JS del motor de prueba, GC forzada sólo en el ensayo para detectar objetos retenidos: heap inicial 1.798.544 bytes, final 1.792.064; nodos finales 11; 32 listeners antes/después; ningún nodo de ratio retenido. No reproduce la presión de memoria total ni decodificador de LG.
- MSE sintético 1280×720 VP8: 60 s de append/remove con ralentización de CPU ×4; 1.501 fotogramas avanzados, 0 descartados, resolución, fuente y velocidad intactas. No prueba AVC/AAC/HLS reales de LG.
- Reproducción sintética sostenida: 660 s (11 minutos) con 660 tandas de 80 cambios de texto, 120 tarjetas y reemplazos dinámicos cada 10 s; 16.693 fotogramas avanzados, 0 descartes, sin excepción ni recarga. Heap JS medido de 2,32 a 3,52 MB, máximo muestreado 4,02 MB; fluctuación y recogidas normales observadas; 32 listeners constantes. Se verificó que el SHA-256 del script de servicio probado y del script final extraído es idéntico: `a76cde089fd72bd3df806d405208729d45c93d92ea65529e5505c02efcaadb2d`.
- Una ejecución concurrente del clip corto tuvo un descarte de 75 fotogramas; repetición separada del resto de suites: 75/75, 0 descartes. No se oculta la incidencia inicial; no se atribuye al código ni se extrapola a LG. El motor moderno completo falló por restricción de socket del entorno; se verificó con su `headless-shell` 151.
- **Bloqueo de emulador oficial webOS 6.0:** arrancó la VM, se confirmó SSH developer y se instaló una app de control independiente. `ares-launch` no terminó en 35 s ni siquiera para ese control. No se llegó a ejecutar este candidato dentro de la VM oficial. No se ha modificado la imagen SDK; VM en snapshot. La validación física/firmware, reproducción real, sesión Epic y diagnóstico de causa del reinicio permanecen pendientes.

## Artefacto local
74.032 bytes (72,30 KiB), frente a 61.464 bytes de 0.0.4 (+12.568 bytes). El incremento corresponde a código/correcciones y sincronización de ambas rutas de inyección, no un navegador adicional. SHA-256 IPK `4367b0d4952370b31bc60b647ef7801d91d906d6ac548b10b85cd3f23d373716`. Mismo ID, versión 0.0.5, permisos sin ampliar, servicio prepare/stop no público. El desarrollo queda en rama de candidato sin modificar el catálogo Homebrew, sin tag/release y sin habilitar actualización automática. No promocionar la versión hasta valorar el riesgo físico de los reinicios.
