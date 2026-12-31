# SPDX-License-Identifier: GPL-3.0-or-later
# The direct line with the real ARM7 code, in an emulator, on a real IP network (TUN, as administrator): python3 arm_line.py module.bin game.sav
# The service has to be on the other side, at 10.78.0.1. Counts cycles like the ARM7: main memory is slow.
import fcntl, os, socket, struct, sys, time
from unicorn import *
from unicorn.arm_const import *
BASE, PLACE, SERV, STACK = 0x0221BACC, 0x0DFAC000, 0x03800000, 0x0380F000
binary, sav = open(sys.argv[1], 'rb').read(), open(sys.argv[2], 'rb').read()[:0x24000]
MASKED = os.environ.get('MASKED') == '1'; LIMIT = float(os.environ.get('LIMIT', '60'))
u = Uc(UC_ARCH_ARM, UC_MODE_THUMB); u.mem_map(0x02000000, 0x01000000); u.mem_map(PLACE & ~0xFFF, 0x20000); u.mem_map(SERV, 0x10000)
end = struct.unpack('<I', binary[12:16])[0]; u.mem_write(PLACE, binary); u.mem_write(BASE, sav); u.mem_write(0x02FFFE0C, b'IRAI')
init, run = struct.unpack('<2I', binary[24:32]); N = 9
DSW, TABLE, IP, BUF, OTHERS = SERV + 0x100, SERV + 0x400, SERV + 0x500, SERV + 0x800, SERV + 0x510
u.mem_write(IP, bytes([10, 78, 0, 2])); u.mem_write(OTHERS, bytes([10, 78, 0, 1, 2, 0, 0, 7, 7, 8])); u.mem_write(DSW, os.urandom(0x100)); S = [SERV + 0x1000 + i * 4 | 1 for i in range(N)]
u.mem_write(TABLE, struct.pack('<9I', *S[:5], 972, *S[5:8])); u.mem_write(SERV + 0x1000, b'\x70\x47\xc0\x46' * 16)
cycles, before, stack, writes = [0], [0], [1 << 32], []
def lines(): return cycles[0] / 2130
def block(uc, a, n, _): cycles[0] += n // 2 + 8
def memory(uc, kind, a, n, v, _):
    cycles[0] += 2 if a == before[0] + 4 else 18; before[0] = a             # Words in a row are cheap.
    if kind == UC_MEM_WRITE and 0x02000000 <= a < 0x03000000: writes.append(hex(a))
u.hook_add(UC_HOOK_BLOCK, block, begin=PLACE, end=end); u.hook_add(UC_HOOK_MEM_READ | UC_HOOK_MEM_WRITE, memory, begin=0x02000000, end=0x0FFFFFFF)
def registers(uc, o, n, _): return int(lines()) % 263 if o == 6 else (0 if MASKED else 1) if o == 0x208 else 0
u.mmio_map(0x04000000, 0x1000, registers, None, lambda *a: None, None)
tun = os.open('/dev/net/tun', os.O_RDWR | os.O_NONBLOCK); fcntl.ioctl(tun, 0x400454CA, struct.pack('16sH22x', b'notebook1', 0x1001))
s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
def conf(c, ip): fcntl.ioctl(s, c, struct.pack('16sHH4s16x', b'notebook1', socket.AF_INET, 0, socket.inet_aton(ip)))
conf(0x8916, '10.78.0.1'); conf(0x891C, '255.255.255.0'); fcntl.ioctl(s, 0x8914, struct.pack('16sH22x', b'notebook1', 0x41))
udp, sent = [0], []; t0 = time.time(); ip_func = [0]
def checksum16(b): x = sum(struct.unpack('>10H', b)); x = (x & 0xFFFF) + (x >> 16); return ~(x + (x >> 16)) & 0xFFFF
def service(uc, a, n, _):
    k = (a - SERV - 0x1000) // 4
    if a & 3 or not 0 <= k < 8: return
    stack[0] = min(stack[0], uc.reg_read(UC_ARM_REG_SP)) if PLACE <= uc.reg_read(UC_ARM_REG_SP) < end else stack[0]
    r = [uc.reg_read(x) for x in (UC_ARM_REG_R0, UC_ARM_REG_R1, UC_ARM_REG_R2, UC_ARM_REG_R3)]; es = 0
    if k == 0: es = IP
    if k == 1: es = OTHERS + 4
    if k == 2: es = 1
    if k == 4: es = int((time.time() - t0) * 1000) & 0xFFFFFFFF
    if k == 5:
        d = bytes(uc.mem_read(r[2], r[3])); assert len(d) <= 980; t = bytearray(struct.pack('>BBHHHBBH4s4s', 0x45, 0, 20 + len(d), 0, 0x4000, 64, r[1], 0, bytes([10, 78, 0, 2]), bytes(uc.mem_read(r[0], 4)))); t[10:12] = struct.pack('>H', checksum16(bytes(t))); os.write(tun, bytes(t) + d); sent.append(len(d)); es = 1
    if k == 6: ip_func[0] = r[0]
    if k == 7: es = OTHERS
    if k not in (3, 6): uc.reg_write(UC_ARM_REG_R0, es)
u.hook_add(UC_HOOK_CODE, service, begin=SERV + 0x1000, end=SERV + 0x1020)
def call(f, *a):
    for r, x in zip((UC_ARM_REG_R0, UC_ARM_REG_R1, UC_ARM_REG_R2, UC_ARM_REG_R3), a): u.reg_write(r, x)
    da = cycles[0]; u.reg_write(UC_ARM_REG_SP, STACK); u.reg_write(UC_ARM_REG_LR, SERV + 0x2001); u.emu_start(f | 1, SERV + 0x2000); assert u.reg_read(UC_ARM_REG_PC) == SERV + 0x2000 and u.reg_read(UC_ARM_REG_SP) == STACK; return cycles[0] - da
time.sleep(0.4); call(init, DSW, TABLE); longest = heavy = 0; when = {}
while time.time() - t0 < LIMIT:
    try:
        while True:
            p = os.read(tun, 2048)
            if p[0] == 0x45 and p[9] in (6, 17) and p[16:20] == bytes([10, 78, 0, 2]): u.mem_write(BUF, p); call(ip_func[0], BUF + 12, p[9], BUF + 20, len(p) - 20)
    except BlockingIOError: pass
    c = call(run); longest = max(longest, c)
    if c > 2130: heavy += c
    if c < 3000: time.sleep(0.002)
    if sent: when.setdefault(len(sent), (round(time.time() - t0, 1), round(heavy / 1e6, 1)))
    if len(sent) >= int(os.environ.get('PACKETS', '40')): break
free = stack[0] - (struct.unpack('<I', binary[8:12])[0]); assert not writes, writes[:3]
print('packets: seconds, millions of cycles', {k: v for k, v in when.items() if k <= 8})
print(f'ARM: {len(binary)} bytes, {end - PLACE} in memory, {len(sent)} packets, longest run {longest / 2130:.1f} lines, {cycles[0] / 33.5e6:.2f} s of processor in all, lowest stack {stack[0]:#x}')
