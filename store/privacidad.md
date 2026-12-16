# Política de Privacidad — Gestor de Marcadores AERC

**Última actualización:** 16 de diciembre de 2026

## Resumen

**Gestor de Marcadores AERC** es una extensión para navegadores basados en Chromium que sustituye la página de nueva pestaña por un gestor de marcadores. **No recopila, transmite, vende ni comparte datos personales.** Todo lo que guardas permanece en tu navegador.

## 1. Datos que almacena la extensión (solo en tu dispositivo)

La extensión guarda en el almacenamiento local del navegador (`localStorage`) asociado a la propia extensión:

- Los marcadores que creas o importas: título, URL, descripción, etiquetas, carpeta, color, estado de favorito, contador de visitas y fecha de la última visita.
- La estructura de carpetas y el orden personalizado.
- Preferencias de la interfaz: tema claro/oscuro, modo de vista, orden de la lista, ancho del panel lateral y estado de las carpetas plegadas.

Estos datos **nunca salen de tu dispositivo** y no se envían a ningún servidor del desarrollador ni de terceros. Puedes eliminarlos desinstalando la extensión, borrando los datos del navegador o usando la propia extensión (importar/reemplazar o eliminar marcadores).

## 2. Datos que NO recopila

- No solicita ni almacena datos de identidad, correo electrónico, ubicación ni datos financieros.
- No lee ni transmite tu historial de navegación.
- No utiliza análisis, estadísticas, cookies de seguimiento, publicidad ni cuentas de usuario.
- No ejecuta código remoto ni descarga scripts externos.

## 3. Permiso «favicon»

La extensión solicita únicamente el permiso `favicon`, que le permite mostrar el icono de cada marcador usando la caché local de iconos del navegador (`chrome-extension://<id>/_favicon/`). Esta consulta se resuelve **localmente en tu navegador**; no se envían dominios ni URLs a servicios externos de favicons. Si un sitio no tiene icono en la caché local, la extensión genera un avatar con la inicial del dominio en el propio dispositivo.

## 4. Conexiones de red

La extensión no realiza peticiones de red automáticas. Solo se accede a la red cuando tú lo decides:

- Al abrir un marcador o una carpeta de marcadores, el navegador navega a las direcciones elegidas.
- Al elegir la opción «Buscar en Google», se abre Google con el texto que hayas escrito en el buscador.

Esas navegaciones se rigen por las políticas de privacidad de los sitios que visites.

## 5. Importar y exportar respaldos

Los respaldos en JSON o HTML se generan y se leen localmente mediante las funciones de descarga y selección de archivos del navegador. Los archivos no se suben a ningún servidor.

## 6. Menores y normativa

La extensión no recopila datos personales de ningún usuario, incluidos menores, por lo que no se realiza tratamiento de datos sujeto al RGPD ni a otras normativas de protección de datos.

## 7. Cambios en esta política

Si en el futuro la extensión cambiara su forma de tratar los datos, se actualizará esta página y la fecha de «Última actualización» antes de publicar el cambio.

## 8. Contacto

Para cualquier duda sobre privacidad: **[arnaldoruizpersonal@gmail.com]**

---

## English summary

**Gestor de Marcadores AERC** is a new tab bookmark manager extension. It does **not collect, transmit, sell, or share any personal data**. Bookmarks, folders, tags and settings are stored only in the browser's local `localStorage`. The single `favicon` permission is used solely to read bookmark icons from the browser's local favicon cache via `_favicon`; no external favicon service is contacted. No analytics, ads, tracking or remote code are used. Network access only happens when the user opens a bookmark or explicitly searches on Google. Contact: **[arnaldoruizpersonal@gmail.com]**.
