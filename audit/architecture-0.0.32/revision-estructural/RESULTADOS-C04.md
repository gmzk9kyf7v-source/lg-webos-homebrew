# Decisión C04 — 31/12/2026
C04 parte de la IPK publicada 0.0.32 exacta, sin C01 ni C02 y usando el empaquetador original. Sólo aplaza 40 ms la continuación de geometría cuando se está confirmando OK en catálogo, con ventana limitada de tecla mantenida. Objetivo: evitar trabajo geométrico en la guarda de 35 ms de OK, cuya superposición se documenta en las trazas de C01R y 032.

## Resultado de aceptación (ABBA independiente, C/D; no elegir sólo la mejor repetición)

|Métrica|032 (mediana)|C04 (mediana)|Cambio|
|---|---:|---:|---:|
|p95 navegación normal|46,3 ms|57,05 ms|+23,22%|
|p99 navegación normal|52,2 ms|82,75 ms|+58,52%|
|p95 estrés|54,85 ms|84,85 ms|+54,69%|
|p99 estrés|75,5 ms|144,6 ms|+91,52%|
|p95 hasta frame estrés|65,3 ms|94,55 ms|+44,79%|
|JS acumulado|1,24561 s|2,13556 s|+71,45%|
|Layout acumulado|0,22665 s|0,37843 s|+66,96%|
|Heap post-GC|2508280 B|2508560 B|+0,01%|

**C04 rechazada: siete métricas fuera del filtro provisional +10%.** 944 acciones de cuatro ejecuciones, sin errores ni pérdida de objetivo, geometría idéntica en cinco resoluciones. En C04 C los peores eventos son flechas de Películas 228,3 y 171,0 ms y Canales 140,7 ms. En D son cambios de sección Buscar 122,7 y Perfil 118,2 ms y flecha Películas 92,4 ms. La prioridad temporal del OK no resuelve el coste total; es compatible con desplazamiento de carga/variabilidad de ejecución, pero la pila de estos eventos extremos no se registró en la matriz sin instrumentación y no se atribuye de forma definitiva la regresión a acumulación. No se repite otra modificación de temporizadores por hipótesis. No se elimina protección de OK, no se toca reproducción.

### Regla de continuación
El problema de raíz demostrado se concentra en el trabajo de adaptación propio durante la interacción: enumeración redundante del catálogo oculto, coste de cortes geométricos y coincidencia con confirmación. A partir de aquí, no optimizar por conteo. Obtener una atribución de CPU por pila y fase en las flechas y cambios de sección que quedan, medir edad de trabajos pendientes y duración real máxima de operación DOM indivisible, y distinguir JS de layout, pintura, GC y planificación del navegador. La siguiente intervención debe reducir el coste del trabajo, no desplazarlo con otro temporizador. Como las dos candidatas de esta sesión no superan criterios, no se crea ni publica una versión nueva. Mantener el 032 real para comparar con la LG.

### Integridad
IPK C04 local 164808 B, SHA256 `d3f9cc47291162beb8f5a153676db095ad2d96185af687c68fe96e3974a4aab4`, conservando el ID/versión de base, no distribuir. 8 configuraciones con longitud máximo 98158 UTF-16 y margen 146. Sólo cambian las dos copias del JS de adaptación; búfer, código de foco, empaquetador, reproductor y visuales intactos. C01R superó 37/37 pruebas funcionales ya con fixtures preparados, incluido soak sintético 90 s: 2269 frames de avance, 9 descartes (0,40%), no recarga. Sus simulaciones 6h/12h/24h y 1500 generaciones no equivalen a LG física. C04 queda descartada por latencia antes del conjunto completo de regresión; ejecutar controles dirigidos, guardar también los fallos de arnés y no proclamar aprobación.

### Perfil posterior (instrumentado, no entra en matriz)
032 B: 24 OK exactos, mediana click 51,66 ms, máximo 75,61 ms, TimerFire mediana 7,98 ms. C04 B: 24 OK exactos, mediana click 47,26 ms, máximo 63,82 ms, TimerFire mediana 3,77 ms. Esto sí acredita mejora de esa operación en el ensayo dirigido, no del recorrido completo. La primera pasada del analizador intentó abrir su propio JSON de resultados como traza; corregido el filtro de archivos y procesadas las cuatro trazas, sin alterar sus datos. La mejora local no extrapola a CPU del TV.

### Regresión funcional y corrección del ensayo
C04: 8/8 controles dirigidos (presupuesto, búfer, guardia directo, CSS, ráfagas observador, lifecycle de mando, 100 cambios de fuente 480×270/720p y 23 aserciones replay de mando). No se repiten las 37 pruebas completas porque la intervención ya está rechazada por rendimiento. El primer ensayo combinado de 36 OK y 200 invalidaciones falló idénticamente en base y C04: exigía 1,6 s sin confirmar asentamiento inicial. Se preserva el script/log original y se repite con comprobación previa de las 1.500 alturas y observación hasta 12 s. Ambos pasan 36 OK exactos, incluida pulsación mantenida, limpieza de 200 y restauración de 1.500: base settled/cleared/restored 736/641/445 ms; C04 375/746/320 ms. Caso funcional, no benchmark de latencia. No se modificó código para acomodar la prueba. El ensayo final conserva tanto esta evidencia como el rechazo en matriz. No publicar.
