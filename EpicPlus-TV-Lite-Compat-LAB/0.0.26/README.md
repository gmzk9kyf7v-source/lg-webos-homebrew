# Epic+LG 0.0.26 — directo prolongado

Edición independiente de 0.0.25 (ID `com.local.epicplus.tv.lite.compatservice.longplay`), sin modificar 0.0.22 ni 0.0.25. Instalación opcional mediante el catálogo separado de esta rama de validación o el IPK; catálogo principal sin cambios. Las dos LAB permanecen retiradas.

La aplicación sigue usando el reproductor de la web. No incorpora Chromium 151, HLS.js ni Shaka externos; no elimina datos de SourceBuffer, no altera fuentes, pistas, bitrate, resolución, velocidad, autorización ni sesión del sitio. La única intervención nueva, bajo condiciones estrictas, es un pequeño desplazamiento de 0,25 s dentro del búfer existente para recuperar un directo bloqueado con datos.

En diagnóstico de reproducción, la línea «Vídeo directo» muestra las muestras, el tramo temporal observado, segundos de búfer anterior y futuro (actual/pico), rangos, paradas, intentos y resultado. Los valores temporales no expresan bytes, RAM total ni memoria del decodificador. En «Última sesión» se conserva un resumen numérico acotado y el último evento terminal (1 fin, 2 pausa, 3 error; pausa/fin no significan por sí solos fallo).

## Archivos de desarrollo

- `app/` y `service/`: extracción exacta del IPK, con sus dos copias idénticas del script.
- `source/`: código legible original por módulos; `06a-live-guard.js.part` es el supervisor.
- `compact.js`, `assemble.sh`, `rebuild.sh`: procedencia del montaje local, Terser 5.48.0 y CLI de webOS. El montaje usa la estructura histórica de trabajo `tv026/stage/{app,service}`; las rutas al CLI y a Terser deben ajustarse si se trabaja fuera de dicho workspace.
- `test-live-guard.js`: prueba autónoma de seis horas virtuales y escenarios límite; ejecutar desde este directorio con Node.
- `test-guard-browser.js`, `test-mse-live.js`, `test-functional.sh`, `tests/`: pruebas del banco de desarrollo; requieren el harness Chromium/CDP, los fixtures y el árbol del proyecto de pruebas local (no se incluyen contenidos de terceros ni credenciales).
- `AUDITORIA-0.0.26.md` y `RESULTADOS-0.0.26.json`: resultados y límites de validación.
