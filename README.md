# LG webOS Homebrew

Repositorio personal de aplicaciones para televisores LG webOS.

## Instalar desde Homebrew Channel

En Homebrew Channel abre **Settings → Add repository** y añade:

[https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/repo.json](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/repo.json)

Si ya has añadido el repositorio, actualiza el catálogo para encontrar las nuevas versiones.

- **Epic+ TV (web) 0.5.4**: lanzador de Chromium Browser a pantalla completa con prioridad en directo. Incluye recuperación y diagnóstico de apertura, no un reproductor propio. [Guía y compilación](EpicPlus-TV-webOS/README_ES.md).
- TV Media Check se ha retirado del catálogo por obsolescencia. Se conservan sus archivos históricos.

La versión 0.5.3 del lanzador sigue disponible como respaldo. La versión 0.5.4 no corrige VOD y requiere prueba en televisión real.

Inicio manual por defecto. En Configuración puedes activar la cuenta atrás de 5, 10 o 15 segundos o el modo rápido de 2 segundos.

## KhronLive y su lanzador independiente
- [KhronLive 0.2.1](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v0.2.1/com.local.khronlive_0.2.1_arm.ipk): navegador independiente sin uBlock Origin Lite ni modo oscuro forzado. Gestión gradual de pestañas y monitor RAM/swap. Nuevo emblema Play verde sin cambios en el motor. [Notas de versión](KhronLive/README.md).
- [Epic+ TV (KhronLive) 0.5.5](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/com.local.epicplus.khronlive_0.5.5_all.ipk): lanzador independiente con emblema plus verde, requiere KhronLive. El lanzador azul de Chromium se conserva.
- [Catálogo de instalación](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/repo.json).
