# Epic Live LAB 0.1.2 — tercera fase de migración (21/12/2026)

**GO para continuar en LAB; NO-GO para promoción estable.** Motor ARM
WebOS-Chromium 1.1.38 fijado por SHA-256; congelados navegador 1.5.5,
lanzador 0.6.4, rama HLS/CORS y Homebrew. LAB conserva ID independiente,
actualiza los propios IPK 0.1.1 a 0.1.2. Solo artefactos de CI.

## Problemas detectados y cambios
- El filtro nativo 0080 puede ignorar información rica y obsoleta. No se
  activa: la alarma de presión permanece cada 30 s. LAB añade opción
  `maintenance=adaptive` (por defecto classic). Consulta siempre en caso
  de presión baja/alta incierta, RAM <140 MiB, arranque, sesión no
  verificada, vencimiento, cambios en configuración/pestañas, cambio de
  reloj o disponibilidad incompleta de eventos. Solo omite una consulta
  frente a datos saludables, instantánea completa reciente sin candidato,
  y siguiente vencimiento posterior. El cache es volátil; tras suspensión
  del worker se exige una consulta nueva. Pérdida/demora de eventos no
  puede omitir dos ciclos consecutivos: watchdog máximo 60 s entre
  consultas periódicas en condiciones normales.
- Las lecturas de pestañas y session storage podían bloquear indefinidamente
  la cola serial de mantenimiento. Deadline de 1.5 s para lecturas (también
  en classic); consulta fallida no autoriza descarte y no impide publicar
  presión. Una lectura tardía no modifica la decisión. No se pone timeout
  a escrituras ni al descarte: su resultado tardío es mutable y puede
  causar carreras. Una escritura/descarte que nunca termina puede aún
  bloquear el trabajo serial; estudiar cuarentena y recuperación persistente
  sin autorizar otra acción destructiva hasta resolver la anterior. 
- La página NTP completa de upstream requiere override de pestaña y
  permisos adicionales. LAB crea un inicio local propio opt-in
  `startpage=lite` que respeta el target directo, fullscreen y restauración
  personalizada de Chromium. Un enlace en ajustes permite abrirlo
  manualmente aun sin la opción. No se cambia ni se borra Preferences,
  no se registra chrome_url_overrides y el NTP de nuevas pestañas sigue
  siendo el de Chromium. Retirar opción para volver a la página nativa.
- Inicio ligero construido con HTML/CSS/JS local, icono existente, sin
  contenido remoto, iconos descargados, acceso a historial, sugerencias,
  animaciones ni actividad de red automática. Dirección HTTPS o búsqueda
  explícita; proveedores seleccionables DuckDuckGo (predeterminado de la
  página), Google y Bing. No cambia el buscador nativo. Acceso al portal
  usado por el lanzador y hasta seis accesos personales locales. Las
  operaciones serializadas del worker comprueban remitente e inputs,
  evitan pérdidas por dos pestañas y no escriben settings ni marcadores
  nativos. No se ejecutan URLs no HTTPS ni se envían URLs malformadas
  con credenciales al buscador. Navegación con foco/teclado y flechas,
  sin interceptar los campos editables. Conserva permisos del navegador.
- La capacidad de hardware, los perfiles y el gate HDR/Dolby reforzados en
  0.1.1 se conservan. Se publica la opción maintenance en hw.json del
  mismo arranque; una respuesta inválida mantiene classic. La pérdida de
  hardware conserva configuración de mantenimiento y Lite.
- Scripts page.js, bridge.js, live-policy.js, live-view.js, memory.js,
  auto-vod.js y vod-retry.js idénticos al estable. Las partes no
  relacionadas del worker se comparan byte a byte; solo cambia el
  mantenimiento, lecturas acotadas, configuración de capacidades y
  administración de accesos locales. Misma clave, permisos y host permissions.

## Evidencia
- 10 ciclos sintéticos normales con pestañas tranquilas: classic 10
  consultas, adaptive 5; ambos 10 lecturas RAM, 0 descartes. Es una
  reducción de 50% de consultas en ese escenario, no de CPU/RAM/GPU.
- Pruebas de eventos de pestañas, edad vencida, RAM desconocida/baja,
  histéresis 110→125 MiB, hora cambiada, ausencia de evento, protección de
  pestaña en reproducción, query/session read bloqueados y respuesta tardía.
- Inicio: validación URL y búsqueda, permisos inalterados, aislamiento
  remitente, concurrencia de accesos, error de escritura, navegación foco,
  rechazo de credenciales, no tráfico ambiente. Prueba Node con DOM
  simulado; el binario Chromium de escritorio del entorno local no estaba
  disponible para una prueba visual real. Pendiente verificar pantalla,
  mando y teclado físicos y la carga inicial de URL chrome-extension
  en el port ARM. En caso de fallo, desactivar startpage=lite o usar
  el inicio manual desde ajustes.
- 18 suites originales de regresión, pruebas LAB 0.1.1, pruebas nuevas
  (maintenance y home), HLS sintético FFmpeg, actualización y fallos de
  copia heredados, integridad IPK. Ver LOCAL-TESTS-0.1.2.txt y CI.

## Lo que falta
1. Validar físicamente 0.1.2 vs 1.5.5 con configuración conservadora;
   instalar/actualizar sin desinstalar estable, inicio directo y
   cierre/reanudación, mando, teclado, fullscreen, cambio de apps.
2. A/B solo maintenance adaptive; comprobar eventos de pestañas reales
   y rendimiento del worker/CPU, recuperación de alarmas tras suspensión,
   ausencia de descarte de vídeo activo. Resolver bloqueo de escrituras
   o descartes pendientes con una política fail-closed y pruebas de
   persistencia; decidir si el filtro nativo merece recompilar Chromium
   o es preferible el adaptador seguro. No es requisito importar cada
   parche si perjudica a Epic.
3. Probar inicio ligero real; NTP de cada pestaña nueva, buscador nativo
   por defecto y sitios frecuentes/favicon opcionales permanecen
   pendientes. Implementar override reversible sin modificar preferencias
   de otros proveedores; si el beneficio no compensa su riesgo,
   mantener la página de inicio opcional actual.
4. Integrar controles gráficos de perfiles y opciones, reinicio explícito,
   importar/exportar ajustes LAB y accesos con schema compatible.
   Mantener perfil Lite manual prioritario; no copiar contraseñas ni
   cookies entre IDs automáticamente.
5. Validar, uno por uno, storage in-process, navtrim, cachetrim, perfiles
   Auto/Medium/Saver, Dolby AAC/Opus/AC3/EAC3 y HDR SDR→HDR→SDR, NDL
   viejo/nuevo y GPU real. Continuar con fuentes legales HLS live/VOD,
   DASH/MP4 si soportados, seeks, subtítulos, red lenta, arranque, memoria
   baja, recuperación, pausa y reanudación; comparar buffering y frames.
6. Repetir pruebas físicas como en AUDITORIA_0.1.1.md: cinco arranques,
   tres sesiones comparables, dos horas directos, dos horas VOD y una
   sesión final de ocho horas con opciones aceptadas. Medir RAM/PSS,
   swap, CPU, GPU/fallback, tiempo al primer fotograma y errores.
   No abrir simultáneamente las dos versiones para medir.
7. Seguridad: conservar CORS autorizado, ninguna desactivación global
   nueva; el port heredado usa --no-sandbox y aislamiento reducido de
   sitios, no equivale a Chrome de escritorio. Revisar cambios de
   upstream y compatibilidad real de webOS. Solo si los resultados
   demuestran igualdad o mejora sin peor reproducción y el propietario
   autoriza promoción, crear release y actualizar Homebrew estable.

Base previa: 5d2de3450eff163548bc050887ebaf68230dbbc5; congelación estable:
9d5995082a9b9dea5ac465654d780d72b9749fe6; upstream
c383f9721b2aebfa71d5aafa1aa424e7a1cd8eba. Referencia público Chrome sobre
permisos opcionales: https://developer.chrome.com/docs/extensions/reference/api/permissions.
