# SPDX-License-Identifier: GPL-3.0-or-later
# La linea diretta con il codice ARM7 vero, in un emulatore, su una rete IP vera (TUN, da amministratore): python3 arm_linea.py modulo.bin partita.sav
# Dall'altra parte ci vuole il servizio, su 10.78.0.1. Conta i cicli come sull'ARM7: la memoria principale e' lenta.
import fcntl, os, socket, struct, sys, time
from unicorn import *
from unicorn.arm_const import *
BASE, POSTO, SERV, PILA = 0x0221BACC, 0x0DFAC000, 0x03800000, 0x0380F000
binario, sav = open(sys.argv[1], 'rb').read(), open(sys.argv[2], 'rb').read()[:0x24000]
CHIUSE = os.environ.get('CHIUSE') == '1'; LIMITE = float(os.environ.get('LIMITE', '60'))
u = Uc(UC_ARCH_ARM, UC_MODE_THUMB); u.mem_map(0x02000000, 0x01000000); u.mem_map(POSTO & ~0xFFF, 0x20000); u.mem_map(SERV, 0x10000)
fine = struct.unpack('<I', binario[12:16])[0]; u.mem_write(POSTO, binario); u.mem_write(BASE, sav); u.mem_write(0x02FFFE0C, b'IRAI')
init, run = struct.unpack('<2I', binario[24:32]); N = 9
DSW, TAV, IP, BUF, ALTRI = SERV + 0x100, SERV + 0x400, SERV + 0x500, SERV + 0x800, SERV + 0x510
u.mem_write(IP, bytes([10, 78, 0, 2])); u.mem_write(ALTRI, bytes([10, 78, 0, 1, 2, 0, 0, 7, 7, 8])); u.mem_write(DSW, os.urandom(0x100)); S = [SERV + 0x1000 + i * 4 | 1 for i in range(N)]
u.mem_write(TAV, struct.pack('<9I', *S[:5], 972, *S[5:8])); u.mem_write(SERV + 0x1000, b'\x70\x47\xc0\x46' * 16)
cicli, prima, pila, scritte = [0], [0], [1 << 32], []
def righe(): return cicli[0] / 2130
def blocco(uc, a, n, _): cicli[0] += n // 2 + 8
def memoria(uc, tipo, a, n, v, _):
    cicli[0] += 2 if a == prima[0] + 4 else 18; prima[0] = a             # Le parole in fila costano poco.
    if tipo == UC_MEM_WRITE and 0x02000000 <= a < 0x03000000: scritte.append(hex(a))
u.hook_add(UC_HOOK_BLOCK, blocco, begin=POSTO, end=fine); u.hook_add(UC_HOOK_MEM_READ | UC_HOOK_MEM_WRITE, memoria, begin=0x02000000, end=0x0FFFFFFF)
def registri(uc, o, n, _): return int(righe()) % 263 if o == 6 else (0 if CHIUSE else 1) if o == 0x208 else 0
u.mmio_map(0x04000000, 0x1000, registri, None, lambda *a: None, None)
tun = os.open('/dev/net/tun', os.O_RDWR | os.O_NONBLOCK); fcntl.ioctl(tun, 0x400454CA, struct.pack('16sH22x', b'taccuino1', 0x1001))
s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
def conf(c, ip): fcntl.ioctl(s, c, struct.pack('16sHH4s16x', b'taccuino1', socket.AF_INET, 0, socket.inet_aton(ip)))
conf(0x8916, '10.78.0.1'); conf(0x891C, '255.255.255.0'); fcntl.ioctl(s, 0x8914, struct.pack('16sH22x', b'taccuino1', 0x41))
udp, spediti = [0], []; t0 = time.time(); ip_func = [0]
def controllo(b): x = sum(struct.unpack('>10H', b)); x = (x & 0xFFFF) + (x >> 16); return ~(x + (x >> 16)) & 0xFFFF
def servizio(uc, a, n, _):
    k = (a - SERV - 0x1000) // 4
    if a & 3 or not 0 <= k < 8: return
    pila[0] = min(pila[0], uc.reg_read(UC_ARM_REG_SP)) if POSTO <= uc.reg_read(UC_ARM_REG_SP) < fine else pila[0]
    r = [uc.reg_read(x) for x in (UC_ARM_REG_R0, UC_ARM_REG_R1, UC_ARM_REG_R2, UC_ARM_REG_R3)]; es = 0
    if k == 0: es = IP
    if k == 1: es = ALTRI + 4
    if k == 2: es = 1
    if k == 4: es = int((time.time() - t0) * 1000) & 0xFFFFFFFF
    if k == 5:
        d = bytes(uc.mem_read(r[2], r[3])); assert len(d) <= 980; t = bytearray(struct.pack('>BBHHHBBH4s4s', 0x45, 0, 20 + len(d), 0, 0x4000, 64, r[1], 0, bytes([10, 78, 0, 2]), bytes(uc.mem_read(r[0], 4)))); t[10:12] = struct.pack('>H', controllo(bytes(t))); os.write(tun, bytes(t) + d); spediti.append(len(d)); es = 1
    if k == 6: ip_func[0] = r[0]
    if k == 7: es = ALTRI
    if k not in (3, 6): uc.reg_write(UC_ARM_REG_R0, es)
u.hook_add(UC_HOOK_CODE, servizio, begin=SERV + 0x1000, end=SERV + 0x1020)
def chiama(f, *a):
    for r, x in zip((UC_ARM_REG_R0, UC_ARM_REG_R1, UC_ARM_REG_R2, UC_ARM_REG_R3), a): u.reg_write(r, x)
    da = cicli[0]; u.reg_write(UC_ARM_REG_SP, PILA); u.reg_write(UC_ARM_REG_LR, SERV + 0x2001); u.emu_start(f | 1, SERV + 0x2000); assert u.reg_read(UC_ARM_REG_PC) == SERV + 0x2000 and u.reg_read(UC_ARM_REG_SP) == PILA; return cicli[0] - da
time.sleep(0.4); chiama(init, DSW, TAV); massimo = pesanti = 0; quando = {}
while time.time() - t0 < LIMITE:
    try:
        while True:
            p = os.read(tun, 2048)
            if p[0] == 0x45 and p[9] in (6, 17) and p[16:20] == bytes([10, 78, 0, 2]): u.mem_write(BUF, p); chiama(ip_func[0], BUF + 12, p[9], BUF + 20, len(p) - 20)
    except BlockingIOError: pass
    c = chiama(run); massimo = max(massimo, c)
    if c > 2130: pesanti += c
    if c < 3000: time.sleep(0.002)
    if spediti: quando.setdefault(len(spediti), (round(time.time() - t0, 1), round(pesanti / 1e6, 1)))
    if len(spediti) >= int(os.environ.get('PACCHETTI', '40')): break
libera = pila[0] - (struct.unpack('<I', binario[8:12])[0]); assert not scritte, scritte[:3]
print('pacchetti: secondi, milioni di cicli', {k: v for k, v in quando.items() if k <= 8})
print(f'ARM: {len(binario)} byte, {fine - POSTO} in memoria, {len(spediti)} pacchetti, il giro piu\' lungo {massimo / 2130:.1f} righe, {cicli[0] / 33.5e6:.2f} s di processore in tutto, pila minima {pila[0]:#x}')
