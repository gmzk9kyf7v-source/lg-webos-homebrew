# Epic Live LAB 0.1.14 · integración fuera del televisor

Base de aplicación [0.1.13](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/65387c82c17fe6eaa92914c0bea2417d3c555475) más el validador externo de ba88320. La referencia estable de construcción sigue siendo la 1.5.5 congelada, aunque la azul publicada es 1.5.6. Sin cambios en el catálogo, en el navegador original ni en la rama azul.

## Comparación con el port

Se revisaron las [23 rutas modificadas entre los dos ports](https://github.com/sarahahzub/WebOS-Chromium/compare/v1.1.26...v1.1.38) y el contrato del [arranque original](https://github.com/sarahahzub/WebOS-Chromium/blob/c383f9721b2aebfa71d5aafa1aa424e7a1cd8eba/source/package/run.sh). El navegador, el lanzador nativo y las bibliotecas proceden del IPK ARM fijado. El repositorio superpone el arranque de Epic y una sola extensión propia. No se recompilan Blink, V8 ni el decodificador.

| Componente | Integración y decisión |
|---|---|
| 0076 y 0077, Dolby y HDR | Capacidad del ejecutable y de cnrun. Se mantienen los requisitos de NDL, detección y activación explícita. |
| 0078 y 0079, almacenamiento y recuperación | Opciones independientes. Se conserva el comportamiento inicial y los límites de vídeo hasta medirlo. |
| 0080, presión de memoria | El filtro del port lee 128 bytes y no valida la antigüedad de la muestra. Epic necesita comprobar caducidad e histéresis. Se conserva la alarma de 30 s y la alternativa adaptativa, sin activar ese filtro. |
| 0081, Atrás | El código nativo identifica la ruta exacta home.html. Se instala esa página y se mantiene la URL de LAB anterior para los enlaces guardados. La pulsación física queda sin verificar. |
| Inicio ligero | El nuevo modo voluntario instala un manifiesto del paquete mediante el intercambio transaccional. Sin editar Preferences para sustituir pestañas. Se conservan el ID y los permisos obligatorios. El manifiesto alternativo declara permisos opcionales de sitios, iconos y búsqueda, con uso bajo demanda y retirada explícita. |
| Perfiles | Nivel y motivo al arranque visibles a partir de la lectura de hardware existente. Se mantienen el selector de experimentos, Auto, sus umbrales, el reinicio por identificador y el modo clásico. El selector ahora genera el identificador al pedir un recálculo y la descarga conserva el valor mostrado. La transferencia de media.opts sigue siendo manual. El host nativo disponible controla el salvapantallas. Se evita deducir la última orden leyendo texto de archivos LevelDB. No se importan los topes de ahorro que cambian el vídeo. |
| Herramientas, permisos y lanzador | Mismo ID de extensión y de ambas aplicaciones LAB, un único worker, ajustes de vídeo y permisos base conservados. Sin importación automática de datos del perfil azul. |

## Fallos reproducidos

- En 0.1.13 el verificador admitía las 14 listas de prueba con rangos ambiguos, mal formados o no representables, en los tres modos. Eran 42 decisiones incorrectas en listas sintéticas. Se comprueba longitud, posición, continuidad de los rangos implícitos y atributos de inicialización [según los apartados 4.3.2.2 y 4.3.2.5 de RFC 8216](https://www.rfc-editor.org/rfc/rfc8216#section-4.3.2.2). Para un desplazamiento implícito se exige la misma declaración literal del recurso. Dos rutas diferentes que apunten al mismo archivo pueden quedar fuera de la recuperación. Se rechazan números fuera de la precisión segura de JavaScript. No es un comprobador integral de HLS.
- Una coma en una URI entrecomillada podía simular un atributo de rango. Ahora se reutiliza el analizador de atributos. Las nuevas pruebas comprueban que no se modifica crossorigin ni se llama a load o play ante un fallo. Se conservan los límites de 128 KiB en automático, 256 KiB por lista en manual, 512 KiB en total, ocho archivos y seis segundos.
- El diagnóstico de solo lectura distingue 206, errores HTTP visibles y MIME incorrecto. Si el navegador no entrega la respuesta, no se puede atribuir a CORS por sí solo. No se añaden consultas de segmentos, cambios de credenciales, reglas DNR ni sondeos durante reproducción sana.
- El inicio ligero de LAB usaba otra ruta y no podía cumplir el contrato de 0081. Ahora el inicio sin destino usa la ruta esperada. Las rutas de búsqueda rechazan entradas con credenciales, esquemas no admisibles o rutas ambiguas.
- [La primera prueba real de escritorio](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/actions/runs/50919725543) detectó que Chromium seguía abriendo Epic después de retirar el manifiesto con chrome_url_overrides. Los ensayos de copia de archivos no detectaban ese estado persistente. Se retiró la declaración de ambos manifiestos. Ahora, solo con newtab=home, se comprueba la creación de una pestaña activa sin otro destino y se vuelve a consultar su estado antes de abrir la página local. Si ya hay un destino, hay un abridor, se trata de una pestaña privada o la lectura no se confirma a tiempo, se conserva la navegación nativa. El ensayo de escritorio exige la restauración en el mismo perfil y comprueba también los destinos explícitos. El primer artefacto con el fallo se descarta.

## Control y recuperación

Las pruebas locales cubren arranque, fallos de escritura, perfiles, memoria, diagnóstico, reproducción simulada, HLS local con FFmpeg, bloqueador, lanzador, medidas externas y actualizaciones sobre 0.1.11, 0.1.12 y 0.1.13. El intercambio se ejecuta en directorios temporales con datos representativos, incluido un segundo inicio sin reinstalación. Los permisos opcionales se prueban con dobles de las API. La integración con un navegador real y la construcción ARM se verifican por separado en Actions. Consultar el resultado del commit correspondiente.

El [respaldo 0.1.3](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/tree/backup/epic-lab-0.1.3) fija el commit 23c2597e5ce37ffb7cd5fe9bd3c20ab9964a1ba5. Se comprobaron los dos IPK del [artefacto original](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/actions/runs/50810356117) contra [sus sumas](SHA256SUMS-0.1.3). El ZIP original tiene SHA-256 806c3f457440bad80913d7e5f7e6bd3049eee33bc968905ce54c12e55da0f6b3. Para reproducir esta versión el flujo pasa 0.1.3 como quinto argumento al mismo script de recuperación y usa su propio árbol fijado.

El [artefacto 0.1.13 original](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/actions/runs/50883899349) contiene los dos IPK de [SHA256SUMS-0.1.13](SHA256SUMS-0.1.13). El ZIP original tiene SHA-256 f30ee4933f6ffcf3d2f3f5e07e348512c1964f2063249c1e7d8739ef1bd36588. El flujo reconstruye los IPK desde el commit fijado mediante [rebuild-0113.sh](rebuild-0113.sh), el original 1.1.38 y el es.pak verificado. Solo admite una copia que reproduzca ambas sumas. Los artefactos de Actions caducan. La rama de respaldo y el proceso de reconstrucción se conservan en Git. La reconstrucción depende de los insumos externos de la compilación.

[verify-ipk.py](verify-ipk.py) compara el contenido empaquetado con el directorio de preparación y [30 ficheros de referencia](native-1.1.38.json) de 0.1.13, incluida la traducción. Inspecciona 15 ELF de ARM de 32 bits, atributos EABI y dependencias declaradas. Se identificó Chromium 151.0.7922.108 en el ejecutable. Los símbolos y las cadenas presentes no demuestran la carga de las 20 dependencias externas en el firmware.

## Límites

- El incidente de la película larga requiere datos autorizados de la solicitud fallida. No se ha accedido al portal ni al contenido privado. Una lista sintética de cinco horas no equivale a cinco horas de reproducción.
- Se conserva el arranque heredado del port con --no-sandbox y aislamiento de sitios limitado. No equivale al modelo de aislamiento de Chromium de escritorio. No se ha hecho una auditoría de seguridad del motor completo.
- No hay autorización para distribuir este candidato, sustituir el azul ni cambiar el catálogo. Las medidas y la aceptación en hardware se mantienen separadas en el [protocolo externo](../validation/PROTOCOLO_TVLG.md).
