# Epic+LG 0.0.27 R5 — validación independiente

Catálogo Homebrew: https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/epic-lg-0.0.27-validacion/repo.json

IPK: 157.530 bytes; SHA-256 `b7b24265e12264edadf6238a1faf1c6d1018964cbd77b439da1606c1a9ea9f52`. Mismo ID y versión técnica para preservar instalación y calibración. La etiqueta R5 aparece en arranque y diagnóstico. Homebrew puede requerir instalación encima si no ofrece actualizar una versión igual.

R5 distingue HLS nativo probable, MSE sin gestor, fuente blob no vinculada, HLS.js sin verificación y HLS.js compatible con métodos auditados. Solo el último caso con propiedad, pistas y nivel verificados permite ajustar el búfer. No cambia motor, fuente, códec, ABR ni resolución. El volumen es aproximado y no equivale a RAM.

Auditoría y resultados: `EpicPlus-TV-Lite-Compat-LAB/0.0.27/AUDITORIA-0.0.27-R5.md` y `RESULTADOS-0.0.27-R5.json`. La validación física prolongada en LG y del proveedor Epic está pendiente.

R4 permanece disponible en el commit `2486fc472f519dc542db166852d1069a03bff63e`. No se añade ni se restaura ninguna aplicación LAB en el catálogo.
