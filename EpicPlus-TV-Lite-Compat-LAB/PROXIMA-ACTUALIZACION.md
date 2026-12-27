# Próxima actualización — Epic+ TV Lite Compat LAB

Pendientes solicitados el 27 de diciembre de 2026 tras publicar 0.0.6. Versión prevista: 0.0.7 (por confirmar). Este documento no modifica el código, el IPK, el catálogo Homebrew ni el reproductor actual.

## 1. Mando Magic Remote: navegación más fluida
- Revisar el comportamiento de la cruceta (arriba, abajo, izquierda, derecha), OK, puntero, rueda y Atrás. Mantener el comportamiento propio del sitio y del reproductor.
- Comprobar qué eventos reales entrega el motor webOS, dónde se propagan, cuáles quedan sin manejar y cuándo se duplican. Evitar dobles clics o desplazamientos acumulados por rueda nativa y alternativa.
- Mejorar selección/foco, desplazamiento vertical y horizontal, movimiento mantenido y repetición de teclas, sin saltos ni bloqueos, manteniendo el foco visible.
- Usar procesamiento ligado a eventos y, si conviene, trabajo visual agrupado por frame; evitar nuevos sondeos continuos, escuchas duplicadas o desplazamientos animados que se acumulen.
- Comprobar navegación entre secciones, filas horizontales, botones, formularios, buscador, diagnóstico y controles de vídeo. Conservar entrada nativa cuando funcione. Añadir métricas de respuesta y duplicados al diagnóstico si aportan valor, sin recopilar datos personales.
- No dar por resuelto el mando físico mediante una prueba sintética: validar finalmente en LG.

## 2. Interfaz proporcional a la ventana real del televisor
- Medir dimensiones disponibles de la ventana/viewport CSS y relación de aspecto. No confundir resolución CSS y resolución física del panel, ni pretender detectar pulgadas sin un dato fiable. Una TV 4K puede ofrecer a la aplicación un viewport 1920×1080.
- Usar proporciones del ancho y alto disponibles, con límites mínimos/máximos legibles y espacio de seguridad en los bordes. Mantener como referencia la apariencia 0.0.6 en 1920×1080: barra 1280 px (~66,7% del ancho), iconos 46 px, etiquetas 22 px, carátulas 220×330 y números 72 px.
- Adaptar barra, iconos, textos, carátulas y números proporcionalmente sin zoom global; preservar proporción de las carátulas y respetar zona inferior/foco. Validar 1280×720, 1920×1080 y otros viewports, incluido 3840×2160 cuando el motor lo exponga.
- Mantener la compatibilidad con CSS antiguo; aplicar alternativas simples donde no haya soporte de funciones modernas; recalcular sólo ante cambios de tamaño reales y no reiniciar el motor.
- Evaluar las filas virtualizadas por separado: no modificar su paso fijo sin garantizar el cálculo de las ventanas y el desplazamiento del catálogo. Preservar el reproductor y sus controles a pantalla completa.
- No alterar resolución, bitrate, códec, fuente, búfer, calidad de imagen o funcionamiento de reproducción.

## 3. Botón Atrás: navegación contextual y confirmación de salida
- Incidencia en LG comunicada tras 0.0.6: al pulsar Atrás del mando, aparece el inicio/lanzador de la aplicación para volver a abrir la web. Evitar la salida o reentrada involuntaria.
- Priorizar navegación interna: cerrar primero diagnóstico, diálogo o reproductor cuando corresponda, y retroceder dentro de la web si existe una vista anterior. No interceptar indebidamente los controles de reproducción.
- Sólo cuando corresponda salir de la aplicación (por ejemplo, en la vista raíz), la primera pulsación muestra un aviso discreto: «Pulsa Atrás de nuevo para salir». No salir, recargar la web ni reiniciar el lanzador.
- Una segunda pulsación independiente dentro de una ventana breve (propuesta: 3 segundos, a validar) permite cerrar normalmente. Ignorar la repetición automática de una tecla mantenida. Si transcurre el plazo o el usuario continúa navegando, cancelar la confirmación. Mantener el mecanismo nativo de salida cuando sea necesario.
- Investigar el orden de eventos entregados por webOS y el servicio propio, tanto en modo navegador como pantalla completa; no provocar un relanzamiento. Verificar en laboratorio y en LG real que una pulsación no interrumpe el vídeo ni pierde la sesión, y que dos pulsaciones voluntarias permiten salir correctamente. No añadir sondeo permanente ni cambiar el reproductor.

## 4. Indicador visual de foco en las carátulas
- Al navegar con la cruceta, marcar la carátula que tiene el foco con un marco rectangular exterior claramente visible, de alto contraste (color y grosor a validar en TV).
- Trasladar el marco con el foco real al moverse entre tarjetas, filas y secciones; mantener la tarjeta enfocada dentro de la zona visible y permitir OK sobre ese mismo elemento. Evitar confundir el foco con la carátula que se está reproduciendo o con el puntero.
- Usar preferentemente outline/estilo CSS de foco sin alterar dimensiones, proporciones ni paso de filas virtualizadas, sin clonar tarjetas, sombreado costoso, animaciones continuas o sondeos. Mantener el marco visible en los límites del carril sin recortarlo ni tapar la imagen.
- Conservar el estilo nativo cuando sea adecuado y no modificar controles del reproductor, diálogos ni entradas de texto. Probar movimiento horizontal/vertical, repetición mantenida, vuelta desde detalles, rueda/puntero, OK, escalado y distintos tamaños de viewport. Validar con mando físico LG.

## 5. Adaptación integral de tarjetas y contenido, sección por sección
- Ampliar de forma proporcional a la ventana toda la interfaz de catálogo, no limitarse al Top 10 ni a las filas estándar ya ampliadas en 0.0.6. Revisar individualmente cada opción de la barra inferior y sus subsecciones.
- Inicio: eventos y partidos, canales destacados, recomendaciones, Top 10, películas, series y demás filas. Conservar vídeo de portada, acciones y jerarquía.
- Pelis: todas las filas y listados de películas y series, incluidos Seguir viendo, novedades, categorías, resultados y otros carriles. Mantener proporción vertical original de cada tipo de carátula, números del ranking secundarios y textos legibles.
- Canales: aumentar tarjetas y logotipos en todos los países, categorías y listados, no sólo canales destacados. Mantener proporción horizontal y logos sin deformación ni recorte.
- En vivo: aumentar tarjetas de encuentros, eventos, agendas y demás elementos de selección, con horas y textos legibles, preservando controles y área del reproductor.
- Buscar: adaptar resultados de canales, películas, series y eventos cuando existan; Perfil: revisar legibilidad, foco y tamaño de botones, sin ampliar indiscriminadamente formularios.
- Ajustar anchuras, alturas, separaciones y número de elementos visibles al viewport; conservar desplazamiento vertical/horizontal y marco de foco. Evitar zoom global y deformación, mantener la imagen original y el rendimiento. Adaptar de manera específica las filas virtualizadas sólo tras comprobar que su paso, espacios y cálculo del catálogo siguen coherentes; si no se puede garantizar, mantener la geometría y documentar el caso.
- Validar cada sección y sus estados de navegación con mando y puntero, incluida la última tarjeta alcanzable, detalle y retorno, y distintas dimensiones disponibles (720p, 1080p y 4K si el motor lo expone). No forzar resolución, calidad, fuente, velocidad, códec o búfer del vídeo. Comparar CPU, trabajo gráfico y comportamiento frente a 0.0.6 antes de publicar.

## Criterios antes de publicar
Comparar contra 0.0.6, comprobar geometría y legibilidad, foco y eventos, ausencia de errores, consumo de CPU/memoria propio y reproducción continua con contenido sintético; validar mando físico y estabilidad en LG cuando sea posible. Mantener 0.0.5 y 0.0.6 como respaldo. No publicar automáticamente por este documento.

## Estado de implementación — 0.0.7
Los cinco bloques anteriores se han incorporado a la versión experimental 0.0.7. Se añade asimismo la petición de ocultar el banner de En vivo (superior y alternativo entre bloques, preservando paneles abiertos y reproducción). Consultar [README de la 0.0.7](0.0.7/README.md) y sus registros de laboratorio. Pendiente la validación en el LG físico y reproducción prolongada real; las versiones 0.0.5 y 0.0.6 se mantienen como respaldo.
