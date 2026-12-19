# KhronLive 0.4.0 — directo en español
Actualización conservadora de KhronLive 0.3.0 sobre WebOS-Chromium 1.1.26 (Chromium 151.0.7922.108). Modelo de referencia LG 55NANO866PA, webOS 6.5.3, ARM32. Conserva el identificador com.local.khronlive, el perfil, las extensiones del usuario, marcadores y preferencias. Actualizar desde Homebrew Channel sin desinstalar. Chromium original y ambos lanzadores intactos.

## Novedades
- Español de España predeterminado para los recursos localizables de Chromium. Pack español construido conservando los 14.241 identificadores del en-US original; se utilizan traducciones del Chromium 151.0.7922.108 de Debian, comparando el texto inglés exacto y resolviendo ambigüedades con traducciones revisadas. Se comprueba el conjunto de IDs y los marcadores de formato. Se mantiene en-US.pak original e idioma inglés seleccionable en TV Tools (reiniciar navegador). No es una recompilación del motor: nombres técnicos, textos compilados no localizables, páginas web, extensiones externas y menús del sistema webOS pueden permanecer en su idioma original.
- Botón Pantalla completa en TV Tools. Si la API de ventanas del port no lo permite, indica el menú nativo ⋮ → Zoom → Pantalla completa.
- Puntero se oculta a los 4 segundos sin actividad, únicamente sobre vídeo visible en pantalla completa. Se muestra de inmediato al mover el mando, pulsar una tecla, pausar, salir o cambiar de visibilidad; opción desactivable.
- Copia de ajustes de TV Tools con JSON exportable, archivo o texto para importar. Validación de claves, tipos y límites, confirmación antes de aplicar, conserva valores no incluidos. No copia cookies, historial, contraseñas, marcadores ni extensiones externas.
- Resumen de las últimas 8 horas de esta sesión, solo en RAM: memoria mínima, CPU media/máxima del TV, swap máxima, muestras con presión baja, pestañas descargadas, muestras de directo avanzando/detenidas y recuperaciones registradas. Indicadores son observaciones, no garantía de continuidad; los eventos están acotados.
- TV Tools simplificado: controles principales en popup y opciones completas en la página de ajustes. Las muestras internas de reproducción estable se envían cada 30 segundos, pero la detección local mantiene su intervalo de 10 s y comunica de inmediato cambios e intentos. No se toca la política de recuperación de 0.3.0.

## Conservación de estabilidad
No se cambia ningún ejecutable nativo, aceleración gráfica, decodificación, búfer, caché de disco, protecciones, UA guardado, ni bloqueador instalado. Sin uBlock preinstalado, sin tema oscuro forzado. El modo inmersivo y la detección conservadora de directo siguen activos por defecto. El port mantiene sus limitaciones de seguridad originales, incluido Chromium sin sandbox; no usar con datos sensibles. Pruebas simuladas, pendiente de arranque, idioma, Magic Remote y actualización física en la LG.

## Construcción reproducible y licencias
Motor original BSD: https://github.com/sarahahzub/WebOS-Chromium/tree/v1.1.26 (licencias y avisos en IPK). Base ARM verificada por SHA-256 en repack.py. Recursos localizados de Chromium BSD procedentes de Debian Snapshot, versión 151.0.7922.108-2 (solo se leen en-US.pak y es.pak; ningún binario de Debian se distribuye):
- https://snapshot.debian.org/package/chromium/151.0.7922.108-2/
- https://snapshot.debian.org/file/f1dca6e781bd3a0d7ba085c38c762719c1274e67 (chromium-common)
- https://snapshot.debian.org/file/0c8034eb38cf784636415406ae77f6f96294be5e (chromium-l10n)
El flujo de GitHub verifica los hashes SHA-256 de los paquetes fuente y del pack generado, y prueba todos los scripts. locale_pack.py y locale_overrides.json reproducen el pack; el original en-US se conserva byte a byte.

## Versiones
- [IPK de KhronLive 0.4.0](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v0.4.0/com.local.khronlive_0.4.0_arm.ipk)
- [IPK anterior 0.3.0 (respaldo)](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v0.3.0/com.local.khronlive_0.3.0_arm.ipk)
- [Catálogo de Homebrew](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/repo.json)
