# Epic+LG 0.0.22
Paquete webOS con motor de la TV, actualización del mismo ID `com.local.epicplus.tv.lite.compatservice`. No requiere root. Consulte [la auditoría de la versión](AUDITORIA-0.0.22.md).

## Organización
- `app/` y `service/`: archivos tal como se extrajeron del paquete publicado.
- `source/*.js.part`: ocho módulos secuenciales del script de compatibilidad sin compactar.
- `source/app/` y `source/service/`: fuentes originales de los archivos JavaScript propios del lanzador y servicio, para edición.
- `compact.js`: ensamblador/compactador que genera las dos copias del mismo script; no cambia el CSS una vez expandido. Falla si excede el presupuesto.

## Reconstrucción del script
En una copia de esta carpeta, instalar Terser 5.48.0:

```bash
npm install --no-save --ignore-scripts terser@5.48.0
node compact.js
cmp app/webOSUserScripts/userScript.js service/early-script.js
```

Para desarrollo, editar los fragmentos numerados y los archivos originales de `source/app` o `source/service` y copiar los modificados a sus destinos `app` o `service` antes de empaquetar. El empaquetado certificado se hizo con @webos-tools/cli 3.2.6 (ares-package) y se comprobó su resultado tras extraer el IPK. El timestamp de empaquetado puede cambiar el hash del nuevo archivo. Mantener el ID, versión, metadata e icono coherentes al publicar. No incluir `source`, `compact.js`, las dependencias de desarrollo ni las pruebas en el paquete de TV.

No se incluyen credenciales, cookies, URLs de reproducción o capturas de contenido en los archivos de auditoría. El banco de prueba utiliza contenido sintético y no certifica el firmware ni la reproducción real en una LG.

El paquete mantiene el reproductor y los ajustes de la versión anterior; las siete intervenciones se describen en la auditoría.
