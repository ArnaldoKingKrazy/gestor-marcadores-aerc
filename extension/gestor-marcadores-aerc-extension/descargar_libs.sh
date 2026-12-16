#!/usr/bin/env bash
set -e
mkdir -p libs/fonts

echo "Descargando librerías locales para Manifest V3..."
curl -fsSL "https://code.jquery.com/jquery-3.7.1.min.js" -o libs/jquery.min.js
curl -fsSL "https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" -o libs/bootstrap.min.css
curl -fsSL "https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js" -o libs/bootstrap.bundle.min.js
curl -fsSL "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.0/font/bootstrap-icons.css" -o libs/bootstrap-icons.css
curl -fsSL "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.0/font/fonts/bootstrap-icons.woff2" -o libs/fonts/bootstrap-icons.woff2
curl -fsSL "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.0/font/fonts/bootstrap-icons.woff" -o libs/fonts/bootstrap-icons.woff
curl -fsSL "https://cdn.jsdelivr.net/npm/sweetalert2@11/dist/sweetalert2.min.css" -o libs/sweetalert2.min.css
curl -fsSL "https://cdn.jsdelivr.net/npm/sweetalert2@11/dist/sweetalert2.all.min.js" -o libs/sweetalert2.all.min.js

echo "¡Listo! Ahora carga esta carpeta en chrome://extensions en Modo desarrollador."
