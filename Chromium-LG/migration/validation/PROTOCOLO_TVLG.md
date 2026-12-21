# Validación A/B de Epic Live en TVLG

El [candidato LAB 0.1.14](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/actions/runs/50921505374) emplea WebOS-Chromium 1.1.38 con Chromium ARM 151.0.7922.108. El catálogo conserva la edición estable 1.5.6 y LAB 0.1.11. Estas herramientas externas no modifican el IPK, los indicadores nativos ni la reproducción. Solo se ejecutan a petición. Los datos de prueba son simulados.

Para revisar el caso de VOD antes del ensayo físico, consulta el [diagnóstico HLS sin televisor](HLS_SIN_TV.md).

## Objetivo y hallazgo

El muestreador v2 calcula RAM/swap/CPU sin conocer si otra edición está abierta. Además su resumen global puede incluir periodos en que el navegador medido no existe. Esto es válido como resumen descriptivo del sistema, pero no suficiente para decidir la migración. V3 registra el número de procesos detectados del ejecutable exacto de la **otra** edición; su comparador descarta conclusiones si se detecta solapamiento, falta navegador, faltan muestras o los ensayos no son equivalentes. Conserva v1/v2 para lectura; tres argumentos al colector siguen emitiendo v2, cuatro generan v3. La medición es opcional: solo consume tiempo del muestreador cuando se ejecuta.

Una observación de cero procesos de la otra edición no prueba ausencia fuera de las muestras o si el kernel restringe los enlaces /proc/PID/exe. Confirmar cierre real (no solo ocultar la app) y visibilidad del proceso en la sesión SSH con permisos normales; no desactivar seguridad ni exigir root. Confirmar que no hay actualización o sustitución de ejecutables durante la medición. No ejecutar dos navegadores para provocar presión.

## Preparación

1. Obtener la versión LAB 0.1.14 verificada y hacer una actualización normal sobre el mismo ID negro **cuando se autorice su publicación/instalación**. No desinstalar LAB 0.1.11 ni azul; mantener copia de seguridad previa compatible. Confirmar iconos, sesión, favoritos, ajustes, bloqueador, lanzador, inicio y salida.
2. Anotar en papel o en un registro local: modelo LG, versión webOS, etiqueta de contenido sin URL/token, versión de Epic Live y motor, modo de memoria/maintenance, resolución real, FPS, bitrate/códec si disponibles, pista de audio, si uso HDR/SDR, tipo de red y fase de sesión (frío o caliente). En la primera comparación, mantener experimentos LAB desactivados como vienen de fábrica y no cambiar parámetros de calidad. Cualquier ajuste voluntario requiere una prueba comparativa independiente.
3. Ejecutar Resource Monitor y las mismas mediciones en ambos ensayos, no añadir herramientas diferentes a uno solo. Verificar que todas las muestras se toman mientras el contenido avanza; si se cierra la app o hay fallo, registrar la incidencia.
4. Para aislar el efecto del mantenimiento adaptativo usa dos sesiones independientes de la misma versión LAB. Primero el modo clásico y después el adaptativo. Confirma cuál está activo desde **Comprobar estado**. No cambies otros parámetros.

## Colector fuera de la aplicación (opcional)

Transferir a una carpeta de trabajo autorizada del TV el archivo `measure-webos.sh`. Ejecutar desde la shell **del televisor**, no desde la shell local del Mac. Verificar las rutas reales de instalación: no adivinar directorios. Los ejemplos usan las variables `STABLE_CHROME` y `LAB_CHROME`, que deben apuntar a los ejecutables existentes de cada app; el script comprueba la identidad del proceso por inode, no lee argumentos, URLs, perfiles, archivos de reproducción o red.

### Sesión mínima de una hora de directo

```sh
# Con solo la versión azul abierta y reproduciendo el contenido acordado:

sh measure-webos.sh "$STABLE_CHROME" 10 361 "$LAB_CHROME" > stable-directo.tsv

# Cerrar realmente la azul, abrir LAB y reproducir exactamente el mismo contenido:

sh measure-webos.sh "$LAB_CHROME" 10 361 "$STABLE_CHROME" > lab-directo.tsv
```

361 muestras con intervalo 10 s nominal cubren aproximadamente 60 min desde primera a última; el tiempo real se mide con /proc/uptime. No usar simultáneamente ambas apps. Los 3 argumentos antiguos siguen funcionando, pero su salida v2 no puede certificar un par.

### VOD largo (5 horas, ejemplo)

```sh
sh measure-webos.sh "$STABLE_CHROME" 30 601 "$LAB_CHROME" > stable-vod.tsv
# Cerrar azul y repetir en LAB, mismas condiciones:

sh measure-webos.sh "$LAB_CHROME" 30 601 "$STABLE_CHROME" > lab-vod.tsv
```

601 muestras con intervalo 30 s cubren aproximadamente 5 h. El límite de 720 muestras permite este ensayo sin aumentar el trabajo del colector. Si finaliza antes o falla, conservar el resultado y anotar incidencia, no forzar completar. Un ensayo de tres horas puede usar 361 muestras a 30 s. No usar este script para registrar actividad de otros programas.

### Comparación local en Mac (Python 3)

Copiar solo los TSV generados y los dos scripts Python de esta carpeta al Mac. Ejecutar en la carpeta local. `--same-conditions` es una declaración manual, no algo probado por el analizador; utilizarla únicamente tras comprobar que ambos ensayos reproducían el mismo contenido en calidad y condiciones iguales.

```sh
python3 measure-summary.py stable-directo.tsv
python3 measure-summary.py lab-directo.tsv
python3 measure-compare.py stable-directo.tsv lab-directo.tsv --min-minutes 60 --same-conditions > comparacion-directo.json
python3 measure-compare.py stable-vod.tsv lab-vod.tsv --min-minutes 300 --same-conditions > comparacion-vod.json
```

### Comparación opcional del mantenimiento dentro de LAB

Genera dos TSV v3 distintos con la misma orden de muestreo de LAB. Conserva la etiqueta lab en los dos ficheros. El segundo ejecutable observado sigue siendo la edición azul. Al usar las dos opciones finales declaras que has comprobado tanto las condiciones como el orden clásico y adaptativo. El recolector no lee el perfil y no puede deducirlo.

```sh
python3 measure-compare.py lab-clasico.tsv lab-adaptativo.tsv --min-minutes 60 --lab-maintenance --same-conditions > comparacion-mantenimiento.json
```

El resultado expresa adaptativo menos clásico. El comparador rechaza el mismo archivo, copias de las mismas muestras y comparaciones sin ninguna métrica del navegador con cobertura suficiente. Cada archivo se limita a 16 MiB. Se comprueba la sintaxis de los contadores sin interpretar exponentes, signos o separadores como datos válidos.

### Reglas para los dos tipos de comparación

El comparador exige duración suficiente, intervalos nominales iguales, duraciones reales dentro de 5% o dos intervalos, reloj monotónico con tolerancia (0,8–1,5 veces intervalo + 1 s), navegador presente en todas las muestras, ausencia de solapamiento **detectado**, observación de ambos ejecutables, RAM total comparable, modo indicado explícitamente e input completo. Un campo métrico necesita ≥90% de cobertura en los dos ensayos antes de calcular diferencias. Estas son reglas conservadoras de calidad de medición, no umbrales universales de rendimiento. Salida 2 si par no elegible; no devolver deltas para pruebas rechazadas. Las tasas usan tiempo de actividad del sistema; resets y datos ausentes no se imputan a cero. CPU con rotación frecuente de procesos puede quedar no comparable. Se reportan mínimo y p05 de RAM disponible junto a otras medidas, no solo el p95.

## Hoja de observación de reproducción (completar manualmente)

Registrar las dos sesiones, sin nombres de listas/credenciales/URLs si no se desea compartirlos.

| Prueba | Estable 1.5.6 | LAB 0.1.14 |
|---|---|---|
| Fecha / hora / modo frío o caliente | | |
| Resolución real / fps / codec / bitrate | | |
| Tiempo hasta primer fotograma | | |
| Fotogramas totales / perdidos al inicio | | |
| Fotogramas totales / perdidos al final | | |
| Pausas involuntarias / esperas (cantidad y duración) | | |
| Pantalla negra / errores / cierre inesperado | | |
| Cambios consecutivos de canal y audio | | |
| Pausa/reanudación y saltos inicio/mitad/final en VOD | | |
| Pantalla completa / puntero / mando / subtítulos | | |
| Retorno de una interrupción de red cotidiana | | |
| SDR / HDR / H.264 / HEVC / audio Dolby si compatibles y disponibles | | |
| RAM disponible mínima / mediana / swap ocupada / páginas swap/s / PSI si disponible | | |
| Sesión / favoritos / extensiones / launcher después de actualizar | | |

Cuando se dispone de contadores de vídeo acumulados, comparar los incrementos de fotogramas perdidos / fotogramas totales del mismo elemento y sesión. No usar diferencias si los contadores reinician o si cambia el medio. A igual calidad, valorar fluidez real, errores y tiempos de espera antes que un descenso de RSS. No provocar fallo de red o presión de memoria en sesiones de uso importantes; probar estos eventos en sesiones autorizadas. Si los resultados discrepan, repetir ensayos con orden invertido y mismas condiciones. La duración declarada HLS (diagnóstico de LAB 0.1.14) solo describe las listas. Para el título real que daba pantalla negra, hacer **Comprobar vídeo ahora → Diagnosticar HLS sin reintentar**, registrar tamaños, duración declarada, segmentos, rangos y mensaje nativo sin URL o token. No asumir que subir buffers arregla CORS/origen.

## Criterios de promoción de azul

- Paquetes aislados y pruebas de integración verificados para 0.1.14 mediante [la ejecución de construcción](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/actions/runs/50921505374).
- Instalación física sobre LAB anterior, persistencia, arranque y recuperación compatibles; no desinstalar ni prometer downgrade.
- Pruebas representativas en TVLG: mismas características de vídeo, sin nuevas pantallas negras, tirones, fallos de audio, cierres o regresiones de navegación. La comparación de recursos no valida por sí sola el playback.
- Clasificación y resolución de la incompatibilidad HLS real o delimitación comprobada al proveedor autorizado. No desactivar CORS, aislamiento ni guard.
- Evidencia reproducible de RAM/CPU/swap, con resultados sin atribuir tasas globales a Epic Live. 590 MB de swap ocupada no demuestra fuga. Si el nuevo motor no mejora memoria pero no empeora fluidez, decidir conscientemente si las otras ventajas justifican migrar.
- Compatibilidad NDL/GPU/codec/HDR/audio en el hardware pertinente. Las pruebas de Chromium de escritorio no certifican la LG.
- Solo tras las puertas anteriores, construir una nueva versión azul sobre IDs actuales, validar Homebrew y la ruta de recuperación, con aprobación antes de publicar.

## Interpretación de resultados

El campo `eligible_resource_comparison` indica si el par satisface reglas de medición, no si la migración ha pasado. El campo comparison identifica la resta. Los resultados predeterminados son LAB menos estable. Con --lab-maintenance se calcula adaptativo menos clásico, en las unidades de cada métrica. Swap y PSI globales no identifican a Epic Live como causa; RSS suma páginas compartidas y no representa PSS. No se fabrican valores para GPU, calidad de vídeo o latencia: revisar manualmente. Cero detectados no certifica que otro navegador no se ejecutase fuera de muestra o en un proceso no visible.
