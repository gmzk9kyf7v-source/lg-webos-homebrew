# Resultado estructural C01R, 31/12/2026

La variante reconstruida C01R no se promociona. La 0.0.32 productiva permanece intacta. Las nuevas mediciones son reproducibles y no se mezclan con las mediciones de la candidata anterior no conservada byte por byte.

## Matriz ABBA (Chromium79, CPU emulada 2×, 5 resoluciones)
Cuatro ejecuciones: 110 acciones normales y 126 de estrés exactamente en cada una (944, todas correctas), cero excepciones y geometría idéntica. Mediana de dos repeticiones por variante, filtro provisional +10%:

|Métrica|032|C01R|Diferencia|
|---|---:|---:|---:|
|p95 navegación normal|50,4 ms|45,65 ms|−9,42%|
|p99 navegación normal|71,5 ms|49,1 ms|−31,33%|
|p95 estrés|54,1 ms|62,85 ms|**+16,17%**|
|p99 estrés|69,0 ms|83,0 ms|**+20,29%**|
|JS acumulado estrés|1,1663 s|1,4820 s|**+27,07%**|
|Layout acumulado estrés|0,23228 s|0,25738 s|**+10,81%**|
|p95 hasta frame estrés|66,15 ms|71,0 ms|+7,33%|
|Heap post-GC|2503916 B|2510828 B|+0,28%|

**Bloqueo de promoción por 4 métricas.** El ensayo dirigido de 1.500 carátulas ocultas sí prueba la causa estructural: en 12 cambios de sección, 032 hace 12 consultas documentales con 19.356 coincidencias y 12 locales con 246; C01R cero consultas documentales adicionales y 48 elementales con 246 coincidencias. Las coincidencias no son todas ocultas ni objetos únicos. Tiempo JS en esa prueba instrumentada .230/.089 s, ilustrativo, no CPU física. No se toca resolución ni la lógica de carátulas de la web. Ahorro de enumeración no implica mejora de latencia global. Con sólo 180 añadidos el umbral de catálogo grande de C01R puede no estar activo; no atribuir automáticamente toda la regresión a C01.

## C04: atribución de la latencia
Perfil independiente de 24 OK exactos cada uno, Películas/Buscar, mutaciones controladas, Chromium 79 y 2×. La traza correlaciona marcas de entrada, click, siguiente frame con eventos/tareas y perfil por muestreo. 032 peor click 64,2 ms, C01R 90,5 ms. C01R Buscar (90,486 ms): ~21 ms de muestras en `matches` dentro de `Rn` (función fuente `applyRatioSlice`), TimerFire 41,689 ms; Películas (86,418 ms): ~30,27 ms de muestras en `closest` dentro de la misma función y TimerFire 40,8 ms. En 032 también aparecen `getBoundingClientRect` en la validación del foco y temporizadores de `Rn`. Las duraciones anidadas no se suman como CPU, los muestreos no son medición exacta. La asociación con la espera de OK está demostrada en este fixture, no explica todos los picos ni el fallo de reproducción del televisor.

Al inspeccionar el fuente oficial se comprueba que la protección de OK utiliza un temporizador de 35 ms después de keyup (`finishPendingOK`/`finishOrderedOK`). Aunque la fase de geometría tiene presupuestos, su continuación `applyRatioSlice` puede empezar justo en esa ventana y retrasar la confirmación. El motor puede tardar más que el presupuesto cooperativo en una llamada DOM.

Nueva intervención **C04** separada de C01R, parte de 032 exacta, empaquetador original: aplazar 40 ms sólo la continuación de geometría de catálogo cuando hay OK pendiente, ordenado liberado o pulsación reciente hasta 100 ms. No se modifica la confirmación, el debounce, la prioridad de vídeo, el búfer o calidad. Requiere prueba de ausencia de duplicados, pulsaciones mantenidas, no inanición de geometría y ABBA independiente. IPK experimental 164808 B, SHA256 `d3f9cc47291162beb8f5a153676db095ad2d96185af687c68fe96e3974a4aab4`. No publicar.

Los perfiles son archivos de laboratorio, no medidas de reproducción LG. No se recuperaron los archivos locales de la sesión anterior; la rama conserva ahora parches, scripts y resultados de esta sesión. El resultado previo de C02 (poda de foco) no se mezcla con C04; se conserva el foco original de 032, no se reintroduce la variante LAB ni se modifica el HLS nativo.
