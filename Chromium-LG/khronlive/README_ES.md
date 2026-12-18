# KhronLive 0.1.0 (ARM, webOS)
Primera versión de prueba independiente de WebOS-Chromium 1.1.26. Imágenes originales para KhronLive, perfiles de vídeo en directo y herramientas en español. Conserva los binarios nativos, las licencias y el lanzador original. No importa perfiles ni contraseñas de Chromium. Las interfaces internas del navegador siguen en inglés.
    
* Directo (predeterminado): resolución/FPS auto (según capacidad declarada del equipo), preferencia hasta 8 Mbps en manifiestos legibles, 3 pestañas (límite flexible, se pueden cerrar pestañas inactivas), descarga de pestañas antiguas y salvapantallas Auto. No se suprime el arranque de vídeos silenciados en el perfil Directo.
* Calidad: sin límite adicional de bitrate; Ahorro: preferencia H.264, 720p/30 fps y 3 Mbps. Ajustes manuales disponibles.
* Diagnóstico local bajo demanda: resolución, estado, búfer, fotogramas y memoria si la página y el motor permiten consultarlos. Los iframes de otro origen pueden no ser accesibles.
* Selección de variantes HLS/DASH con alternativa por codec/bitrate, no se falsean resultados positivos de MediaCapabilities. El filtro no interviene en HLS nativo ni modifica CORS/DRM. No garantiza reproducción en todos los servicios. No incluye reparación de VOD.
    
Código base: https://github.com/sarahahzub/WebOS-Chromium/tree/v1.1.26 (BSD; véanse sus avisos y licencias incluidas). Esta distribución reutiliza exactamente los ejecutables y bibliotecas de su IPK ARM pública (SHA-256 fijado por repack.py). No afirma haber recompilado el motor. Se mantiene la configuración de seguridad de upstream, que incluye limitaciones propias del port (sin sandbox de Chromium, entre otras); no usar para banca ni datos sensibles.
    
Construcción: descargar la IPK upstream indicada, ejecutar `node tests/test.js` y `python3 repack.py original.ipk dist`. Pruebas de estructura y lógica, no validación en una TV física. Mantener Chromium original instalado; probar un navegador cada vez. Si el vídeo se corta, volver a bitrate Auto o a perfil Calidad, y recargar la página. Borrar KhronLive no borra el perfil de Chromium original.
