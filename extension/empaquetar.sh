#!/usr/bin/env bash
# Empaqueta la extensión para la Chrome Web Store.
# Genera dist/gestor-marcadores-aerc-v<version>.zip con manifest.json en la raíz.
set -euo pipefail
cd "$(dirname "$0")"

SRC="gestor-marcadores-aerc-extension"
VERSION="$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['version'])" "$SRC/manifest.json")"
OUT="dist/gestor-marcadores-aerc-v${VERSION}.zip"
mkdir -p dist
rm -f "$OUT"

python3 - "$SRC" "$OUT" <<'PY'
import os, sys, zipfile

src, out = sys.argv[1], sys.argv[2]
# Solo archivos de ejecución: nada de .pem, .crx, scripts de descarga ni documentación de desarrollo.
include = ["manifest.json", "newtab.html", "styles.css", "app.js", "LICENCIAS.md", "icons", "libs"]

def add(zf, path):
    if os.path.isdir(path):
        for root, dirs, files in os.walk(path):
            dirs.sort()
            files.sort()
            for name in files:
                if name.startswith("LEEME"):
                    continue
                full = os.path.join(root, name)
                zf.write(full, os.path.relpath(full, src))
    else:
        zf.write(path, os.path.relpath(path, src))

with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    for item in include:
        add(zf, os.path.join(src, item))

print("Creado:", out)
PY

python3 - "$OUT" "$SRC" <<'PY'
import json, os, sys, zipfile

out, src = sys.argv[1], sys.argv[2]
zf = zipfile.ZipFile(out)
names = zf.namelist()
assert zf.testzip() is None, "ZIP corrupto"
assert "manifest.json" in names, "manifest.json debe estar en la raíz del ZIP"
prohibidos = [n for n in names if n.endswith((".pem", ".crx", ".sh", ".key")) or "LEEME" in n]
assert not prohibidos, f"Archivos no permitidos en el paquete: {prohibidos}"

manifest = json.loads(zf.read("manifest.json"))
for clave in ("newtab",):
    ruta = manifest.get("chrome_url_overrides", {}).get(clave)
    assert ruta in names, f"Falta {ruta} referenciado en manifest.json"
for tam, ruta in manifest.get("icons", {}).items():
    assert ruta in names, f"Falta el icono {ruta} ({tam}px)"

# Comprobar que las páginas referenciadas en newtab.html existen en el ZIP
import re
html = zf.read("newtab.html").decode("utf-8")
for ref in re.findall(r'(?:src|href)="([^"]+)"', html):
    if ref.startswith(("http://", "https://", "data:", "#")):
        continue
    assert ref in names, f"Recurso referenciado no incluido: {ref}"

print(f"Paquete válido: {len(names)} archivos, {os.path.getsize(out)} bytes")
PY
