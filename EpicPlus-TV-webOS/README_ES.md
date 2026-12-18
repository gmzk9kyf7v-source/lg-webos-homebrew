# Epic+ TV (web) 0.5.4

El lanzador conserva los ajustes y favoritos de la 0.5.3. Inicio manual de fábrica. En Configuración, pulsa Inicio para alternar Manual, Cuenta atrás (5, 10 o 15 segundos) y Rápido (2 segundos). Se aplica al siguiente arranque o relanzamiento explícito de webOS. El botón rojo cancela la espera. Mover el puntero ya no la cancela. Al volver directamente de Chromium sin un nuevo evento de relanzamiento se intenta evitar un bucle de aperturas.

En Favoritos, elige Añadir enlace para crear un campo de texto. Prueba con ThinQ abierto. Si el móvil no muestra el teclado, vuelve a abrir ThinQ con el campo activo o usa el teclado del televisor. Volver conserva el borrador en memoria hasta que guardes, descartes o cierres el proceso. Quitar pide confirmación. Se admiten hasta 12 enlaces HTTPS sin credenciales de hasta 1024 caracteres.

Actualizaciones sigue el mismo manifiesto que Homebrew Channel. El reloj se detiene en segundo plano.

Conexión consulta el catálogo GitHub al entrar y muestra el número de comprobación y su hora si tiene éxito. Medir velocidad abre Fast.com en Chromium. El menú ya no tiene la opción Continuar sesión.

Teclas de color si webOS las entrega: rojo para menú, verde para abrir, amarillo para favoritos y azul para configuración. El acceso al portal y la reproducción siguen dependiendo de Chromium y del servicio.

Ejecutar node launcher.test.js y python3 build.py en esta carpeta. Validación simulada, pendiente de prueba con televisor y teléfono.
