# Gestor de Marcadores AERC

Extensión de navegador (Manifest V3) que reemplaza la página de nueva pestaña con un gestor de marcadores 100 % local: carpetas y subcarpetas anidadas, etiquetas, favoritos, búsqueda, vistas de cuadrícula/lista/compacta, orden manual, auditoría de duplicados y respaldos en JSON/HTML.

## Enlaces

- **Política de privacidad:** https://arnaldokingkrazy.github.io/gestor-marcadores-aerc/
- **Contacto:** arnaldoruizpersonal@gmail.com

## Contenido del repositorio

- `extension/gestor-marcadores-aerc-extension/`: código fuente de la extensión (Manifest V3, sin CDN ni código remoto).
- `extension/dist/gestor-marcadores-aerc-v1.0.0.zip`: paquete listo para subir a la Chrome Web Store.
- `extension/empaquetar.sh`: script que regenera el ZIP de la tienda.
- `store/`: ficha de tienda, política de privacidad, icono 128×128, imagen promocional 440×280, 5 capturas para la tienda (`store/screenshots/`) y galería completa de 19 capturas (`store/capturas/`).
- `index.html`: política de privacidad publicada con GitHub Pages.

## Privacidad

La extensión no recopila, transmite ni vende datos personales. Los marcadores, carpetas y ajustes se guardan solo en el `localStorage` del navegador. El único permiso es `favicon`, usado para mostrar los iconos de los marcadores desde la caché local del navegador (`_favicon`).

## Instalación en modo desarrollador

1. Abre `chrome://extensions` (o `brave://extensions` / `edge://extensions`).
2. Activa el **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y selecciona `extension/gestor-marcadores-aerc-extension`.
4. Abre una pestaña nueva.
