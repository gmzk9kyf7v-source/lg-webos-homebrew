# Epic+LG 0.0.14 — auditoría del paquete
Fecha: 2026-12-28. Paquete exacto: 99,114 bytes, SHA-256 `ec3347afca9c559989c3e664b4c24a428293791baee5605385798fd5ea66d9f6`.

## Cambios
- Confirmación rápida: reconciliar flechas pendientes antes de OK y respetar los eventos nativos/cancelados, con protección frente a clic obsoleto y confirmación duplicada. Cola acotada.
- Rueda: comprobar alcance del diálogo y visibilidad de los elementos antes de efectuar el fallback.
- Índice de rejilla débil y validado contra el DOM vivo; se invalida si cambian los índices.
- Diagnóstico: visibilidad considerando ancestros y recortes; los datos de vídeo oculto se identifican explícitamente. Amarillo conserva la acción de centrar un reproductor desplazado fuera del área.
- Observador secundario: desconexión en ocultación/freeze/pagehide, reanudación y revisión al volver.
- Inicio: retener 12 min de protección para intentos incompletos/fallidos, 90 s para preparaciones confirmadas. La confirmación del servicio no prueba un cierre limpio remoto; tres aperturas muy rápidas todavía pueden aplicar protección.
- Servicio: un único reintento de verificación de URL del mismo inspector por timeout específico, con cierre si se pierde el objetivo, cambia de origen o vuelve a fallar. No reengancha ni reinicia la aplicación.
- Sin cambios en códecs, resolución, ABR, fuentes, búfer, CSS de reproducción ni permisos.

## Pruebas sobre la IPK final
- 35 grupos automatizados, todos pasados. 36 pruebas del controlador y 9 de ciclo de vida (Node 8.12); 39 de inicio; 18 de perfil y evidencia multimedia; 72 combinaciones dirigidas del mando (36 por motor); 23 de replay con CPU x4; 4 casos de rueda de auditoría; 6 casos de diagnóstico/amarillo, 4 casos de cambios de índice. También se probaron fullscreen nativo en motor moderno, capacidad y compatibilidad moderna.
- 1,060 acciones de navegación (530 por motor), sin fallo registrado. Percentil 95 durante estrés: 40.3 ms Chromium 79 y 37.7 ms Chromium moderno.
- 12,000 reemplazos de carátulas en V8 acotado: memoria JavaScript final 1,883,384 bytes, 13 nodos, 60 listeners; recolección forzada exclusivamente en el banco de pruebas. No es RAM de webOS.
- Catálogo de más de 1,300 carátulas, cambios de resolución 720p/4K, búsqueda, canales, reparentado, liberación de referencias, 9 comprobaciones pasadas.
- Ocultación simulada: 12 lotes de 2,400 mutaciones; cero callbacks/registros en ambos observadores; geometría correcta al reanudar.
- Paquete exacto: 180.104 s reproducción 1080p por MSE VP8, CPU x2, 4,503 frames / 4 descartes, 45 appends, 34 removes, sin errores, fuente/resolución/rate/mute conservados. Prototipo previo con misma lógica multimedia: 300.164 s, 7,504 frames / 12 descartes, sin errores; no corresponde al binario final.
- Hash, identidad y versión del paquete, icono, servicio, manifiesto y estructura del catálogo validados localmente. Otros dos paquetes LAB sin cambios.

## Límites
Pruebas con Chromium y fixtures controlados, no emulador oficial ni televisor LG físico; no validan reproducción de emisiones reales, hardware decodificador, RAM total, autenticación, ni estabilidad durante horas. Las cifras de fluidez dependen de la máquina y la carga. No se afirma compatibilidad nueva con webOS 4.0. El foco puede perderse nativamente si la web retira/mueve el nodo seleccionado; el test de índice valida el índice después de restablecer el foco, no fuerza la recuperación de un foco que el sitio decidió retirar.
