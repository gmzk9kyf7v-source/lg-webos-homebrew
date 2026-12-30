# Epic+LG 0.0.27 revisión 5 — Epic Buffer Control

Se mantiene el identificador de la edición 0.0.26. Esta publicación es una candidata independiente, no la edición estable principal.

## Uso

Dentro del diagnóstico de Epic+LG, abrir Epic Buffer Control. El modo inicial es Automático; permite alternar con Manual protegido, Desactivado y Observación mediante OK. Izquierda/derecha modifica los campos en el perfil seleccionado, OK aumenta. Los perfiles de directo, películas y series son independientes. Restablecer devuelve los valores recomendados; recuperar última calibración estable recupera el último perfil validado por la política (valores de fábrica si no existe confirmación nueva). Si se detecta un problema durante la política manual, conserva la calibración solicitada y protege la reproducción siguiente usando la última estable.

Desactivado restaura la configuración de HLS que controlábamos (si la web no la modificó después), elimina el wrapper y cancela el muestreo. Al reactivar conserva el vínculo débil de instancias previamente identificadas. Una instancia creada mientras está desactivado o no expuesta puede requerir una nueva reproducción natural; no se fuerza. El guardián de directo existente es separado y permanece activo. Observación nunca escribe en el reproductor. En un motor desconocido, nativo o no identificado, no hay intervención sobre el búfer.

Los parámetros de memoria son estimaciones, no límites reales de RAM ni del decodificador. El objetivo futuro es el mínimo HLS.js; no es una orden de recortar datos por delante. El intervalo es el de recalibración, no el de una eliminación forzada. Las evicciones se cuentan como intervalos observados por avance del inicio del rango o reducción de duraciones, no como operaciones exactas ni bytes liberados. La previsión incluye la reserva futura, otros rangos futuros y dos duraciones de segmento de margen; prioriza la reserva segura y muestra si el objetivo no es viable. Las esperas transitorias con reserva se distinguen de una falta real de avance. El gráfico se actualiza únicamente con su pantalla abierta y nuevas muestras. En directo se comparte el reloj y los rangos del supervisor existente; películas/series conservan el muestreo local. La memoria estimada incluye la reserva efectiva nativa y conserva el caudal alto mientras existan segmentos anteriores.

## Fuentes y pruebas

- `buffer/buffer-control.js`: módulo original, independiente de las piezas de compatibilidad.
- `source/*.js.part`: núcleo legible; `app/` y `service/`: archivos exactos extraídos del IPK. El servicio registra los dos scripts en el documento antes de navegar.
- `test-buffer-control.js`: modelo determinista Node.js, sin dependencias externas.
- `test-buffer-browser.js`, `test-guard-browser.js`: arnés original con Chromium 79 y Chromium moderno, tiempo virtual y vídeo simulado.
- `test-hls-real.js`, `test-mse-live.js`: medios sintéticos propios, no servicios ni vídeos reales de Epic.
- Las pruebas de navegador y los scripts de compilación referencian el laboratorio local histórico (harness, Chromium, HLS.js 1.5.20 existente, CLI LG, Terser y Acorn). No se incluyen las capturas del portal, credenciales, códecs, archivos generados de vídeo ni los ejecutables del laboratorio. El IPK sí lleva las dependencias de servicio necesarias.

Para ejecutar el modelo fuera del laboratorio: `node test-buffer-control.js`.
Consultar AUDITORIA-0.0.27.md para resultados y límites.

Historial: consultar `AUDITORIA-0.0.27-R2.md` y `RESULTADOS-0.0.27-R2.json`. Para las pruebas adicionales del paquete en este repositorio se necesita replicar el layout local del laboratorio (`packed/service` = `service`, `packed/app` = `app`). Los medios sintéticos se generan localmente; no se incluyen emisiones remotas.

Revisión 3: consultar `AUDITORIA-0.0.27-R3.md` y `RESULTADOS-0.0.27-R3.json`; pruebas adicionales `test-audit-r3.js`, `test-audit-browser-r3.js` y `test-sample-cost-r3.js`.

Revisión 4: consultar `AUDITORIA-0.0.27-R4.md` y `RESULTADOS-0.0.27-R4.json`. Se añaden las pruebas específicas `test-audit-r4.js`, `test-geometry-r4-work.js`, `test-hls-real-r4-zero.js` y `stress-audit-r4.js`. La política conserva los límites nativos y protege las transiciones de fuente y calidad; no se fuerza la limpieza de memoria del sistema.

Revisión 5: identificar `HLS nativo probable`, `MSE identificado; gestor no vinculado`, `blob sin asociación MSE`, HLS.js sin verificación y HLS.js 1.5.20 compatible con métodos auditados. Identificación inicial y tardía, datos fuente/pistas sin URLs, rampas estimadas por segundos y volumen, dos gráficas independientes y límites originales protegidos. Consultar `AUDITORIA-0.0.27-R5.md` y `RESULTADOS-0.0.27-R5.json`. La prueba real A/V usa contenido sintético H.264 + AAC silencioso generado localmente. Las simulaciones de larga duración no implican horas físicas en LG.
