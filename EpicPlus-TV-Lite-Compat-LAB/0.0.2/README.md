# Epic+ TV Lite · Compat Service Lab 0.0.2

Proyecto personal, experimental, no afiliado oficialmente con Epic+TV ni LG. Mismo ID de instalación que 0.0.1: `com.local.epicplus.tv.lite.compatservice`. Motor webOS integrado, servicio local, sin Chromium incluido y sin root previsto. No validado en un televisor real.

## Cambios
- Conserva el formulario de sesión, avisos de verificación y denegación de acceso incluso cuando también contienen instrucciones de instalación de la web app. Restaura diálogos reutilizados y respeta los campos de entrada enfocados.
- Diagnóstico de almacenamiento con clave temporal eliminada tras la comprobación; no lee cookies ni enumera datos de sesión.
- Icono de la web en 80×80 y 130×130, obtenido del recurso publicado por la página (`https://epictvparaiphone.top/logos/app/icono-512.png`); referencia del icono iOS en HTML: `/logos/app/icono-180.png`. Se mantiene el diseño original; el uso del icono no implica afiliación.
- Sin cambios adicionales en la lógica del candidato 0.0.2 tras la revisión.

## Paquete publicado
- Tamaño: 45756 bytes.
- SHA-256: `34c3a219444ec7988aee3a0615ce6982297678e081372b99d97de0b3cff03c0b`.
- Empaquetado con ares-package 3.2.6. Dependencia ws 7.5.10 (MIT), instalada en service/node_modules antes del empaquetado.
- Repetición posterior a colocar los iconos sobre el IPK extraído: controlador 20/20, integración Chromium 79 y Node 8.12 (Luna/ActivityManager simulados) 8/8, interfaz 12/12, matriz de diálogos 22/22 (incluye 4 controles de 0.0.1), flujo de sesión propio 12/12. Total 74/74.
- Prueba anterior con contenido sintético propio: catálogo de tres entradas y reproducción WebM de 75 fotogramas, 0 descartados. Prueba anterior de lectura del sitio: entrada HTTP 200, menú 401, canales 403, sin sesión de Epic iniciada. No constituye prueba de acceso al catálogo real o de reproducción real.
- Pendiente: funcionamiento exacto de servicio Luna, flags V8, almacenamiento, códecs y reproducción en webOS comercial. El emulador oficial no logró iniciar UI de las propias aplicaciones de diagnóstico.

Actualiza el repositorio externo personal de Homebrew Channel; el ID no cambia. Conserva las otras aplicaciones y el paquete 0.0.1 como respaldo histórico.
