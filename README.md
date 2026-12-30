# Epic+LG 0.0.27 R6 — validación independiente

Catálogo Homebrew: https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/epic-lg-0.0.27-validacion/repo.json

IPK R6: https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/epic-lg-0.0.27-validacion/Epic%2BLG_0.0.27_R6_all.ipk
- Tamaño: 162.496 bytes.
- SHA-256: `23d2e6259c7667f3e3db26ce262f6db15e6bcea6dfc230ed56de1497b0e71ce2`.
- Mismo ID y versión técnica (0.0.27). La revisión R6 se identifica en el diagnóstico.
- No se añaden aplicaciones LAB al catálogo.

R6 conserva el reproductor elegido por la web. En HLS nativo, Original es el valor predeterminado; Equilibrado (20/10/30 s) y Compacto (10/5/20 s) son perfiles experimentales de inicio, aplicables al abrir una nueva fuente compatible. No se garantiza que el firmware los acepte ni que eliminen segmentos pasados. No existe aquí limpieza directa del búfer HLS nativo. HLS.js conserva su gestión protegida. Se mantiene la calidad decidida por el reproductor y no se cambia el motor.

Pruebas previas: 27 suites, 289,5 horas virtuales acumuladas, cambios de fuente y pruebas locales HLS/MSE. No equivalen a 289,5 horas físicas en un LG; la validación del proveedor y del firmware sigue pendiente.

Si Homebrew no ofrece actualizar por compartir la versión 0.0.27, instala la IPK encima de la existente con la herramienta LG de desarrollo, sin desinstalar. Comprueba la revisión en el diagnóstico.

Respaldo R5 (inmutable): https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/8d401c4c109cb649652540328b555868f00c12b6/Epic%2BLG_0.0.27_all.ipk
Fuentes R6: Epic+LG_0.0.27_R6_Fuentes.zip
