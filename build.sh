#!/bin/sh
# Builds the game into web/index.html, a single file you can open directly.
set -eu
cd "$(dirname "$0")"
blood test
blood build bricks.web --target wasm32-unknown-unknown --emit cdylib -o web/bricks.wasm
python3 - <<'P'
import base64
w = base64.b64encode(open("web/bricks.wasm", "rb").read()).decode()
t = open("web/template.html", encoding="utf-8").read()
open("web/index.html", "w", encoding="utf-8").write(t.replace("__WASM__", w))
P
echo "Done: web/index.html"
