# Epic+LG 0.0.27 — validación independiente

[Epic+LG 0.0.27 IPK](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/epic-lg-0.0.27-validacion/Epic%2BLG_0.0.27_all.ipk) · [Auditoría](EpicPlus-TV-Lite-Compat-LAB/0.0.27/AUDITORIA-0.0.27.md)

Catálogo aislado de Homebrew: `https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/epic-lg-0.0.27-validacion/repo.json`. La actualización usa el mismo ID que 0.0.26; las ramas anteriores y el catálogo principal (0.0.22/0.0.25) no se alteran. No contiene aplicaciones LAB.

Epic Buffer Control actúa exclusivamente sobre dos parámetros del HLS.js 1.5.20 existente, con observación si el motor no es compatible y devolución de valores originales al desactivarlo. Nunca controla directamente el decodificador, las credenciales, las solicitudes multimedia o la calidad. Pendiente de prueba física prolongada y validación de latencia en LG; no se promociona como estable.
