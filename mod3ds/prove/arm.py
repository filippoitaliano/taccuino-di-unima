# SPDX-License-Identifier: GPL-3.0-or-later
# Esegue il modulo compilato per ARM7 in un emulatore di processore (pip install unicorn): python3 arm.py modulo.bin partita.sav
import struct, sys
from unicorn import *
from unicorn.arm_const import *
BASE, POSTO, SERV, PILA = 0x0221BACC, 0x0DFAC000, 0x03800000, 0x0380F000
binario, sav = open(sys.argv[1], 'rb').read(), open(sys.argv[2], 'rb').read()[:0x24000]
u = Uc(UC_ARCH_ARM, UC_MODE_THUMB); u.mem_map(0x02000000, 0x01000000); u.mem_map(POSTO & ~0xFFF, 0x20000); u.mem_map(SERV, 0x10000)
u.mem_write(POSTO, binario); u.mem_write(BASE, sav); u.mem_write(0x02FFFE0C, b'IRAI'); OROLOGIO = bytes([0x26, 0x12, 0x24, 4, 0x61, 0x05, 0x30, 0]); u.mem_write(0x02FFFDE8, OROLOGIO)
magic, opt, ini, fine, dim, somma, init, run = struct.unpack('<8I', binario[:32]); assert (magic, opt, ini, dim, somma) == (0x324D5744, 2, POSTO, 0, 0) and fine <= POSTO + 0x20000 and init & run & 1
DSW, TAV, IP, BUF = SERV + 0x100, SERV + 0x400, SERV + 0x500, SERV + 0x600; u.mem_write(IP, bytes([192, 168, 1, 7])); S = [SERV + 0x1000 + i * 4 | 1 for i in range(8)]; u.mem_write(TAV, struct.pack('<9I', *S[:5], 972, *S[5:])); u.mem_write(SERV + 0x1000, b'\x70\x47\xc0\x46' * 8)
u.mmio_map(0x04000000, 0x1000, lambda uc, o, n, _: istr[0] // 400 % 263 if o == 6 else 1, None, lambda *a: None, None) # Lo schermo; interruzioni accese. La linea verso il sito la prova arm_linea.py.
ora, pacchi, ascolto, scritte, storte, istr = [5000], [], [0], [], [], [0]
def servizio(uc, a, n, _):
    istr[0] += 1; k = (a - SERV - 0x1000) // 4
    if not 0 <= k < 8 or (a & 3): return
    r = [uc.reg_read(x) for x in (UC_ARM_REG_R0, UC_ARM_REG_R1, UC_ARM_REG_R2, UC_ARM_REG_R3)]
    if k in (0, 1): uc.reg_write(UC_ARM_REG_R0, IP)
    if k in (5, 7): uc.reg_write(UC_ARM_REG_R0, 0)
    if k == 2: pacchi.append((bytes(uc.mem_read(r[0], 4)), r[1], bytes(uc.mem_read(r[2], r[3])))); uc.reg_write(UC_ARM_REG_R0, 1)
    if k == 3: ascolto[0] = r[1]; assert r[0] == 52533
    if k == 4: uc.reg_write(UC_ARM_REG_R0, ora[0])
def memoria(uc, tipo, a, n, v, _):
    if a % n: storte.append(hex(a))                                   # L'ARM7 legge storto se l'indirizzo non e' allineato.
    if tipo == UC_MEM_WRITE and 0x02000000 <= a < 0x03000000: scritte.append(hex(a))
u.hook_add(UC_HOOK_CODE, servizio); u.hook_add(UC_HOOK_MEM_READ | UC_HOOK_MEM_WRITE, memoria)
def chiama(f, *a):
    for r, x in zip((UC_ARM_REG_R0, UC_ARM_REG_R1, UC_ARM_REG_R2), a): u.reg_write(r, x)
    u.reg_write(UC_ARM_REG_SP, PILA); u.reg_write(UC_ARM_REG_LR, SERV + 0x2001); istr[0] = 0; u.emu_start(f | 1, SERV + 0x2000, count=2000000); assert u.reg_read(UC_ARM_REG_PC) == SERV + 0x2000; return istr[0]
chiama(init, DSW, TAV); assert ascolto[0]; massimo = 0
def gira(ms):
    global massimo
    for _ in range(ms // 16): ora[0] += 16; massimo = max(massimo, chiama(run))
gira(3000); assert pacchi and all(p[0] == b'\xff' * 4 and p[2][:5] == b'TUN1\x01' for p in pacchi); pacchi.clear()
u.mem_write(BUF, b'TUN1\x81\x01' + bytes(14)); u.mem_write(IP + 8, bytes([192, 168, 1, 20])); chiama(ascolto[0], IP + 8, BUF, 20); gira(7000); u.mem_write(BUF + 5, b'\0'); chiama(ascolto[0], IP + 8, BUF, 20); gira(7000)
visto = bytearray(0x24000); coperto = 0; vive = [p[20:] for _, _, p in pacchi if p[4] == 3]; assert vive and all(len(v) == 224 and v[212:220] == OROLOGIO and v[221:] == bytes(3) for v in vive)
for d, porta, p in pacchi:
    assert d == bytes([192, 168, 1, 20]) and porta == 52533 and p[:4] == b'TUN1' and p[5] == 1 and p[8:12] == b'IRAI' and len(p) <= 972
    if p[4] == 2: a = struct.unpack('<I', p[12:16])[0]; visto[a:a + len(p) - 20] = p[20:]; coperto += len(p) - 20
for a, n in ((0, 0x18400), (0x1D900, 0x5C), (0x20E00, 0x1CC), (0x18400, 0x9C0), (0x18E00, 0x534), (0x19400, 0x68), (0x19500, 0x9C), (0x21200, 0xEC), (0x20100, 0x3EC), (0x21600, 0x4D4)): assert visto[a:a + n] == sav[a:a + n], hex(a)
assert not scritte and not storte, (scritte[:3], storte[:3])
print(f'ARM: {len(binario)} byte, {len(pacchi)} pacchetti giusti, nessuna scrittura nel gioco, nessun accesso storto, al massimo {massimo} istruzioni per giro')
