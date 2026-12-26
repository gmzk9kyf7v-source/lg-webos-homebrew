# Epic Live LAB y Epic+ TV LAB 0.1.16

Edición experimental negra. Actualiza ambos paquetes desde sus fichas de Homebrew Channel, sin desinstalar y con los dos cerrados. No afecta al catálogo ni a los IDs de otros proyectos.

- WebOS-Chromium 1.1.39 (Chromium ARM 151.0.7922.108), mejora WebRTC del port original. TV Tools 3.9.20.
- Diagnóstico de vídeo activo y HLS directo de solo lectura: estructura y códecs anunciados, segmentos MAP y byte-ranges, extensión `.image` y contador HTML5. Sin escribir sobre la reproducción ni descargar segmentos o claves por el diagnóstico.
- Optimización acotada de XHR para evitar decodificar toda una lista de segmentos cuando no se va a modificar. Sin cambios a calidad, FPS, búferes, permisos ni política de vídeo.
- Lanzador LAB actualizado con instrucciones de diagnóstico y mismos favoritos y preferencias.

El fallo del título HEVC en LG sigue pendiente de prueba física; no es una corrección confirmada del decodificador. En webOS 4 el port tiene ruta hardware H.264, no HEVC universal. El mínimo de arranque objetivo sigue siendo webOS 4.4. [Auditoría](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/blob/1782c2def6411bd3b11b6a4fe1571cdb967f08e1/Chromium-LG/migration/lab/AUDITORIA_0.1.16.md) · [Pruebas CI](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/actions/runs/52012341759).
