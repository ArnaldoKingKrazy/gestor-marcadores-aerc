# Ficha para la Chrome Web Store — Gestor de Marcadores AERC

Documento de apoyo para rellenar el formulario de la Chrome Web Store. Copia y pega cada campo.

## 1. Datos del paquete

- **Archivo a subir:** `../extension/dist/gestor-marcadores-aerc-v1.0.0.zip` (genéralo con `../extension/empaquetar.sh`).
- **No subas** el `extension.zip` antiguo de la carpeta raíz ni el `.crx`: contienen el archivo `.pem` (clave privada de firma). Guarda el `.pem` en un lugar seguro y privado.
- El ZIP bueno tiene `manifest.json` en la raíz y solo incluye: `manifest.json`, `newtab.html`, `styles.css`, `app.js`, `LICENCIAS.md`, `icons/` y `libs/`.

## 2. Ficha de la tienda

- **Nombre:** Gestor de Marcadores AERC
- **Nombre corto (manifest):** Marcadores
- **Resumen (máx. 132 caracteres):**
  `Reemplaza la nueva pestaña con tu gestor de marcadores: carpetas anidadas, etiquetas, búsqueda, favoritos y respaldos.`
- **Categoría:** Productividad (o Herramientas → Herramientas de productividad)
- **Idioma:** Español
- **Sitio web:** (opcional; si publicas la política en GitHub Pages, puedes usar esa URL)

### Descripción detallada

```text
Convierte cada nueva pestaña en tu centro de marcadores, rápido, visual y 100 % privado.

Gestor de Marcadores AERC reemplaza la página de nueva pestaña con un gestor completo que funciona sin conexión y sin cuentas. Todos tus marcadores, carpetas y ajustes se guardan únicamente en tu navegador.

CARACTERÍSTICAS
• Carpetas y subcarpetas anidadas: organiza tus enlaces en tantos niveles como necesites.
• Favoritos: marca tus sitios más usados y fija Favoritos o Todos como vista de inicio.
• Etiquetas: clasifica cada marcador con varias etiquetas y filtra con un clic.
• Búsqueda instantánea: encuentra por título, URL, descripción o etiqueta. Atajos: / o Ctrl+K para buscar, y opción de buscar el texto en Google.
• Tres vistas: cuadrícula, lista y compacta.
• Orden personalizable: orden manual con arrastrar y soltar, alfabético, más recientes o más visitados.
• Colores personalizados: asigna un color de fondo a cada marcador o usa la paleta integrada.
• Mover arrastrando: arrastra una tarjeta a una carpeta de la barra lateral para cambiar su ubicación.
• Abrir carpetas completas: abre todos los marcadores de una carpeta en pestañas (con confirmación si son muchos).
• Deshacer y rehacer: historial de cambios con Ctrl+Z / Ctrl+Y.
• Auditoría y limpieza: detecta URLs duplicadas y marcadores sin carpeta ni etiquetas, y consulta estadísticas.
• Copiar enlaces con un clic: botón rápido en cada tarjeta y en el menú.
• Respaldos: exporta e importa en JSON (respaldo completo) o en HTML compatible con marcadores de navegador. Puedes combinar sin duplicados o reemplazar toda la colección.
• Tema claro y oscuro: se adapta al tema del sistema y se puede cambiar con un clic.
• Panel lateral redimensionable y plegable.

PRIVACIDAD
• No recopila, transmite ni vende datos personales: todo se guarda en el almacenamiento local del navegador.
• No usa análisis, publicidad, cuentas ni scripts remotos.
• Las librerías van incluidas en la extensión: funciona sin CDN.
• Único permiso: «favicon», usado solo para mostrar el icono de cada marcador desde la caché local del navegador. Si un sitio no tiene icono en caché, se muestra un avatar local con la inicial del dominio.

POLÍTICA DE PRIVACIDAD
[PEGAR AQUÍ LA URL PÚBLICA DE privacidad.html]

Empieza a organizar tus marcadores desde la primera pestaña nueva.
```

## 3. Pestaña «Privacidad» (Privacy practices)

- **Propósito único (single purpose):**
  `Reemplazar la página de nueva pestaña con un gestor de marcadores local para organizar, buscar y abrir marcadores.`
- **Justificación del permiso `favicon`:**
  `Se usa únicamente para mostrar el icono de cada marcador obteniéndolo de la caché local de favicons del navegador (_favicon). No se accede al historial, a pestañas ni al contenido de sitios web, y no se contacta con servicios externos de iconos.`
- **¿Usa código remoto?** No.
- **¿Recopila datos del usuario?** No (la extensión no transmite datos fuera del dispositivo).
  - Si el formulario obliga a marcar categorías, la respuesta correcta sigue siendo **No recolecto ninguna de estas categorías**: los datos solo se guardan en `localStorage` local y no se envían a ninguna parte.
  - Certificaciones de uso limitado: marca las tres casillas (no vender datos, no usarlos para fines no relacionados con el propósito único y no usarlos para evaluar solvencia).
- **URL de la política de privacidad:** publica `store/privacidad.html` (ver más abajo) y pega su URL pública.

> Importante: antes de publicar, sustituye `TU_CORREO_DE_CONTACTO` en `privacidad.html` y `privacidad.md` por un correo real de contacto.

## 4. Recursos gráficos

- **Icono de la tienda (128×128):** `store/icon128.png` (mismo que `icons/icon128.png`).
- **Capturas de pantalla (1280×800):** carpeta `store/screenshots/` (5 capturas: vista general, vista lista, modo oscuro con favoritos, carpeta Proyectos y auditoría/estadísticas).
- **Imagen promocional pequeña (440×280):** `store/promo-tile-440x280.png`.
- La Chrome Web Store también permite un vídeo de YouTube y una imagen promocional grande (1400×560, opcional). No son obligatorios.

## 5. Publicar la política de privacidad (GitHub Pages, gratis)

La Chrome Web Store exige una URL pública para la política de privacidad. Opción rápida:

1. Crea un repositorio público en GitHub (por ejemplo `privacidad-aerc`).
2. Sube el contenido de `store/` (al menos `privacidad.html` e `icon128.png`; renombra `privacidad.html` a `index.html` o crea un índice que enlace a ella).
3. En el repositorio: **Settings → Pages → Source: Deploy from a branch → main / (root)**.
4. En unos minutos tendrás una URL tipo `https://<usuario>.github.io/privacidad-aerc/`.
5. Pega esa URL en la ficha de la tienda.

También sirve cualquier web propia, Google Sites, Notion público o un hosting estático.

## 6. Pasos para subir la extensión

1. Regístrate como desarrollador en <https://chrome.google.com/webstore/devconsole> (pago único de 5 USD si es tu primera vez).
2. En el panel, pulsa **Nuevo elemento** y sube `../extension/dist/gestor-marcadores-aerc-v1.0.0.zip`.
3. Rellena la ficha con los textos de este documento (nombre, resumen, descripción, categoría, idioma).
4. Sube las capturas de `store/screenshots/`, el icono `store/icon128.png` y el mosaico `store/promo-tile-440x280.png`.
5. En la pestaña **Privacidad**, responde según la sección 3 y pega la URL pública de la política.
6. Guarda, revisa y pulsa **Enviar para revisión**. La revisión suele tardar horas o pocos días.
7. Cuando se publique, instala la extensión desde la tienda y prueba que la pestaña nueva funciona en el perfil real (Chrome/Brave/Edge).

## 7. Lista de verificación final

- [ ] `manifest.json` con `manifest_version: 3`, versión `1.0.0`, descripción ≤ 132 caracteres e iconos 16/48/128 reales.
- [ ] Sin scripts inline, sin `eval`, sin CDN externos en `newtab.html`.
- [ ] Único permiso `favicon`; sin permisos de historial, pestañas ni host.
- [ ] `privacidad.html` publicada y `TU_CORREO_DE_CONTACTO` sustituido.
- [ ] ZIP limpio generado con `empaquetar.sh` (sin `.pem`, `.crx` ni `.sh`).
- [ ] 5 capturas 1280×800 + icono 128×128 + mosaico 440×280.
- [ ] Textos de la ficha copiados y datos de privacidad rellenados.
