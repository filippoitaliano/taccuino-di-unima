#!/usr/bin/env bash
# Downloads the pinned version of the Wi-Fi core, applies the patch and tests the network part we add. Needs gcc. Runs on GitHub Actions.
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"; D="$(mktemp -d)"; trap 'rm -rf "$D"' EXIT
eval "$(grep '^CORE=' "$HERE/build.sh")"
git init -q "$D/n"; git -C "$D/n" fetch -q --depth 1 "$CORE" "$CORE_V"; git -C "$D/n" checkout -q FETCH_HEAD; git -C "$D/n" apply "$HERE/patch/core.patch"
for f in ds_wifi.h ds_wifi_options.h ds_wifi_module.h; do cmp "$HERE/module/vendor/$f" "$D/n/include/$f"; done
gcc -std=gnu11 -g -O1 -Wall -fsanitize=address,undefined -fno-sanitize=alignment -fno-sanitize-recover -DHOST_NAME='"Nintendo 3DS"' -I "$D/n/include" -I "$D/n/source/wifi" "$HERE/tests/core_net.c" -o "$D/test"
"$D/test"
