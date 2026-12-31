#!/usr/bin/env bash
# Prepara i file per la scheda SD del 3DS: loader modificato, nucleo Wi-Fi e modulo del taccuino.
# Gira nel contenitore descritto in mod3ds/Dockerfile: vedi LEGGIMI.md. Il risultato è in mod3ds/SD.
set -euo pipefail
QUI="$(cd "$(dirname "$0")" && pwd)"; LAVORO="$QUI/lavoro"; SD="$QUI/SD"
export DEVKITPRO="${DEVKITPRO:-/opt/devkitpro}"; export DEVKITARM="${DEVKITARM:-$DEVKITPRO/devkitARM}"; CC="$DEVKITARM/bin/arm-none-eabi-gcc"
# Versioni fissate: sono quelle su cui la patch e il modulo sono stati scritti.
LOADER=https://github.com/jsillick/nds-bootstrap;    LOADER_V=40917bcceb6fb2781ce3bd0ffa976f408e962695
NUCLEO=https://github.com/jsillick/gen4-modern-wifi; NUCLEO_V=6f7a32ee5dd54254fdc1c4f6aff3cdb44c1d7647
prendi() { rm -rf "$LAVORO/$1"; git init -q "$LAVORO/$1"; git -C "$LAVORO/$1" fetch -q --depth 1 "$2" "$3"; git -C "$LAVORO/$1" checkout -q FETCH_HEAD; }

[ -x "$CC" ] || { echo "Manca devkitARM in $DEVKITARM"; exit 1; }
mkdir -p "$LAVORO"; rm -rf "$SD"; mkdir -p "$SD/_nds"
prendi nucleo "$NUCLEO" "$NUCLEO_V"; prendi loader "$LOADER" "$LOADER_V"

git -C "$LAVORO/nucleo" apply "$QUI/patch/nucleo.patch"; git -C "$LAVORO/loader" apply "$QUI/patch/nds-bootstrap.patch"

# DIRETTA: il servizio a cui mandare la partita, se non è quello scritto in linea.h.
DOVE=(); if [ -n "${DIRETTA:-}" ]; then [[ "$DIRETTA" =~ ^[A-Za-z0-9.-]+$ ]] || { echo "DIRETTA vuole solo il nome, senza https://"; exit 1; }; DOVE=("-DSITO=\"$DIRETTA\""); fi
echo "== 1/3 modulo del taccuino"
"$CC" -mcpu=arm7tdmi -mthumb -mthumb-interwork -O2 -std=gnu11 -Wall -Wextra -Werror -ffreestanding -fomit-frame-pointer -ffunction-sections -fdata-sections "${DOVE[@]}" \
  -nostdlib -Wl,--gc-sections -T "$QUI/modulo/terzi/linker_module.ld" -Wl,--defsym=__run_start__=0x0DFAC000 "$QUI/modulo/taccuino.c" -lgcc -o "$LAVORO/taccuino.elf"
"$DEVKITARM/bin/arm-none-eabi-objcopy" -O binary "$LAVORO/taccuino.elf" "$SD/_nds/gen4-modern-wifi-tunnel-3ds.bin"
for f in ds_wifi.h ds_wifi_options.h ds_wifi_module.h; do cmp "$QUI/modulo/terzi/$f" "$LAVORO/nucleo/include/$f"; done # Stessa interfaccia, o non si capirebbero.

echo "== 2/3 nucleo Wi-Fi"
cmake -S "$LAVORO/nucleo" -B "$LAVORO/nucleo/build" -DGEN4_WIFI_TESTS=OFF; cmake --build "$LAVORO/nucleo/build" --target gen4-modern-wifi-3ds
cp "$LAVORO/nucleo/build/bin/gen4-modern-wifi-3ds.bin" "$SD/_nds/"

echo "== 3/3 loader"
command -v lzss >/dev/null || { mkdir -p "$LAVORO/bin"; cc "$LAVORO/loader/lzss.c" -o "$LAVORO/bin/lzss"; export PATH="$LAVORO/bin:$PATH"; }
make -C "$LAVORO/loader/retail" nightly; cp "$LAVORO/loader/retail/bin/nds-bootstrap-nightly.nds" "$SD/_nds/"

printf '[wifi]\r\nmodern_wifi = 1\r\ntunneling = 1\r\nremote_input = 0\r\n' > "$SD/_nds/wifi_options.ini"
cat > "$SD/_nds/taccuino-licenze.txt" <<F
Questi file sono software libero, licenza GPL-3.0 (https://www.gnu.org/licenses/gpl-3.0.html). Sorgenti:
nds-bootstrap    $LOADER (commit $LOADER_V, con mod3ds/patch/nds-bootstrap.patch)
nucleo Wi-Fi     $NUCLEO (commit $NUCLEO_V, con mod3ds/patch/nucleo.patch)
modulo           mod3ds/modulo/taccuino.c e linea.h di questo progetto
F
echo; echo "Pronto. Copia il contenuto di mod3ds/SD nella scheda SD:"; ls -l "$SD/_nds"
