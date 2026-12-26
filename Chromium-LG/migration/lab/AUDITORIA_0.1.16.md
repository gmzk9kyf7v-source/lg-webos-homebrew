# Epic Live LAB y Epic+ TV LAB 0.1.16 — candidato

## Evidencia y límites

La película observada en Safari tiene HLS 7, HEVC `hvc1.1.6.L93.90`, AAC-LC estéreo, 1280 × 544, 23,976 fps, duración aproximada de 15.786 segundos y una lista de vídeo de 132.019 bytes. Usa `EXT-X-MAP`, `EXT-X-BYTERANGE`, pistas separadas y respuestas parciales HTTP 206: recursos `.image` con `application/octet-stream`. No se reproducen ni se almacenan las URL, credenciales o fragmentos del proveedor. La evidencia de Safari no demuestra que la LG reciba idénticos datos ni que el fallo sea de duración.

El port original 1.1.39 (23-12-2026; commit `a0938094960beeb13b885ca3435ba7926919f22c`) añade decodificación nativa H.264/VP9 WebRTC en NDL nuevo. No es una corrección declarada para HEVC/HLS. El candidato conserva idénticos los binarios y bibliotecas de ese IPK oficial (SHA-256 `8f88f62812f9b6793bdc79c212d65fbb89d7c3cfe21489b1f222287c36510e87`), sin reconstrucción no verificada. Se exige comprobación de inventario, ABI EABI5 ARM y bytes nativos antes de entregar. La ruta NDL antigua solo admite H.264 en el port: webOS 4.4 es objetivo de arranque, no de HEVC universal. Si falla la comprobación específica de 1.1.39 no se distribuye esta versión.

## Cambios LAB

- Un diagnóstico de solo lectura tiene una autorización independiente, limitada a la fuente HLS directa visible y no protegida. Funciona incluso si el reproductor sigue activo y no informa MediaError. No permite recargar o pausar, no solicita segmentos/claves, no añade permisos, no cambia CORS, ni introduce temporizadores o consultas periódicas. Mantiene límites de 6 s, ocho listas y 512 KiB totales; 128 KiB para recuperación automática y 256 KiB por lista en diagnóstico manual.
- Información observable: HLS, MAP, rangos, extensión y discontinuidades, pistas declaradas, códecs anunciados, duración y capacidad HEVC de archivo/MSE; contador de frames HTML5 comparado durante la consulta manual. No es una medición de fotogramas NDL ni una prueba de decodificación. No revela URL ni cabeceras; para blob/MSE no intenta adivinar URL.
- XHR no decodifica por completo el ArrayBuffer de una lista de segmentos cuando la cabecera HLS y TARGETDURATION indican que no se debe modificar; conserva el cuerpo y los rangos 206 tal cual. No altera resolución, bitrate, FPS, búfer, códecs ni política de vídeo.
- Lanzador: conserva IDs, acceso al navegador LAB, favoritos y preferencias; explica cómo usar el nuevo diagnóstico; conserva las correcciones de foco posteriores a 0.1.15 de la rama de revisión. No reproduce ni modifica medios.

## Verificación

Pruebas locales de seguridad, recuperación, almacenamiento, mantenimiento, memoria, interfaces, controles y manifiestos. Nuevo caso sintético de 132.019 bytes, 15.786 s y HEVC, tres pistas, rangos y MAP; sin descarga real de segmentos en el diagnóstico. Fixture FFmpeg independiente genera fragmentos propios HEVC/AAC, los sirve mediante HTTP 206 con `application/octet-stream` y verifica la reconstrucción exacta y la decodificación FFmpeg. Prueba de escritorio de Chromium comprueba la extensión, HLS, CORS y MSE H.264/AAC; no prueba HEVC/NDL ARM. CI debe verificar el IPK ARM, la actualización desde 0.1.15 y el companion. Ningún cambio fuera de LAB. No publicar si alguna puerta falla. La aceptación física de la película larga y mediciones de RAM/CPU/fluidez en LG permanecen pendientes.
