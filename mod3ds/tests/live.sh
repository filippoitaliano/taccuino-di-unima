#!/usr/bin/env bash
# The 3DS module, on a PC, against the real service on the Internet: DNS, TCP, TLS and WebSocket with the real server in between.
# Needs Linux, gcc -m32 and sudo (a fake network card and some iptables). Runs on GitHub Actions: nothing here is simulated, except the console.
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"; D="$(mktemp -d)"
SITE="$(sed -n 's/^#define SITE "\(.*\)"$/\1/p' "$HERE/module/line.h")"
gunzip -c "$HERE/../src/tests/samples/white.sav.gz" > "$D/white.sav"
ID="$(python3 -c 'import struct,sys; print(struct.unpack_from("<H", open(sys.argv[1],"rb").read(), 0x19414)[0])' "$D/white.sav")"
gcc -m32 -g -O1 -Wall -Wextra -Werror -Wno-int-to-pointer-cast "$HERE/tests/bench.c" -o "$D/bench"
echo "Waking https://$SITE"; for _ in $(seq 24); do curl -fsS -m 20 "https://$SITE/health" && break || sleep 5; done; echo
sudo sysctl -qw net.ipv4.ip_forward=1
sudo iptables -t nat -A POSTROUTING -s 10.77.0.0/24 -j MASQUERADE; sudo iptables -I FORWARD -s 10.77.0.0/24 -j ACCEPT; sudo iptables -I FORWARD -d 10.77.0.0/24 -j ACCEPT
(for _ in $(seq 60); do echo line; sleep 2; done; echo end) | sudo env TUN=1 "$D/bench" IRAI 0x0221BACC "$D/white.sav" 127.0.0.1 52699 > "$D/bench.txt" 2>&1 &
for i in $(seq 14); do
  sleep 7; R="$(curl -sS -m 20 "https://$SITE/find?name=Zo%C3%A8&id=$ID" || true)"; echo "$((i * 7)) s: $(tail -1 "$D/bench.txt" | cut -c1-20)"
  case "$R" in *'"state":"game"'*) echo "Connected: the test game reached https://$SITE"; exit 0;; esac
done
echo "It did not connect."; sort "$D/bench.txt" | uniq -c | cut -c1-60; exit 1
