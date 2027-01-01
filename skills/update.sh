#!/bin/sh
# Copies the guides and an example into the skill, which has to work on its own. Run it after changing them.
set -eu
cd "$(dirname "$0")/.."
cp ui/GUIDE.md ui/COMPONENTS.md skills/redraw/references/
cp examples/desktop/inventory/main.blood skills/redraw/references/inventory.blood
