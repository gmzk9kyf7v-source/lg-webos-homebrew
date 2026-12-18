# Epic+ TV (web) 0.5.3

El lanzador conserva los ajustes y favoritos de la 0.5.2. Inicio manual de fábrica. En Configuración, pulsa Inicio para alternar Manual, Cuenta atrás (5, 10 o 15 segundos) y Rápido (2 segundos). Se aplica al siguiente arranque o relanzamiento explícito de webOS. El botón rojo cancela la espera. Mover el puntero ya no la cancela. Al volver directamente de Chromium sin un nuevo evento de relanzamiento se intenta evitar un bucle de aperturas.

En Favoritos, el campo de texto recibe el foco al entrar. Selecciona el campo con el mando para activar el teclado de LG. Con ThinQ abierto, pulsa Reactivar teclado para volver a enfocar el campo sin borrar lo escrito. También puedes pulsar OK sobre el campo vacío. Si ThinQ ofrece entrada de texto, pega una dirección HTTPS pública y pulsa Añadir. La presencia del teclado móvil depende de LG y requiere prueba en el equipo.

Conexión consulta el catálogo GitHub al entrar y muestra el número de comprobación y su hora si tiene éxito. Medir velocidad abre Fast.com en Chromium. El menú ya no tiene la opción Continuar sesión.

Teclas de color si webOS las entrega: rojo para menú, verde para abrir, amarillo para favoritos y azul para configuración. El acceso al portal y la reproducción siguen dependiendo de Chromium y del servicio.

Ejecutar node launcher.test.js y python3 build.py en esta carpeta. Validación simulada, pendiente de prueba con televisor y teléfono.
