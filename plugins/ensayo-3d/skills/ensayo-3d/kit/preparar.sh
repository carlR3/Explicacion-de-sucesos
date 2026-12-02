#!/usr/bin/env bash
# Deja listo el taller del ensayo 3D en ~/ensayo3d (motor, dependencias y reconocedor de voz).
# Se puede correr las veces que sea: lo que ya está hecho no se repite.
set -euo pipefail
KIT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST="${ENSAYO3D:-$HOME/ensayo3d}"
MODELOS="$HOME/modelos"
MODELO="sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8"

mkdir -p "$DEST" "$DEST/proyectos" "$DEST/public/voz" "$DEST/public/marca"
# motor y herramientas (se actualizan siempre desde la skill; los proyectos y las voces no se tocan).
# El video sale sin logo; public/marca queda vacía por si algún día se pide uno.
cp -r "$KIT/src" "$KIT/herramientas" "$KIT/package.json" "$KIT/tsconfig.json" "$DEST/"
cp -r "$KIT/public/fuentes" "$KIT/public/banderas" "$DEST/public/"
mkdir -p "$DEST/ejemplos" && cp -r "$KIT/ejemplos/." "$DEST/ejemplos/" 2>/dev/null || true

cd "$DEST"
if [ ! -d node_modules/@remotion/three ] || [ ! -d node_modules/@remotion/renderer ]; then
  echo "Instalando Remotion y Three.js…"
  npm install --no-audit --no-fund --loglevel=error
fi

python3 -c "import sherpa_onnx, numpy" 2>/dev/null || {
  echo "Instalando el reconocedor de voz…"
  pip install -q sherpa-onnx numpy --break-system-packages 2>/dev/null || pip install -q sherpa-onnx numpy
}

if [ ! -f "$MODELOS/$MODELO/encoder.int8.onnx" ]; then
  echo "Bajando el modelo de voz (Parakeet TDT v3, ~470 MB)…"
  mkdir -p "$MODELOS"
  curl -sL --retry 3 -o "$MODELOS/parakeet.tar.bz2" "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$MODELO.tar.bz2"
  tar -xjf "$MODELOS/parakeet.tar.bz2" -C "$MODELOS" && rm -f "$MODELOS/parakeet.tar.bz2"
fi

# navegador para dibujar (Chrome del sistema o el de Remotion)
if [ -z "${CHROME_PATH:-}" ]; then
  for c in /usr/bin/google-chrome /usr/bin/google-chrome-stable /usr/bin/chromium /usr/bin/chromium-browser; do
    [ -x "$c" ] && export CHROME_PATH="$c" && break
  done
fi
if [ -z "${CHROME_PATH:-}" ]; then
  npx remotion browser ensure >/dev/null 2>&1 || true
  echo "Aviso: no encontré Chrome del sistema; se usará el de Remotion (pon CHROME_PATH si falla)."
else
  echo "Chrome: $CHROME_PATH"
fi
command -v ffmpeg >/dev/null || echo "Aviso: falta ffmpeg (hace falta para unir el video)."
echo "Taller listo en $DEST"
