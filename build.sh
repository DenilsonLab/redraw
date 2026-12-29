#!/bin/sh
# Tests everything, then builds each game into one HTML file in web/ that you can open directly.
set -eu
cd "$(dirname "$0")"
blood test
for name in bricks storm; do
  blood build "$name.web" --target wasm32-unknown-unknown --emit cdylib -o "web/$name.wasm"
done
blood build bench --target wasm32-unknown-unknown --emit cdylib -o web/bench.wasm
python3 - <<'P'
import base64
for name, page, out in [("bricks", "template", "index"), ("storm", "storm.template", "storm")]:
    w = base64.b64encode(open(f"web/{name}.wasm", "rb").read()).decode()
    t = open(f"web/{page}.html", encoding="utf-8").read()
    open(f"web/{out}.html", "w", encoding="utf-8").write(t.replace("__WASM__", w))
P
echo "Done: web/index.html and web/storm.html"
