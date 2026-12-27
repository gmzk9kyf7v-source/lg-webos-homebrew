# Epic+ TV Lite · Compat Service Lab 0.0.6
27 de diciembre de 2026. **Versión experimental para prueba supervisada en LG.**
Base: 0.0.5 revisión 3 y candidato conservador 0.0.6 (commit 56e6f0cc514c685cf4f9678aaf68b3847b484ca0). La versión 0.0.5 se conserva sin cambios como respaldo.

## Implementación
- Tres estados observacionales: inicio, navegación, reproducción. Se sincronizan mediante eventos de ciclo de vida/reproducción, sin nuevo intervalo de sondeo. Un vídeo de portada puede estar reproduciéndose sin que se suspenda la adaptación de la página.
- Sólo cuando existe un ámbito nativo de pantalla completa con un vídeo activo se difieren cambios incrementales de proporción de las ramas del catálogo ajenas al reproductor. No se desconectan indiscriminadamente los observadores: estilos, relaciones, formularios, navegación y controles permanecen activos. No se presume que un overlay CSS o un vídeo de portada sea pantalla completa.
- Las tareas diferidas se representan con un único indicador, no una cola de referencias. Se liberan proporciones y observaciones de elementos retirados, se evitan consultas de descendientes en hojas, y se restituye el cálculo completo al salir del ámbito. Si no existe un observador de mutaciones, no se conserva una referencia fuerte al vídeo activo para el nuevo estado.
- Diagnóstico: añade modo, ámbito de pantalla completa, transiciones, tareas diferidas y referencias liberadas. Conserva los indicadores anteriores, el registro acotado, el mismo mando, la preparación del servicio y la protección frente a reinicios. No se amplían los permisos ni se añaden tareas periódicas.
- TiviBro: se aplica su principio de liberar recursos propios según el ciclo de vida. No se controla el reproductor ajeno, el búfer, el bitrate, la selección de códec, la resolución, la fuente, el audio ni el hardware. No se copia código de TiviBro, no se fuerza GC en producción ni se incorpora su reproductor; el servicio local se mantiene porque asegura la preparación del propio motor.

## Presentación para televisión
- Barra inferior de 1280 px a 1920 px, iconos de 46 px y etiquetas de 22 px: sin clonar controles, cambiar eventos ni alterar el reproductor.
- Carátulas estándar horizontales de 220 × 330 px y números Top 10 de 72 px a 1920 px. No se modifican las filas virtualizadas, las fichas ni el reproductor.
- Ocultación visual de las tiras promocionales identificadas en el catálogo, preservando otros elementos de la página. No se interceptan solicitudes.
- Una sola hoja de estilo local y una indicación en diagnóstico, sin nuevos procesos periódicos. Detalles y límites en [REVISION-UI.md](REVISION-UI.md).

## Paquete final
- IPK: 79.070 bytes. SHA-256: `8ac0ce452026223a24768af1c770024f0db3bd1cdc339bd6892b83f9aebd6226`.
- 0.0.5: 75.896 bytes. Diferencia: 3.174 bytes (+4,18%).
- Los dos scripts incluidos coinciden, SHA-256 `2a6455c093751abd1f317a009545cee096afdbc630547c34c2a25b6e161a2055`. El resto del paquete coincide con el candidato conservador.
- Se mantiene el ID, iconos, resolución de aplicación, permisos, servicio y funciones de diagnóstico.

## Validación de esta compilación exacta
- 17 suites de regresión, 19 aserciones de interfaz, pruebas de ciclo de entrada, modo de reproducción y 100 cambios de fuente sintética aprobados.
- 300 segundos VP8 720p MSE bajo ralentización CPU CDP ×2: 7.504 fotogramas, 1 descartado, 300 rotaciones de catálogo, origen/rate/dimensiones sin cambios; 0 errores. 90 segundos VP8 1080p: 2.252 fotogramas, 0 descartados, mismas condiciones. La nueva interfaz estaba activa. El fixture realiza sus propios append/remove de búfer.
- Pantalla completa nativa moderna validada; Chromium 79 headless no dispone de ese modo real, sólo se validó mediante simulación. Prueba de memoria de 12.000 sustituciones bajo heap V8 de 64 MiB: liberación de referencias propias, no RAM total de LG.
- La prueba de 30 minutos del candidato anterior quedó interrumpida a 18 min, 27.014 fotogramas y 7 descartados; no se considera aprobada ni se atribuye a este paquete. La alternativa CSS fullscreen fue rechazada y no se incorporó.
- El laboratorio es Chromium de escritorio, no WAM LG. Se usaron medios sintéticos, sin audio ni contenido del proveedor. No se ha certificado 0.0.6 en LG físico, DRM, acceso real, RAM total, webOS 4.x ni estabilidad prolongada. El usuario ha observado 0.0.5 estable hasta su última prueba. Probar 0.0.6 con supervisión; mantener 0.0.5 como respaldo.

## Reproducción del laboratorio
Las pruebas requieren el harness CDP, medios sintéticos y versiones de Chromium/Node del laboratorio anterior; no se incluyen SDK, perfiles, archivos privados, capturas web ni material de terceros. Ver 0.0.5/SOURCE-TESTS.md. Los scripts de ensayo conservan las rutas del montaje local original; necesitan adaptarlas para reproducirse fuera de ese laboratorio. El código puede empaquetarse con npm install --omit=dev en service y ares-package app service. El sello de tiempo de empaquetado puede cambiar el hash del IPK. Los registros exactos son los de tests/logs.
