# LG webOS Homebrew

Repositorio personal de aplicaciones independientes para televisores LG webOS. No está afiliado oficialmente con servicios de streaming.

## Catálogo de Homebrew Channel

Settings → Add repository, o actualiza el repositorio ya configurado:

https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/repo.json

- **[Epic+LG 0.0.12](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/Epic%2BLG_0.0.12_all.ipk)** — 94.872 bytes, geometría por sección, adaptación escalonada, mando refinado; pruebas de laboratorio aprobadas con limitaciones, validación física LG pendiente. Sólo prueba supervisada. [Resultados, advertencias y código](EpicPlus-TV-Lite-Compat-LAB/0.0.12/README.md). La 0.0.11 queda como respaldo.
- **[Epic+ TV Lite 0.1.1](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/com.local.epicplus.tv.lite_0.1.1_all.ipk)** — experimental, acceso directo con el motor web de LG. No requiere instalar Epic Live LAB; no se ha validado aún en hardware LG. [Código y pruebas](EpicPlus-TV-Lite/).
- **[Epic Live LAB 0.1.16](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/tag/epic-lab-v0.1.16)** — navegador negro, Chromium 1.1.39 y diagnóstico multimedia experimental. Actualiza sin desinstalar.
- **[Epic+ TV LAB 0.1.16](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/releases/tag/epic-lab-v0.1.16)** — lanzador negro, actualización independiente sin desinstalar.

Lite tiene su propio identificador de instalación; no reemplaza ni desinstala LAB. Las futuras actualizaciones conservan ese identificador y elevan la versión.

Las ediciones azules se han retirado del catálogo activo. Sus versiones históricas permanecen en Git y en las publicaciones anteriores como respaldo. No se desinstalan automáticamente de los televisores.

Las pruebas de código y empaquetado no sustituyen una prueba de reproducción en un televisor real.

Compat Service Lab 0.0.1 retirada de la distribución; se conserva el historial. 0.0.3 queda como respaldo histórico. No se recomienda 0.0.4 por el reinicio reportado. Epic Live LAB se mantiene independiente.
