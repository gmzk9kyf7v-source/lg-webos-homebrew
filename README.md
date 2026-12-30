# Epic+LG 0.0.27 — revisión 4 de validación independiente

[IPK R4](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/epic-lg-0.0.27-validacion/Epic%2BLG_0.0.27_all.ipk) · [Auditoría R4](EpicPlus-TV-Lite-Compat-LAB/0.0.27/AUDITORIA-0.0.27-R4.md) · [Respaldo inmutable R3](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/2a03721b52b229dd2751cf361c754c662583c1e6/Epic%2BLG_0.0.27_all.ipk) · [Respaldo R2](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/95974af39497149bb35032b6431e8146db267ac2/Epic%2BLG_0.0.27_all.ipk)

Catálogo Homebrew: `https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/epic-lg-0.0.27-validacion/repo.json`. Mismo ID y versión 0.0.27. Homebrew puede no presentar actualización automática del mismo número; instalar encima mediante la herramienta LG de desarrollo, sin desinstalar. Persistencia en hardware pendiente de comprobar.

R4: estimación conservadora de segmentos tras transiciones, restauración independiente de parámetros, protección de reserva y fuente, tratamiento de muestras tardías, calibración sin escrituras redundantes, observación geométrica acotada y prioridad al mando. Sin motor adicional ni cambio deliberado de resolución/ABR ni órdenes de borrado de SourceBuffer.

Paquete exacto auditado: 151310 bytes. SHA-256 `11c82125e79ae27061b3ee0d0e126244c4912b828eb10191669c11b13a3e7525`. 20 grupos de regresión aprobados; 168 horas de simulación acumulada, no reproducción física; 2120 acciones comparativas en Chromium 79 y pruebas cortas de medios sintéticos. Validación prolongada en LG pendiente, no promocionada como estable. Las otras ramas y catálogo principal permanecen intactos.
