#!/usr/bin/env bash
# Prepares the files for the 3DS SD card: patched loader, Wi-Fi core and the notebook's module.
# Runs in the container described in mod3ds/Dockerfile: see README.md. The result is in mod3ds/SD.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; WORK="$HERE/work"; SD="$HERE/SD"
export DEVKITPRO="${DEVKITPRO:-/opt/devkitpro}"; export DEVKITARM="${DEVKITARM:-$DEVKITPRO/devkitARM}"; CC="$DEVKITARM/bin/arm-none-eabi-gcc"
# Pinned versions: the ones the patch and the module were written for.
LOADER=https://github.com/jsillick/nds-bootstrap;    LOADER_V=40917bcceb6fb2781ce3bd0ffa976f408e962695
CORE=https://github.com/jsillick/gen4-modern-wifi; CORE_V=6f7a32ee5dd54254fdc1c4f6aff3cdb44c1d7647
fetch() { rm -rf "$WORK/$1"; git init -q "$WORK/$1"; git -C "$WORK/$1" fetch -q --depth 1 "$2" "$3"; git -C "$WORK/$1" checkout -q FETCH_HEAD; }

[ -x "$CC" ] || { echo "devkitARM is missing from $DEVKITARM"; exit 1; }
mkdir -p "$WORK"; rm -rf "$SD"; mkdir -p "$SD/_nds"
fetch core "$CORE" "$CORE_V"; fetch loader "$LOADER" "$LOADER_V"
# The GPL asks for the sources next to the files: package.sh puts these in the release.
rm -rf "$HERE/sources"; mkdir -p "$HERE/sources"
git -C "$WORK/core" archive --format=tar.gz --prefix=gen4-modern-wifi/ -o "$HERE/sources/gen4-modern-wifi-${CORE_V:0:10}.tar.gz" HEAD
git -C "$WORK/loader" archive --format=tar.gz --prefix=nds-bootstrap/ -o "$HERE/sources/nds-bootstrap-${LOADER_V:0:10}.tar.gz" HEAD -- . ":(exclude)xcf" ":(exclude)images" ":(exclude)screenshots" # Artwork: not needed to build.

git -C "$WORK/core" apply "$HERE/patch/core.patch"; git -C "$WORK/loader" apply "$HERE/patch/nds-bootstrap.patch"

# LIVE_HOST: the service to send the game to, if not the one written in line.h.
WHERE=(); if [ -n "${LIVE_HOST:-}" ]; then [[ "$LIVE_HOST" =~ ^[A-Za-z0-9.-]+$ ]] || { echo "LIVE_HOST wants just the name, without https://"; exit 1; }; WHERE=("-DSITE=\"$LIVE_HOST\""); fi
echo "== 1/3 notebook module"
"$CC" -mcpu=arm7tdmi -mthumb -mthumb-interwork -O2 -std=gnu11 -Wall -Wextra -Werror -ffreestanding -fomit-frame-pointer -ffunction-sections -fdata-sections "${WHERE[@]}" \
  -nostdlib -Wl,--gc-sections -T "$HERE/module/vendor/linker_module.ld" -Wl,--defsym=__run_start__=0x0DFAC000 "$HERE/module/notebook.c" -lgcc -o "$WORK/notebook.elf"
"$DEVKITARM/bin/arm-none-eabi-objcopy" -O binary "$WORK/notebook.elf" "$SD/_nds/gen4-modern-wifi-tunnel-3ds.bin"
for f in ds_wifi.h ds_wifi_options.h ds_wifi_module.h; do cmp "$HERE/module/vendor/$f" "$WORK/core/include/$f"; done # Same interface, or they wouldn't understand each other.

echo "== 2/3 Wi-Fi core"
cmake -S "$WORK/core" -B "$WORK/core/build" -DGEN4_WIFI_TESTS=OFF; cmake --build "$WORK/core/build" --target gen4-modern-wifi-3ds
cp "$WORK/core/build/bin/gen4-modern-wifi-3ds.bin" "$SD/_nds/"

echo "== 3/3 loader"
command -v lzss >/dev/null || { mkdir -p "$WORK/bin"; cc "$WORK/loader/lzss.c" -o "$WORK/bin/lzss"; export PATH="$WORK/bin:$PATH"; }
make -C "$WORK/loader/retail" nightly; cp "$WORK/loader/retail/bin/nds-bootstrap-nightly.nds" "$SD/_nds/"

printf '[wifi]\r\nmodern_wifi = 1\r\ntunneling = 1\r\nremote_input = 0\r\n' > "$SD/_nds/wifi_options.ini"
cat > "$SD/_nds/notebook-licenses.txt" <<F
These files are free software under the GPL-3.0 license (https://www.gnu.org/licenses/gpl-3.0.html). Sources:
nds-bootstrap    $LOADER (commit $LOADER_V, with mod3ds/patch/nds-bootstrap.patch)
Wi-Fi core       $CORE (commit $CORE_V, with mod3ds/patch/core.patch)
module           mod3ds/module/notebook.c and line.h from this project
F
echo; echo "Done. Copy the contents of mod3ds/SD to the SD card:"; ls -l "$SD/_nds"
