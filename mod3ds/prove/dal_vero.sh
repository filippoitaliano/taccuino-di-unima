#!/usr/bin/env bash
# Il modulo del 3DS, su un PC, contro il servizio vero su Internet: DNS, TCP, TLS e WebSocket con il server vero in mezzo.
# Vuole Linux, gcc -m32 e sudo (una scheda di rete finta e un po' di iptables). Gira su GitHub Actions: qui niente e' simulato, tranne la console.
set -euo pipefail
QUI="$(cd "$(dirname "$0")/.." && pwd)"; D="$(mktemp -d)"
SITO="$(sed -n 's/^#define SITO "\(.*\)"$/\1/p' "$QUI/modulo/linea.h")"
gunzip -c "$QUI/../src/prove/campioni/bianco.sav.gz" > "$D/bianco.sav"
ID="$(python3 -c 'import struct,sys; print(struct.unpack_from("<H", open(sys.argv[1],"rb").read(), 0x19414)[0])' "$D/bianco.sav")"
gcc -m32 -g -O1 -Wall -Wextra -Werror -Wno-int-to-pointer-cast "$QUI/prove/banco.c" -o "$D/banco"
echo "Sveglio https://$SITO"; for _ in $(seq 24); do curl -fsS -m 20 "https://$SITO/salute" && break || sleep 5; done; echo
sudo sysctl -qw net.ipv4.ip_forward=1
sudo iptables -t nat -A POSTROUTING -s 10.77.0.0/24 -j MASQUERADE; sudo iptables -I FORWARD -s 10.77.0.0/24 -j ACCEPT; sudo iptables -I FORWARD -d 10.77.0.0/24 -j ACCEPT
(for _ in $(seq 60); do echo linea; sleep 2; done; echo fine) | sudo env TUN=1 "$D/banco" IRAI 0x0221BACC "$D/bianco.sav" 127.0.0.1 52699 > "$D/banco.txt" 2>&1 &
for i in $(seq 14); do
  sleep 7; R="$(curl -sS -m 20 "https://$SITO/cerca?nome=Zo%C3%A8&id=$ID" || true)"; echo "$((i * 7)) s: $(tail -1 "$D/banco.txt" | cut -c1-20)"
  case "$R" in *'"stato":"gioco"'*) echo "Collegato: la partita di prova e' arrivata a https://$SITO"; exit 0;; esac
done
echo "Non si e' collegato."; sort "$D/banco.txt" | uniq -c | cut -c1-60; exit 1
