# SPDX-License-Identifier: GPL-3.0-or-later
# Runs the module compiled for ARM7 in a processor emulator (pip install unicorn): python3 arm.py module.bin game.sav
import struct, sys
from unicorn import *
from unicorn.arm_const import *
BASE, PLACE, SERV, STACK = 0x0221BACC, 0x0DFAC000, 0x03800000, 0x0380F000
binary, sav = open(sys.argv[1], 'rb').read(), open(sys.argv[2], 'rb').read()[:0x24000]
u = Uc(UC_ARCH_ARM, UC_MODE_THUMB); u.mem_map(0x02000000, 0x01000000); u.mem_map(PLACE & ~0xFFF, 0x20000); u.mem_map(SERV, 0x10000)
u.mem_write(PLACE, binary); u.mem_write(BASE, sav); u.mem_write(0x02FFFE0C, b'IRAI'); CLOCK = bytes([0x26, 0x12, 0x24, 4, 0x61, 0x05, 0x30, 0]); u.mem_write(0x02FFFDE8, CLOCK)
magic, opt, start, end, size, checksum, init, run = struct.unpack('<8I', binary[:32]); assert (magic, opt, start, size, checksum) == (0x324D5744, 2, PLACE, 0, 0) and end <= PLACE + 0x20000 and init & run & 1
DSW, TABLE, IP, BUF = SERV + 0x100, SERV + 0x400, SERV + 0x500, SERV + 0x600; u.mem_write(IP, bytes([192, 168, 1, 7])); S = [SERV + 0x1000 + i * 4 | 1 for i in range(8)]; u.mem_write(TABLE, struct.pack('<9I', *S[:5], 972, *S[5:])); u.mem_write(SERV + 0x1000, b'\x70\x47\xc0\x46' * 8)
u.mmio_map(0x04000000, 0x1000, lambda uc, o, n, _: steps[0] // 400 % 263 if o == 6 else 1, None, lambda *a: None, None) # The screen; interrupts on. The line to the website is tested by arm_line.py.
now, packets, listener, writes, crooked, steps = [5000], [], [0], [], [], [0]
def service(uc, a, n, _):
    steps[0] += 1; k = (a - SERV - 0x1000) // 4
    if not 0 <= k < 8 or (a & 3): return
    r = [uc.reg_read(x) for x in (UC_ARM_REG_R0, UC_ARM_REG_R1, UC_ARM_REG_R2, UC_ARM_REG_R3)]
    if k in (0, 1): uc.reg_write(UC_ARM_REG_R0, IP)
    if k in (5, 7): uc.reg_write(UC_ARM_REG_R0, 0)
    if k == 2: packets.append((bytes(uc.mem_read(r[0], 4)), r[1], bytes(uc.mem_read(r[2], r[3])))); uc.reg_write(UC_ARM_REG_R0, 1)
    if k == 3: listener[0] = r[1]; assert r[0] == 52533
    if k == 4: uc.reg_write(UC_ARM_REG_R0, now[0])
def memory(uc, kind, a, n, v, _):
    if a % n: crooked.append(hex(a))                                   # The ARM7 reads crooked data if the address isn't aligned.
    if kind == UC_MEM_WRITE and 0x02000000 <= a < 0x03000000: writes.append(hex(a))
u.hook_add(UC_HOOK_CODE, service); u.hook_add(UC_HOOK_MEM_READ | UC_HOOK_MEM_WRITE, memory)
def call(f, *a):
    for r, x in zip((UC_ARM_REG_R0, UC_ARM_REG_R1, UC_ARM_REG_R2), a): u.reg_write(r, x)
    u.reg_write(UC_ARM_REG_SP, STACK); u.reg_write(UC_ARM_REG_LR, SERV + 0x2001); steps[0] = 0; u.emu_start(f | 1, SERV + 0x2000, count=2000000); assert u.reg_read(UC_ARM_REG_PC) == SERV + 0x2000; return steps[0]
call(init, DSW, TABLE); assert listener[0]; longest = 0
def run_for(ms):
    global longest
    for _ in range(ms // 16): now[0] += 16; longest = max(longest, call(run))
run_for(3000); assert packets and all(p[0] == b'\xff' * 4 and p[2][:5] == b'TUN1\x01' for p in packets); packets.clear()
u.mem_write(BUF, b'TUN1\x81\x01' + bytes(14)); u.mem_write(IP + 8, bytes([192, 168, 1, 20])); call(listener[0], IP + 8, BUF, 20); run_for(7000); u.mem_write(BUF + 5, b'\0'); call(listener[0], IP + 8, BUF, 20); run_for(7000)
seen = bytearray(0x24000); covered = 0; lives = [p[20:] for _, _, p in packets if p[4] == 3]; assert lives and all(len(v) == 224 and v[212:220] == CLOCK and v[221:] == bytes(3) for v in lives)
for d, port, p in packets:
    assert d == bytes([192, 168, 1, 20]) and port == 52533 and p[:4] == b'TUN1' and p[5] == 1 and p[8:12] == b'IRAI' and len(p) <= 972
    if p[4] == 2: a = struct.unpack('<I', p[12:16])[0]; seen[a:a + len(p) - 20] = p[20:]; covered += len(p) - 20
for a, n in ((0, 0x18400), (0x1D900, 0x5C), (0x20E00, 0x1CC), (0x18400, 0x9C0), (0x18E00, 0x534), (0x19400, 0x68), (0x19500, 0x9C), (0x21200, 0xEC), (0x20100, 0x3EC), (0x21600, 0x4D4)): assert seen[a:a + n] == sav[a:a + n], hex(a)
assert not writes and not crooked, (writes[:3], crooked[:3])
print(f'ARM: {len(binary)} bytes, {len(packets)} correct packets, no writes to the game, no crooked reads, at most {longest} instructions per run')
