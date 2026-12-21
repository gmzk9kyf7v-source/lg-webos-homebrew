# Epic Live — laboratorio de migración a WebOS-Chromium 1.1.38

## Revisión LAB 0.1.15 · 22 de diciembre de 2026

Chromium ARM 151.0.7922.108 mediante WebOS-Chromium 1.1.38. La revisión valida los iconos en la reparación de la extensión y diferencia los errores de codificación UTF-8 de los fallos de acceso a la lista HLS. El análisis local HLS emplea el mismo código que la aplicación.

- [Informe de la revisión](Chromium-LG/migration/validation/CI_0.1.15.md)
- [Construcción y pruebas](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/actions/runs/50924222503)
- [Diagnóstico HLS local](Chromium-LG/migration/validation/HLS_SIN_TV.md)

## Candidato LAB 0.1.14 · 22 de diciembre de 2026

El navegador y el lanzador LAB están empaquetados en la [ejecución 50921505374](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/actions/runs/50921505374). El navegador integra WebOS-Chromium 1.1.38 con Chromium ARM 151.0.7922.108 y Epic Live Tools 3.9.18. El catálogo conserva la edición azul 1.5.6, su lanzador 0.6.4 y LAB 0.1.11. La base congelada para construir LAB sigue siendo la 1.5.5.

- [Resultados, sumas, paquetes, respaldos 0.1.3 y 0.1.13 y tareas pendientes](Chromium-LG/migration/validation/CI_0.1.14.md)
- [Cambios de integración y fallos corregidos](Chromium-LG/migration/lab/AUDITORIA_0.1.14.md)
- [Opciones y funcionamiento del candidato](Chromium-LG/migration/lab/README.md)
- [Diagnóstico HLS local sin televisor](Chromium-LG/migration/validation/HLS_SIN_TV.md)
- [Comparaciones externas y validación física](Chromium-LG/migration/validation/PROTOCOLO_TVLG.md)

## Estudio inicial del 21 de diciembre de 2026

Las secciones siguientes documentan la situación al abrir el laboratorio. Las previsiones, los permisos y las tareas de aquel estudio pertenecen a esa fecha. El estado vigente figura en el informe enlazado arriba.

Esta rama (`epic-live-chromium-migration`) parte exactamente de Epic Live 1.5.5 y su lanzador 0.6.4. No modifica `main`, el catálogo de Homebrew ni `chromium-lg`, no crea etiquetas ni IPK, no cambia el motor de la versión estable y no migra datos de ningún televisor. Los flujos de publicación heredados se retiran únicamente del árbol experimental. El código y el catálogo heredados son una instantánea histórica de referencia, no un catálogo de pruebas; no añadir esta rama a Homebrew Channel.

**Auditoría ampliada:** [estudio técnico de integración 1.1.38](Chromium-LG/migration/ESTUDIO_INTEGRACION_1.1.38.md) · [inventario y resultados reproducibles](Chromium-LG/migration/study-evidence.json). 31 conflictos textuales, pruebas baseline correctas y contratos de memoria reproducidos. Sin cambios ejecutables del navegador ni publicación.

## 1. Base identificada
- Epic Live 1.5.5: `9d5995082a9b9dea5ac465654d780d72b9749fe6`; Epic+ TV (web) 0.6.4; catálogo estable verificado en `ede2b3ba69daa0738c664b1c30f00779a1b5805a`.
- Base actual del port: WebOS-Chromium 1.1.26. Candidato estable al 21/12/2026: **1.1.38** (20/12/2026), commit `c383f9721b2aebfa71d5aafa1aa424e7a1cd8eba`. No confundir la numeración del port con la versión mayor de Chromium: el README del código identifica Chromium 151. Verificar número completo y ABI del binario cuando se descargue.
- IPK candidato ARM: 118272872 bytes; SHA-256 `4bb9dd9088d05ed9eee22ebe51a2ee01b7ff4df1b3b48692026b484403031b29` (metadatos oficiales, todavía no comprobado mediante descarga del binario). Se fija en [upstream-lock.json](Chromium-LG/migration/upstream-lock.json), sin seguir automáticamente versiones futuras.
- Referencia de pruebas: LG 55NANO866PA / webOS 6.5.3 según nuestro README. Confirmar firmware, RAM realmente disponible, capacidad HDR y salida de audio en la TV antes de ensayar. La rama experimental webOS 3 no es el objetivo.

Fuentes primarias: [release 1.1.38](https://github.com/sarahahzub/WebOS-Chromium/releases/tag/v1.1.38), [release 1.1.28](https://github.com/sarahahzub/WebOS-Chromium/releases/tag/v1.1.28), [cambios 1.1.26 → 1.1.38](https://github.com/sarahahzub/WebOS-Chromium/compare/v1.1.26...v1.1.38), [README fijado](https://github.com/sarahahzub/WebOS-Chromium/blob/c383f9721b2aebfa71d5aafa1aa424e7a1cd8eba/README.md), [run.sh fijado](https://github.com/sarahahzub/WebOS-Chromium/blob/c383f9721b2aebfa71d5aafa1aa424e7a1cd8eba/source/package/run.sh), [índice de parches](https://github.com/sarahahzub/WebOS-Chromium/blob/c383f9721b2aebfa71d5aafa1aa424e7a1cd8eba/source/patches/INDEX.md). El historial compara diez commits y 23 rutas de archivo según la API; el estudio es estático y no certifica el comportamiento binario.

## 2. Qué aporta el port y cómo validarlo

| Área | Cambio upstream | Aplicación a Epic Live / riesgo |
|---|---|---|
| Audio | 0076: AC-3 y E-AC-3 mediante el decodificador LG en webOS 5+; incluye 5.1. | Valioso para películas y series. Ensayar AAC/Opus/PCM y Dolby con fuentes autorizadas, TV y salida eARC/óptica si procede. No presupone Dolby Atmos ni todos los formatos. |
| Imagen | 0077: HDR10/HLG en TV HDR y webOS 5+, detección con servicio webOS y protocolo nuevo con launcher nativo. | HDR con contenido local conocido; comparar SDR, paso SDR↔HDR, colores, brillo, VRR no objetivo. Dolby Vision no está soportado por el port; no confundir HDR con 4K. |
| Procesos | 0078: almacenamiento dentro del proceso del navegador; opción storage=separate. | Menos procesos, posible ahorro RAM; comprobar escrituras, almacenamiento local, cookies y bloqueo del proceso. |
| Limpieza | 0079: recuperación incremental tras abandonar ciertas páginas grandes; se evita cuando se reproduce multimedia. | No activar a ciegas: probar cambios de canal, ventanas, iframes y vídeo silenciado; no añadir otras purgas simultáneas. |
| Vigilancia | 0080: el binario filtra el despertador específico tvtools-pressure cuando RAM libre se considera suficiente. | No es compatible directamente con nuestro tvtools-discard; preservar las garantías de antigüedad y protección. Véase sección 3. |
| Inicio | MemProfile Full/Medium/Saver/Auto; página de nueva pestaña ligera y menos procesos (upstream informa ~45 MB menos al iniciar en su prueba, ~50 MB antes liberados al salir de YouTube con Saver). | Cifras de otro dispositivo/condiciones, no previsión del nuestro ni suma aritmética. Comparar perfiles y no imponer Saver al vídeo. |
| Cierre | Launcher y Chromium ligados al ciclo de vida; nuevo reintento acotado ante fallo de loader webOS 4.4. | Mantener browser/chrome y bin/run del mismo release por protocolo nativo; probar cierre, reabrir, pérdida de foco, no procesos huérfanos. |
| Mando | 0081: Back en pestaña nueva. | Probar primer Back, aviso de salida, OK, teclado, flechas, pantalla completa, botón de navegación y retorno al lanzador. |

## 3. Incompatibilidades verificadas en la lectura del código

### Críticas
1. **No sustituir todo run.sh.** Nuestro overlay incluye copia transaccional de únicamente TV Tools, recuperación de swap parcialmente ejecutado, perfil persistente, diagnóstico y protección de memoria. El run.sh nuevo, aunque conserva service workers web, ejecuta `rm -rf "$S/ext"` al actualizar TV Tools: borraría otras extensiones desempaquetadas de esa carpeta. Conservar nuestra copia/rollback y portar solo los cambios nuevos. La edición de Preferences para restaurar la página clásica debe limitarse al override propio y ser reversible; probar Preferences corrupto y extensiones de terceros.
2. **Contrato mem.json.** El original 1.1.38 escribe `availMB` solo; nuestro `readLiveMemory` requiere `sampledAt`, `totalMB` y `availMB` válidos, con antigüedad 0–20 s; además informa swap, CPU/GPU. El original usa cero si falta MemAvailable en el muestreo. Conservar nuestro muestreo atómico, datos ausentes como desconocidos, y diagnóstico bajo demanda.
3. **Alarma nativa exacta.** El parche 0080 identifica el ID `ikkplgnegbekkbamfelhaeahnaddgnma` y el nombre literal `tvtools-pressure`. Lee hasta 128 bytes y solo interpreta `availMB`; un dato alto pero caducado podría omitir avisos. Epic Live usa `tvtools-discard` cada 30 s, también para caducidad de pestañas y límites; no renombrarla sin separar funciones. Primero conservar mantenimiento previo. Después evaluar alarma de presión optimizada, alarma de vencimiento y vigilancia de baja frecuencia independiente; si se usa una muestra compacta separada, asegurar su invalidación al parar el muestreador. Verificar muestras largas, expiradas, incompletas, ausentes, cero, desfase de reloj, pausas, descarte protegido, bloqueo de renderer y recuperación. Si no se acredita equivalencia, dejar desactivada la optimización nativa de alarma.
4. **No mezclar protocolos nativos.** Candidato trae parches 0076/0077 y cnrun.c con mensajes de HDR y Dolby; tomar `browser/chrome`, `bin/run` y librerías de la misma IPK fijada. No combinar binarios 1.1.26 con 1.1.38. Revisión de `appinfo`, ejecutables ARM, ELF, dependencias, modo de permisos, symlinks, LSM/appId y socket bajo /tmp propio; comprobar hashes de todas las partes nativas no sustituidas respecto al candidato.
5. **No reemplazar TV Tools.** Upstream 2.7.1 y nuestro Epic Live Tools 3.9.5 comparten clave e identidad; no se deben cargar sus dos workers a la vez. Nuestra lógica iPhone/UA, DNR, HLS/VOD, protecciones, perfiles, backup, diagnósticos y UI debe seguir siendo la autoridad. Incorporar el contrato del port mediante integración selectiva. Conservar una única versión de worker, sus permisos mínimos y las excepciones de seguridad de las solicitudes; no desactivar CORS ni añadir permisos para sortear accesos.
6. **Dos perfiles con funciones distintas.** Epic Live `profile` (directo, rendimiento, calidad, economía, personalizado) define política audiovisual y límites; upstream `memProfile` (auto/full/medium/saver) gobierna el arranque y ahorro nativo. El antiguo `lite=on/off/auto` se traduce a saver/full/auto por upstream; necesitamos una migración explícita no destructiva, guardar elección y motivo de RAM como campos separados (no confundir `profile` raíz de storage con el perfil multimedia), preservar `settingsVersion:8` o migrarlo de forma versionada. `memReset` se consume una sola vez; cierre normal no cuenta como falta de RAM. Evitar que elegir un perfil de vídeo sobrescriba el nativo accidentalmente. Por defecto provisional del primer prototipo: no adoptar automáticamente Saver ni límites nuevos; medir Full y Medium antes.
7. **Reempaquetador y traducción no portables sin revisión.** repack.py fija SHA de 1.1.26, reemplaza ese literal en control y exige lista permitida de archivos y rutas; actualizar para el laboratorio con ID distinto y lista de sustituciones limitada, verificar metadatos/ELF/modos y licencias. No reutilizar el Spanish DataPack generado para una build diferente sin verificar en-US.pak, identificadores y coincidencia de donor; regenerar con locale_pack.py y fuente compatible o bloquear la compilación. No inferir que el hash de idioma anterior sigue siendo válido.

### Importantes
8. **Nueva pestaña**: upstream añade home.html, home.js, browser.png, override newtab y permisos search/topSites/favicon. Evaluar primero una alternativa ligera compatible con el branding y mando; no añadir estos permisos hasta justificar su utilidad y mostrar correctamente el historial local, ni reemplazar el buscador sin decisión explícita. Si se porta, auditar entradas URL y enlaces, favoritos, filtrado, foco y salida.
9. **Arranque y hardware**: integrar detección HDR, nueva política de caché y storage y loader retry con filtrado del perfil experimental. Activar cada mecanismo por separado; en particular, contrastar bandera V8 lite y límites de memoria, selección HLS, tasa de fotogramas, códecs y pausas, sin empeorar calidad automática. Mantener opciones de fallback reversibles en /tmp del ID experimental.
10. **Lanzador web**: Epic+ TV (web) 0.6.4 no es el cnrun nativo. El estable debe seguir apuntando solo a com.local.khronlive; comprobar contrato Luna `target` y `fullscreen` del nuevo navegador. Si se genera un lanzador de laboratorio, usar su propio ID y apuntar explícitamente al navegador laboratorio, nunca al catálogo main en pruebas. No cambiar las preferencias del lanzador estable.
11. **Seguridad y datos**: el port conserva --no-sandbox y limitaciones de aislamiento; no presentar el salto como actualización integral de seguridad. No copiar cookies, credenciales, sesiones o archivos LevelDB de un perfil real. Datos de prueba sintéticos; marcadores y ajustes exportables con consentimiento cuando toque. No reutilizar la ruta de perfil estable. Mantener uBlock Origin Lite como extensión independiente; no preinstalar ni cambiar filtros/seguridad. Respetar licencias y derechos de acceso.

## 4. Aislamiento futuro de pruebas
- Propuesta, todavía no implementada ni autorizada para instalación: navegador `com.local.khronlive.lab` y, si se necesita, lanzador `com.local.epicplus.tv.lab`, iconos visiblemente diferenciados, título Epic Live LAB.
- Separar data/profile, caché, /tmp/$ID, archivos de configuración y acceso a recursos; confirmar también la identidad de ventana webOS y del host de mensajes. Mantener la clave de Epic Live Tools dentro del perfil aislado si es imprescindible para 0080/host nativo; probar que los perfiles no se comparten ni se abren simultáneamente por error.
- No ejecutar las IPK estables y LAB a la vez durante medidas de rendimiento. Utilizar solo instalación manual tras autorización futura, sin publicar en catálogo de producción. No generar el mismo ID/versión que la estable para pruebas.
- Cualquier integración a la rama estable requerirá una decisión posterior, tras comprobaciones físicas, backup y prueba de actualización sobre un perfil sintético/poblado; el cambio definitivo conservará IDs existentes solo si es seguro.

## 5. Fases y puertas de calidad
| Fase | Entregable | Condición de avanzar |
|---|---|---|
| 0 — estudio (actual) | Esta rama, inventario, versión y hash de referencia, mapa de incompatibilidades | Aprobación para iniciar el prototipo; sin compilación. |
| 1 — baseline reproducible | Descarga del candidato oficial; verificación de tamaño, SHA-256, tag, arquitectura, AppInfo, binarios/ABI, licencias y lista de archivos; 18 suites JS de 1.5.5 más pruebas launcher y Python | Hash exacto, pruebas de baseline correctas, comparación reproducible y nada publicado. |
| 2 — arranque LAB | Adaptación selectiva de run.sh y empaque separado; TV Tools actual + binarios del candidato, con opciones conservadoras (almacenamiento separado, navtrim off, mantenimiento clásico, HDR/Dolby desactivados inicialmente, sin nueva pestaña ni Lite adicional) | Arranque/cierre/standby/relaunch, navegación y mando correctos, mismo contrato de vídeo/UA/CORS, datos aislados. |
| 3 — multimedia | Activación por bloques HDR/Dolby; verificación de HLS, reproducción autorizada VOD, listas malformadas, DRM sin bypass, cambio de canales, audio multipista, buffering, seek, pausas | Comparar SDR y HLS estables, verificar HDR y sonido reales; sin regresiones de audio/vídeo. |
| 4 — memoria | Introducir por separado almacenamiento interno, página ligera, perfiles RAM, navtrim y alarma de presión; instrumentación temporal de laboratorio sin telemetría añadida a producción | Benchmarks repetidos, datos reales, protecciones de reproducción y límite de RAM intactos; rollback cada componente. |
| 5 — candidato LAB | IPK manual claramente etiquetada, hashes, pruebas de instalación encima de una LAB previa y fallback; revisión del lanzador experimental | TV real: sesiones de 30 min y 4–5 h, varios arranques y cambios de aplicación; sin afectar al estable. |
| 6 — eventual producción | Revisión final, respaldo, prueba de actualización y autorización explícita | Solo entonces decidir numeración y publicación Homebrew. |

## 6. Matriz de regresión y medición
- Baseline A: Epic Live 1.5.5. Control B: Chromium 1.1.38 original. Candidato C: Epic Live LAB. Mismo TV, firmware, resolución, red, fuentes autorizadas y filtros; separar pruebas de inicio frío/caliente, directos, VOD, páginas ligeras/pesadas, SD/HD/4K si compatible.
- Registrar mediana/variabilidad de arranque, memoria total/disponible, RSS/PSS cuando accesible, swap, CPU, indicadores de GPU disponibles, fotogramas perdidos, buffering, errores HTML5, audio/vídeo, tiempo de recuperación, cambios de canal y latencia del mando. No confundir consumo total de la TV con consumo del proceso; si un indicador no está disponible, marcarlo como tal. Medir varios ciclos y repetir bajo las mismas condiciones; evitar porcentaje inventado.
- Reejecutar suites HLS y CORS (listas, rangos, bytes, cifrado, ausencia de permisos), backup/ajustes, política live, puntero, memoria y fallos, rendimiento, actualización interrumpida y launcher. Añadir casos de profiles/Auto, cambio de reloj, muestra caducada, alarmas nativas, salida limpia/forzada y protección del perfil estable.
- Criterio: todo lo automatizable pasa; sin regresión reproducible en reproducción, controles ni privacidad; cualitativos HDR/Dolby confirmados en TV compatible; cualquier bajada de calidad o aumento material de consumo requiere explicación y decisión previa. No prometer cero errores.

**No se ha descargado ni instalado el binario candidato aquí, ni se ha probado físicamente la TV. No se han calculado mejoras de RAM, CPU ni GPU para nuestro modelo.** El estudio prepara las decisiones para una futura autorización, no es una release.
