#!/usr/bin/env bash
# Scarica il nucleo Wi-Fi nella versione fissata, applica la patch e prova la parte di rete aggiunta. Vuole gcc. Gira su GitHub Actions.
set -euo pipefail
QUI="$(cd "$(dirname "$0")/.." && pwd)"; D="$(mktemp -d)"; trap 'rm -rf "$D"' EXIT
eval "$(grep '^NUCLEO=' "$QUI/costruisci.sh")"
git init -q "$D/n"; git -C "$D/n" fetch -q --depth 1 "$NUCLEO" "$NUCLEO_V"; git -C "$D/n" checkout -q FETCH_HEAD; git -C "$D/n" apply "$QUI/patch/nucleo.patch"
for f in ds_wifi.h ds_wifi_options.h ds_wifi_module.h; do cmp "$QUI/modulo/terzi/$f" "$D/n/include/$f"; done
gcc -std=gnu11 -g -O1 -Wall -fsanitize=address,undefined -fno-sanitize=alignment -fno-sanitize-recover -DHOST_NAME='"Nintendo 3DS"' -I "$D/n/include" -I "$D/n/source/wifi" "$QUI/prove/nucleo_rete.c" -o "$D/prova"
"$D/prova"
