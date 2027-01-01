#!/usr/bin/env bash
# Packs what build.sh made, ready for a release: the SD card files, their sources and the checksums.
# Use: mod3ds/package.sh <output folder>
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "$1"; OUT="$(cd "$1" && pwd)"; BOX="$(mktemp -d)"; trap 'rm -rf "$BOX"' EXIT

for f in nds-bootstrap-nightly.nds gen4-modern-wifi-3ds.bin gen4-modern-wifi-tunnel-3ds.bin wifi_options.ini notebook-licenses.txt; do
  [ -s "$HERE/SD/_nds/$f" ] || { echo "$f is missing: run build.sh first"; exit 1; }
done

rm -f "$OUT/sd-card.zip" "$OUT/sd-card-sources.zip"
mkdir "$BOX/card" "$BOX/sources"
cp -r "$HERE/SD/_nds" "$BOX/card/"; cp "$HERE/LICENSE" "$BOX/card/LICENSE.txt"; sed 's/$/\r/' "$HERE/START-HERE.txt" > "$BOX/card/START-HERE.txt"
(cd "$BOX/card" && zip -qr -X "$OUT/sd-card.zip" START-HERE.txt LICENSE.txt _nds)

cp "$HERE"/sources/*.tar.gz "$BOX/sources/"; mkdir "$BOX/sources/mod3ds"
cp -r "$HERE"/{Dockerfile,LICENSE,README.md,build.sh,package.sh,START-HERE.txt,module,patch,tests} "$BOX/sources/mod3ds/"
(cd "$BOX/sources" && zip -qr -X "$OUT/sd-card-sources.zip" .)
(cd "$OUT" && sha256sum sd-card.zip sd-card-sources.zip > SHA256SUMS.txt && cat SHA256SUMS.txt)
