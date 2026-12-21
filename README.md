# LG webOS Homebrew

Repositorio personal de aplicaciones independientes para televisores LG webOS. No está afiliado oficialmente con servicios de streaming.

## Instalar o actualizar desde Homebrew Channel

En Homebrew Channel abre **Settings → Add repository** y añade:

[https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/repo.json](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/repo.json)

Si ya has añadido el repositorio, actualiza el catálogo. Actualiza **Epic Live 1.5.6 sin desinstalar**. El lanzador **Epic+ TV (web) 0.6.4** no necesita actualizarse si ya lo tienes. Para el funcionamiento multimedia previsto, utiliza ambos con uBlock Origin Lite configurado en Epic Live.

- **[Epic Live 1.5.6](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.6/com.local.khronlive_1.5.6_arm.ipk)**: amplía a 256 KiB el límite de recuperación de manifiestos VOD, preservando CORS, reproducción en directo y límites globales. Conserva el motor Chromium 1.1.26, el ID, icono, perfil y configuración de calidad. [Notas de versión](KhronLive/README.md).
- **[Epic+ TV (web) 0.6.4](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.5/com.local.epicplus.tv_0.6.4_all.ipk)**: conserva las preferencias válidas y evita la apertura duplicada; no es un reproductor nativo propio. [Guía y compilación](EpicPlus-TV-webOS/README_ES.md).

El antiguo lanzador negro 0.5.5 y TV Media Check se han retirado del catálogo; sus archivos históricos se conservan. Las nuevas aplicaciones LAB negras son independientes de aquel lanzador y de las versiones azules. Chromium original se conserva intacto como alternativa.

Inicio manual predeterminado en nuevas instalaciones del lanzador. En Configuración puedes activar la cuenta atrás de 5, 10 o 15 segundos o el modo rápido de 2 segundos. Las preferencias existentes se conservan.

## Versiones LAB experimentales (iconos negros)

- [Epic Live LAB 0.1.11](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/epic-lab-v0.1.11/com.local.khronlive.lab_0.1.11_arm.ipk): navegador experimental con WebOS-Chromium 1.1.38; evita el reintento automático de listas VOD largas y añade diagnóstico HLS sin modificar el vídeo. La recuperación manual sigue acotada; el fallo CORS del título concreto y la prueba física en LG siguen pendientes.
- [Epic+ TV LAB 0.1.11](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/epic-lab-v0.1.11/com.local.epicplus.tv.lab_0.1.11_all.ipk): lanzador experimental que abre exclusivamente Epic Live LAB; actualización coordinada de versión.

Instalables desde el mismo catálogo, **sin desinstalar ni reemplazar las versiones azules**. Los dos LAB tienen IDs independientes y perfiles propios. Si ya tenías LAB, actualiza ambos sin desinstalar. Aún requieren validación física prolongada en LG; no se consideran versiones estables.

## Versiones de respaldo

- [Epic TV LAB 0.1.10 (navegador y lanzador)](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/tag/epic-lab-v0.1.10).

- [Epic Live 1.5.5](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.5/com.local.khronlive_1.5.5_arm.ipk).

- [Epic Live 1.5.4](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.4/com.local.khronlive_1.5.4_arm.ipk).
- [Lanzador azul 0.6.3](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.3/com.local.epicplus.tv_0.6.3_all.ipk).

- [Epic Live 1.5.3](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.3/com.local.khronlive_1.5.3_arm.ipk).

- [Epic Live 1.5.2](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.2/com.local.khronlive_1.5.2_arm.ipk).
- [Lanzador azul 0.6.2](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.2/com.local.epicplus.tv_0.6.2_all.ipk).

- [Epic Live 1.5.1](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.1/com.local.khronlive_1.5.1_arm.ipk).
- [Lanzador azul 0.6.1](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.1/com.local.epicplus.tv_0.6.1_all.ipk).

- [Epic Live 1.5.0](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.0/com.local.khronlive_1.5.0_arm.ipk).
- [Lanzador azul 0.6.0 (Epic Live)](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.5.0/com.local.epicplus.tv_0.6.0_all.ipk).

- [KhronLive 1.4.0](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.4.0/com.local.khronlive_1.4.0_arm.ipk).
- [KhronLive 1.3.1](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/download/khronlive-v1.3.1/com.local.khronlive_1.3.1_arm.ipk).
- [Lanzador azul 0.5.4 (abría Chromium)](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/com.local.epicplus.tv_0.5.4_all.ipk).
- [Lanzador negro 0.5.5](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/com.local.epicplus.khronlive_0.5.5_all.ipk).

Las pruebas de código y empaquetado no sustituyen una prueba de reproducción prolongada en un televisor real.
