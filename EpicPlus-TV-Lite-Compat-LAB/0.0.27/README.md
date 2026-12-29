# Epic+LG 0.0.27 — Epic Buffer Control

Se mantiene el identificador de la edición 0.0.26. Esta publicación es una candidata independiente, no la edición estable principal.

## Uso

Dentro del diagnóstico de Epic+LG, abrir Epic Buffer Control. El modo inicial es Automático; permite alternar con Manual protegido, Desactivado y Observación mediante OK. Izquierda/derecha modifica los campos en el perfil seleccionado, OK aumenta. Los perfiles de directo, películas y series son independientes. Restablecer devuelve los valores recomendados; recuperar última calibración estable recupera el último perfil validado por la política. Si se detecta un problema durante la política manual, conserva la calibración solicitada y protege la reproducción siguiente usando la última estable.

Desactivado restaura la configuración de HLS que controlábamos (si la web no la modificó después), elimina el wrapper y cancela el muestreo. Para volver a controlar una instancia HLS después de desactivar puede ser necesario iniciar otra reproducción. El guardián de directo existente es separado y permanece activo. Observación nunca escribe en el reproductor. En un motor desconocido, nativo o no identificado, no hay intervención sobre el búfer.

Los parámetros de memoria son estimaciones, no límites reales de RAM ni del decodificador. El objetivo futuro es el mínimo HLS.js; no es una orden de recortar datos por delante. El intervalo es el de recalibración, no el de una eliminación forzada. Las evicciones se cuentan mediante reducción observada de rangos durante avance normal, no leyendo páginas de memoria. El gráfico se actualiza únicamente con su pantalla abierta.

## Fuentes y pruebas

- `buffer/buffer-control.js`: módulo original, independiente de las piezas de compatibilidad.
- `source/*.js.part`: núcleo legible; `app/` y `service/`: archivos exactos extraídos del IPK. El servicio registra los dos scripts en el documento antes de navegar.
- `test-buffer-control.js`: modelo determinista Node.js, sin dependencias externas.
- `test-buffer-browser.js`, `test-guard-browser.js`: arnés original con Chromium 79 y Chromium moderno, tiempo virtual y vídeo simulado.
- `test-hls-real.js`, `test-mse-live.js`: medios sintéticos propios, no servicios ni vídeos reales de Epic.
- Las pruebas de navegador y los scripts de compilación referencian el laboratorio local histórico (harness, Chromium, HLS.js 1.5.20 existente, CLI LG, Terser y Acorn). No se incluyen las capturas del portal, credenciales, códecs, archivos generados de vídeo ni los ejecutables del laboratorio. El IPK sí lleva las dependencias de servicio necesarias.

Para ejecutar el modelo fuera del laboratorio: `node test-buffer-control.js`.
Consultar AUDITORIA-0.0.27.md para resultados y límites.
