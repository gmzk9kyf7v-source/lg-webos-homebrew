# Segunda auditoría técnica — Epic Live LAB 0.1.1 (21/12/2026)

**Decisión: GO para continuar en LAB; NO-GO para promover a estable.** La
migración binaria ARM 1.1.38 está conseguida; la equivalencia física de
reproducción y recursos no está demostrada. Versiones 1.5.5 y 0.6.4 y
catálogo Homebrew excluidos de cualquier modificación.

## Hallazgos reproducidos y correcciones

| Ref | Caso verificado en LAB 0.1.0 | Corrección 0.1.1 y prueba |
|---|---|---|
| A01 | El estado de Auto quedaba en Saver al seleccionar manual y volver a Auto; tampoco se reiniciaba al cambiar la RAM total. | Persistencia de modo y total, reset atómico, un nivel cada dos arranques bajos; reintento nativo no suma. Estado antiguo migra de forma conservadora. |
| A02 | Full y Medium tenían efectivamente el mismo comportamiento. | Medium/Saver desactivan componentes NTP pesados sin cambiar buffers; opción classic reversible. El NTP completo aún no se importa. |
| A03 | cnrun lee 255 bytes de media.opts, LAB leía todo; valores contradictorios se resolvían de otra manera. | Snapshot acotado y gate estricto; archivo largo o contradictorio no activa opciones nuevas. No editar durante arranque. |
| A04 | HDR se autorizaba con coincidencias parciales de texto; podían existir claves duplicadas, anidadas o una respuesta tardía anterior. | Respuesta completa de consulta del mismo arranque, formato estricto, tamaño limitado y retorno explícito true; NDL nuevo requerido. Otra forma de respuesta puede provocar falso negativo SDR hasta medirla en LG. |
| A05 | cachetrim=saver podía reactivar una purga desactivada mediante mempressure=off. | Respeta umbral de desactivación 1 y mantiene opciones nativas por separado. |
| A06 | Una copia fallida podía cargar TV Tools desde el paquete de solo lectura y no publicar mem.json/hw.json. | Exige marcador/versionado, manifiesto exacto, archivos esenciales y escritura; fallo explícito antes de iniciar Chrome, perfil conservado. Enlace RAM y snapshot atómico imprescindibles. |
| A07 | Un hw.json ausente, corrupto, incompleto o bloqueado podía dar por existente el decodificador hardware; en webOS antiguo, el fallo borraba los datos Lite. | Estado conservador H.264/software hasta información válida; deadline 1.5 s y rechazo de respuesta tardía; conserva Lite/freeMB tras fallo NDL; worker distinto con misma clave y permisos. |
| A08 | browser.flags temporal o argumentos CLI podían redirigir el perfil de LAB al estable. | No reenviar flags temporales/arbitrarios; conserva target HTTP(S), fullscreen y flags empaquetados del motor verificado. |
| A09 | Configuración Dolby ambigua podía diferir del nativo. | Gate explícito, NDL nuevo y lista de códecs nativos; con duda conserva solo AAC/Opus anunciados. No asegura audio físico. |

Evidencia: LOCAL-TESTS-0.1.1.txt, verify.py, hardware-test.js y ejecución
del workflow de la rama. Se conservan byte a byte page.js, bridge.js,
auto-vod.js, vod-retry.js, live-policy.js, live-view.js, memory.js y
resto de scripts de reproducción. La delta de extensión se restringe a
bg.js, settings.js (capacidad por defecto), manifest.json y worker nuevo.
El código estable sigue congelado; no se modifican sus archivos ni la
lista de permisos. Las pruebas sintéticas no ejecutan el decodificador
ARM ni comprueban la calidad real en TV.

## Qué queda para completar la migración

1. **NTP ligero completo**: crear una variante empaquetada opt-in con
   navegación por mando, buscador según proveedor configurado, accesos
   locales y frecuentes opcionales; sin mostrar historial automáticamente.
   Probar el cambio y rollback, posibles overrides de extensiones de terceros,
   no borrar Preferences ni servicios de otros sitios. Medium/Saver actuales
   solo aligeran el NTP nativo.
2. **Programador de memoria**: no activar 0080 tal cual. Las pruebas del
   estudio detectan JSON rico de 139 bytes frente a límite de 128, muestra
   alta obsoleta y una transición 110→125 MiB que necesita liberar el
   estado low aunque la alarma nativa se filtre. Mantener el despertador
   de seguridad de 30 s; diseñar optimización de consultas de pestañas
   solo con invalidación de eventos, deadlines, reloj y watchdog. Probar
   muerte de sampler/worker, muestra futura, disco lleno, almacenamiento
   colgado y recuperación después de presión. No importar descarte
   upstream directo; conserva probes, reserva, cooldown y protección de
   reproducción de Epic. Un parche del gate nativo requeriría recompilar
   el motor y repetir la certificación de binarios.
3. **Perfiles/UI y persistencia**: controles en la interfaz propia, reinicio
   explícito para cambios de V8/NDL, preservar selección Lite manual,
   backup/import/export versionado sin pérdida de favoritos, configuración
   y extensiones. Un total inválido nunca debe autorizar descarte crítico.
4. **Pruebas físicas del motor**: instalación junto al estable y actualización
   0.1.0→0.1.1 conservando sólo el perfil LAB; cierre webOS, suspensión,
   retorno, mando, teclado, fullscreen, subida/bajada de volumen, cambio
   de app, renderer crash y reintento de cnrun. El motor nuevo incorpora
   cambios nativos que no pueden certificarse en Node/Linux. Comprobar
   espacio de instalación/descompresión y permisos Developer Mode.
5. **Formatos, HDR y sonido**: HLS live/VOD, DASH/MP4 si soportados, bitrate
   adaptativo, MSE discontinuidades, seek, pausas, subtítulos, red lenta,
   audio AAC/Opus, AC3/EAC3 estéreo/5.1 y receptor ARC/eARC si existe;
   ciclos SDR→HDR→SDR con un mismo códec; comparar sincronía A/V,
   mute, volumen, reanudación. Validar contenidos autorizados, sin
   cambios globales CORS/DRM; comprobar error 4 y fallback autorizados.
   Si el LG no soporta una modalidad, no habilitarla por fuerza.
6. **A/B de recursos**: comparar 1.5.5 y LAB baseline, luego una opción
   por vez: almacenamiento en proceso, Medium, Saver, navtrim,
   cachetrim, HDR, Dolby. No ejecutar dos navegadores a la vez. No
   asumir que bajar RSS por proceso equivale a bajar memoria total:
   medir MemAvailable, PSS/RSS árbol, swap, CPU, GPU/fallback,
   fps descartados, buffering y tiempo de arranque. Controlar mismo
   firmware, red, portal/stream, extensiones y calidad; repetir 5 arranques
   y 3 sesiones de cada caso. No recopilar URLs/cookies en informes
   públicos; revisar logs antes de compartir.
7. **Seguridad y salida**: el port conserva --no-sandbox y ajustes de
   aislamiento de 1.5.5 dentro del entorno webOS; no equivale al modelo
   de seguridad de Chrome de escritorio. Revisar parches, permisos y
   versiones upstream antes de promoción. Mantener lock del IPK y el
   CI de lectura; solo tras superar los criterios y autorización explícita
   del propietario preparar release y catálogo estable.

## Criterios propuestos de promoción (no son resultados medidos)

- Igual o mejor que estable: cero cierres/reinicios inesperados, ningún
  nuevo fallo repetible de sonido/imagen/CORS/seek, ninguna pestaña con
  vídeo activo descartada. Dos horas de directo + dos horas VOD como
  mínimo por candidato; sesión ampliada de 8 horas en la combinación final.
- Tiempos medidos con mínimo 5 repeticiones: no empeorar de forma
  reproducible inicio, tiempo al primer fotograma, tasa de buffering ni
  fps perdidos. Como umbral provisional, investigar >5% de empeoramiento
  sostenido de CPU/RAM/PSS, p95 de carga o latencia; si el hardware no
  permite medir GPU/frames, declararlo, no inventar números.
- Al menos una mejora repetible en memoria/fluidez y ningún empeoramiento
  de reproducción; activar una opción solo si pasa su caso individual
  y su combinación final. Si no, conservar configuración conservadora.
- Instalar/actualizar LAB sin eliminar estable; bloquear publicación
  estable si falla una prueba, falta una medida crítica o hay un riesgo
  nativo no resuelto. El usuario decide cuándo promover.

Fuentes de código: WebOS-Chromium
https://github.com/sarahahzub/WebOS-Chromium/tree/c383f9721b2aebfa71d5aafa1aa424e7a1cd8eba
(cnrun.c, run.sh, manifest y parches del estudio); baseline Epic Live
9d5995082a9b9dea5ac465654d780d72b9749fe6; LAB inicial
c1a4e2127f528ed75741fe9180b62165f30cf120. El estudio anterior y las pruebas
constrastan el cambio de contrato 0080, no se presupone que una novedad
de upstream sea automáticamente una mejora para nuestro navegador.
