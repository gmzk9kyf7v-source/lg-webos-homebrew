# Epic+ TV Lite 0.1.1 — archivo histórico

**Retirada del catálogo activo el 28 de diciembre de 2026 a petición del usuario.** Se conserva este código y sus archivos como respaldo histórico. Epic+LG permanece como aplicación independiente.

Aplicación web independiente y experimental para LG webOS 6.5.3. Usa el motor del televisor y la interfaz/reproductor del sitio, sin Chromium adicional, servicios, root ni Epic Live LAB. Solo abre la dirección HTTPS configurada.

- User-Agent de Safari para Mac (perfil comprobado por el usuario en Brave). NetCast y ambas grafías documentada/comunitaria del parámetro; no se garantiza que el firmware las acepte.
- El userscript se limita al documento superior del dominio HTTPS exacto. Prueba identificación JavaScript y modo standalone. La ocultación del aviso es selectiva por clase y texto; restaura la propiedad CSS previa si la web reutiliza o retira ese elemento. Solo reacciona a cambios relevantes del DOM, sin temporizadores periódicos.
- Pantalla de arranque automática en tres segundos (las flechas detienen la cuenta atrás); botón Diagnóstico o azul antes de navegar. En la web, azul muestra/cierra el informe, amarillo desplaza al vídeo activo fuera de pantalla. No altera resolución, bitrate, códecs ni pistas.
- La identidad JavaScript no demuestra el User-Agent HTTP. Verificarlo en Web Inspector en el LG. La compatibilidad de NetCast y userscripts sin root, cookies, DRM, mando y reproducción prolongada están pendientes. No se desactivan TLS ni CORS.

## Compilación y pruebas

`python3 EpicPlus-TV-Lite/build.py` genera el paquete determinista en la raíz.
`node EpicPlus-TV-Lite/test.js` ejecuta 36 comprobaciones simuladas.
`python3 EpicPlus-TV-Lite/verify.py` verifica el paquete, tamaño, formato, permisos, contenido y reproducibilidad.
`python3 EpicPlus-TV-Lite/test_browser.py` prueba una página simulada usando Playwright y Chromium; no accede al sitio real. Configura EPIC_TEST_BROWSER=playwright para el Chromium de Playwright.

Primera prueba en LG: abre Lite, espera la carga; comprueba el informe azul, interfaz, vídeo, audio y el mando. Si la web no carga, anota el error y comprueba la identificación HTTP. No reinstales LAB ni modifiques el firmware. Los perfiles iPhone y micronavegador quedan como alternativas de investigación, no están incluidos en 0.1.1.

ID estable: com.local.epicplus.tv.lite.
