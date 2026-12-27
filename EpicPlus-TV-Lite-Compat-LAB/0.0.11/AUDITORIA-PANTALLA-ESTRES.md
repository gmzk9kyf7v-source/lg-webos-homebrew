# Epic+LG 0.0.11 — Auditoría de distribución y estrés

**Fecha:** 28/12/2026. **Estado:** estudio sin modificar ni publicar IPK.
**Paquete probado:** 93.110 bytes, SHA-256 `c1a87103d5b5a72bd12892e0b30fc615d514ef27a2d2791cca9023306be709c6`.
Comparador: 0.0.9. Motor de prueba: Chromium 79 y Chromium moderno; perfil antiguo con CPU ralentizada 2× durante el estrés. No es el hardware físico de un televisor ni el emulador oficial LG.

## Web real
El documento respondió HTTP 200 y mostró las seis secciones. Se comprobó el cambio a Inicio, Buscar, En vivo, Canales y Perfil; Pelis no llegó a activarse en esa sesión limitada. No se observó cortina de instalación ni aviso VPN. Las solicitudes de metadatos de canales devolvieron HTTP 403; se detuvieron las pruebas de red. Otros recursos estaban bloqueados por el propio banco de pruebas. No se verificó el catálogo real completo, la reproducción, la latencia del servidor ni la causa del 403. No se efectuó estrés contra el servidor.

## Geometría
Prueba con estilos de la web real y elementos sintéticos, repetida con estilos archivados: seis secciones por cinco resoluciones, 30 combinaciones en cada ejecución. Sin desbordamiento de barra ni tarjetas de tamaño cero en estas pruebas.

| Viewport CSS | Barra | Póster | Canales (columnas; caja) | Evento | Botón perfil |
|---|---|---|---|---|---|
| 1280×720 | 853×91 | 185×277 | 3; 391×198 | 286×148 | 1232×52 |
| 1366×768 | 911×91 | 185×277 | 3; 420×213 | 286×148 | 1318×52 |
| 1920×1080 | 1280×106 | 220×330 | 4; 449×227 | 340×176 | 1872×62 |
| 2560×1440 | 1707×138 | 293×440 | 4; 609×307 | 453×235 | 2512×83 |
| 3840×2160 | 2560×202 | 440×660 | 4; 933×467 | 680×352 | 3792×124 |

Medidas redondeadas en píxeles CSS. El tamaño físico en pulgadas no se deduce únicamente del viewport: algunas TV 4K ofrecen 1920×1080 lógicos. Perfiles de presentación y recursos: pruebas adicionales aprobadas (18 y 8 respectivamente); no se cambió la geometría del vídeo.

## Mando y estrés local
110 acciones normales y 420 acciones intensivas (60 cambios de sección, 300 flechas, 60 OK). Alrededor de 41 segundos de navegación intensiva, 180 tarjetas adicionales y 341 ciclos de mutación (2.728 cambios), CPU 2× ralentizada. Cero acciones fallidas, cero excepciones JS. P95 indica que 95% de las mediciones no superan ese tiempo. Se mide evento de teclado a foco/activación y siguiente requestAnimationFrame; no latencia física del mando ni carga de red.

| Sección | Acciones intensivas | P95 activación (ms) | P95 siguiente frame (ms) |
|---|---:|---:|---:|
| Inicio | 80 | 38.7 | 52.4 |
| En vivo | 80 | 37.7 | 52.2 |
| Canales | 80 | 37.1 | 52.9 |
| Pelis | 80 | 41.4 | 51.9 |
| Buscar | 80 | 37.4 | 51.1 |
| Perfil | 20 | 37.8 | 52.8 |

| Métrica | 0.0.9 | 0.0.11 |
|---|---:|---:|
| P95 acción normal (ms) | 37,8 | 37,6 |
| P95 acción estrés (ms) | 39,4 | 38,3 |
| P95 siguiente frame estrés (ms) | 52,5 | 52,4 |
| Máximo acción (ms) | 55,3 | 50,5 |
| Máximo siguiente frame (ms) | 70,8 | 80,7 |
| Tiempo script durante estrés (s) | 1,896 | 1,497 |
| Tiempo tareas durante estrés (s) | 7,518 | 5,763 |
| Acciones fallidas | 0 | 0 |

La reducción de tiempo de script (~21%) y de tareas (~23%) es orientativa para esta ejecución comparativa, no porcentaje de CPU total o RAM de una TV. Las mutaciones efectivas fueron 343 y 341, respectivamente. P95 primera/segunda mitad de 0.0.11: 38,7/38,3 ms. No se detectó ralentización progresiva en este ensayo. Heap JS medido después de GC forzada exclusivamente en pruebas: 2.093.328 → 2.176.336 bytes (+81 KiB); nodos 1.482 → 1.482; listeners 65 → 65. No mide memoria de vídeo, RAM total ni estabilidad durante horas. La ventana virtual de 500 tarjetas fue navegable hasta la última posición; 30 pasos direccionales y OK exacto, 31 comprobaciones de rueda aprobadas.

## Hallazgo: techo de adaptaciones geométricas
En Chromium 79 existe límite interno de 600 referencias para adaptar proporciones cuando el CSS nativo no soporta aspect-ratio. Los candidatos geométricos del documento no equivalen exactamente a referencias consumidas ni a número de películas.

- 128, 308, 578, 598, 600, 601, 608 y 628 candidatos: sin tarjetas de altura cero.
- 678 candidatos: 31 tarjetas de Pelis fuera de vista con altura cero; 9 de Buscar visibles con altura cero.
- 828 candidatos: 181 tarjetas de Pelis con altura cero; 9 de Buscar visibles.
- 1.128 candidatos: 481 tarjetas de Pelis con altura cero; 9 de Buscar visibles.
- También sucede en 0.0.9. Al retirar las tarjetas de prueba, el sistema recuperó los 128 candidatos y 66 proporciones rastreadas. No hubo cierre del proceso ni errores JS.
- Motor moderno (aspect-ratio nativo): sin tarjetas de tamaño cero con 1.128 candidatos. 

No demuestra que el catálogo real llegue al techo ni que el servidor esté saturado. El carrusel virtual limita elementos montados y reduce el riesgo.

## Recomendación
Mantener 0.0.11. Evaluar en una futura revisión una prioridad del presupuesto geométrico para sección activa y tarjetas visibles, liberar referencias inactivas y adaptar nuevas tarjetas cuando entran en vista. No aumentar el techo indiscriminadamente. Repetir pruebas de mando, 1.128 candidatos, cambio rápido de sección y reproducción autorizada prolongada en LG antes de publicar cualquier revisión. Conservar diagnóstico bajo demanda y mantener resolución/bitrate del reproductor sin cambios.

## Alcance y decisión
Pruebas reproducibles de distribución y carga local, no certificación física LG ni garantía absoluta de fluidez, acceso o reproducción. El HTTP 403 y la falta de catálogo completo en la sesión real impiden atribuir latencia o saturación al servidor. IPK original y publicaciones intactas.
