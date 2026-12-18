# Epic+ TV (web) 0.5.1

Inicio manual por defecto. Elige Abrir Epic+ y pulsa OK. Configuración permite alternar entre Manual, Cuenta atrás (5, 10 o 15 segundos) y Rápido (2 segundos de margen). Una flecha cancela la espera. Los ajustes se guardan automáticamente en almacenamiento local si está disponible. Restablecer ajustes recupera el modo manual sin borrar favoritos. Al reactivar el lanzador desde segundo plano se muestra el menú.

Rojo vuelve al menú, verde abre el portal, amarillo muestra favoritos y azul abre configuración si webOS entrega las teclas. Los favoritos guardan URL HTTPS locales, no uses enlaces privados. Continuar sesión pide abrir Chromium sin URL y depende de la sesión existente. El modo navegador pide abrir el portal sin forzar pantalla completa.

La prueba de red consulta el catálogo GitHub. La velocidad se prueba en Fast.com al elegirlo. Actualizaciones consulta el manifiesto y muestra si hay una versión posterior. La instalación se realiza en Homebrew Channel. Diagnóstico informa de solicitudes al sistema, no del estado de canales.

Requiere Chromium Browser instalado. Mantiene el destino y el motor de 0.5.0. No modifica los controles de acceso, la web ni la reproducción bajo demanda.

Ejecutar desde este directorio: node launcher.test.js para pruebas simuladas y python3 build.py para empaquetar. Pendiente de prueba física en LG.
