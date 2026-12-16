# Gestor de Marcadores AERC — Extensión New Tab (Manifest V3)

Reemplaza la página de nueva pestaña con un gestor de marcadores 100 % local: carpetas anidadas, etiquetas, favoritos, búsqueda, vista cuadrícula/lista/compacta, orden manual con arrastrar y soltar, historial de cambios (deshacer/rehacer), auditoría de duplicados y respaldos en JSON o HTML compatible con navegadores.

## Estructura

- `manifest.json`: Manifest V3, `chrome_url_overrides.newtab = newtab.html`, permiso `favicon` y versión mínima Chrome 102.
- `newtab.html`: vista principal sin scripts inline ni atributos de evento (cumple la CSP de Manifest V3).
- `styles.css`: todos los estilos.
- `app.js`: toda la lógica, con eventos delegados y datos en `localStorage`.
- `libs/`: Bootstrap 5.3, Bootstrap Icons 1.10, jQuery 3.7.1 y SweetAlert2 11 servidos localmente (sin CDN).
- `icons/`: iconos PNG 16, 48 y 128 px.
- `descargar_libs.sh`: script opcional para volver a descargar las librerías de `libs/`.
- `LICENCIAS.md`: avisos de licencias de las librerías de terceros.

## Permisos y privacidad

- Único permiso: `favicon`. Se usa para leer el icono de cada marcador desde la caché local del navegador mediante `chrome-extension://<id>/_favicon/`.
- No solicita permisos de historial, pestañas ni acceso a sitios web, y no usa scripts remotos.
- Los marcadores, carpetas y ajustes se guardan solo en `localStorage` del navegador. Si un sitio no tiene icono en caché, se muestra un avatar local con la inicial del dominio; no se consultan servicios externos de favicons.
- La política de privacidad para la tienda está publicada en https://arnaldokingkrazy.github.io/gestor-marcadores-aerc/ (fuente en `../store/privacidad.html` y `../store/privacidad.md`).

## Instalación para desarrollo

1. Abre `chrome://extensions` (o `brave://extensions` / `edge://extensions`).
2. Activa el **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y selecciona esta carpeta (`gestor-marcadores-aerc-extension`).
4. Abre una pestaña nueva (`Ctrl+T`).

## Empaquetado para la Chrome Web Store

Desde la carpeta `extension/` ejecuta:

```bash
./empaquetar.sh
```

Genera `dist/gestor-marcadores-aerc-v1.0.0.zip` con `manifest.json` en la raíz y solo los archivos de ejecución (sin `.pem`, `.crx`, scripts ni documentación). Ese `.zip` es el que se sube a la Chrome Web Store.

No subas nunca el archivo `gestor-marcadores-aerc-extension.pem` ni el `.crx` antiguo: el `.pem` es la clave privada de firma.
