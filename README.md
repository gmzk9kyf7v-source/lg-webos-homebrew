# LG webOS Homebrew

Repositorio personal de aplicaciones independientes para televisores LG webOS. No está afiliado oficialmente con servicios de streaming.

## Instalar o actualizar desde Homebrew Channel

En Homebrew Channel abre **Settings → Add repository** y añade:

[https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/repo.json](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/repo.json)

Si ya has añadido el repositorio, actualiza el catálogo. Actualiza **Epic Live primero y el lanzador azul después**, sin desinstalar.

- **[Epic Live 1.5.2](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.2/com.local.khronlive_1.5.2_arm.ipk)**: antes KhronLive; nuevo icono azul Play y el mismo ID interno. Corrige validación de memoria, pantalla completa, filtrado HLS y recuperación VOD; conserva el motor original. [Notas de versión](KhronLive/README.md).
- **[Epic+ TV (web) 0.6.2](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.2/com.local.epicplus.tv_0.6.2_all.ipk)**: lanzador azul existente; abre Epic Live, corrige el foco remoto, la versión y los fallos parciales de catálogo y conserva favoritos y preferencias. No es un reproductor nativo propio. [Guía y compilación](EpicPlus-TV-webOS/README_ES.md).

El lanzador negro separado y TV Media Check se han retirado del catálogo; sus archivos históricos se conservan. Puedes eliminar solo el lanzador negro de tu TV si ya no lo necesitas. Chromium original se conserva intacto como alternativa.

Inicio manual predeterminado en nuevas instalaciones del lanzador. En Configuración puedes activar la cuenta atrás de 5, 10 o 15 segundos o el modo rápido de 2 segundos. Las preferencias existentes se conservan.

## Versiones de respaldo

- [Epic Live 1.5.1](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.1/com.local.khronlive_1.5.1_arm.ipk).
- [Lanzador azul 0.6.1](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.1/com.local.epicplus.tv_0.6.1_all.ipk).

- [Epic Live 1.5.0](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.0/com.local.khronlive_1.5.0_arm.ipk).
- [Lanzador azul 0.6.0 (Epic Live)](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.0/com.local.epicplus.tv_0.6.0_all.ipk).

- [KhronLive 1.4.0](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.4.0/com.local.khronlive_1.4.0_arm.ipk).
- [KhronLive 1.3.1](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.3.1/com.local.khronlive_1.3.1_arm.ipk).
- [Lanzador azul 0.5.4 (abría Chromium)](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/com.local.epicplus.tv_0.5.4_all.ipk).
- [Lanzador negro 0.5.5](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/com.local.epicplus.khronlive_0.5.5_all.ipk).

Las pruebas de código y empaquetado no sustituyen una prueba de reproducción prolongada en un televisor real.
