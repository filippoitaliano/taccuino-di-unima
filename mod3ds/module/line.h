// SPDX-License-Identifier: GPL-3.0-or-later
// The direct line between the 3DS and the website: DNS, TCP, TLS 1.3 (X25519, ChaCha20-Poly1305, SHA-256) and WebSocket, the bare minimum.
// It runs on a stack of its own and stops often (breathe): this processor also handles the game's sound and buttons, and they come first.
// It does not check the server's certificate: nobody can read along the way, but whoever controls the network could pose as the website.
// The only thing that travels is the game's data.
#pragma once
#include <stdint.h>
#include <string.h>
#include "vendor/ds_wifi_module.h"

#ifdef __arm__
#define FAST __attribute__((target("arm"), noinline)) // Thumb has no 64-bit multiplications.
#define SCANLINE() (*(volatile uint16_t*)0x04000006)        // The line the screen is drawing: the only fine clock there is.
uint32_t line_cpsr(void);
#define IRQ_ON() (*(volatile uint32_t*)0x04000208 != 0 && (line_cpsr() & 0x80) == 0)
__asm__(".pushsection .text\n.arm\n.align 2\n"
	".global line_switch\n.type line_switch, %function\nline_switch:\n\tpush {r4-r11, lr}\n\tstr sp, [r0]\n\tmov sp, r1\n\tpop {r4-r11, lr}\n\tbx lr\n"
	".global line_cpsr\n.type line_cpsr, %function\nline_cpsr:\n\tmrs r0, cpsr\n\tbx lr\n.thumb\n.popsection\n");
#define EMPTY_STACK 9 // r4-r11 and the address to start from.
#define OUR_OWN     __attribute__((used, target("arm"), optimize("no-tree-loop-distribute-patterns")))
typedef struct { uint32_t w[8]; } Eight;
OUR_OWN void *memcpy(void *a, const void *from, size_t n) // Memory is slow, but much cheaper in bursts.
{
	uint8_t *x = a;
	const uint8_t *y = from;
	if(n >= 16)
	{
		for(; (uintptr_t)x & 3; n--) *x++ = *y++;
		const uint32_t skew = ((uintptr_t)y & 3) * 8;
		if(skew == 0)
		{
			for(; n >= 32; x += 32, y += 32, n -= 32) *(Eight*)x = *(const Eight*)y;
			for(; n >= 4; x += 4, y += 4, n -= 4) *(uint32_t*)x = *(const uint32_t*)y;
		}
		else
		{
			const uint32_t *w = (const uint32_t*)(y - skew / 8);
			for(uint32_t p = *w++; n >= 4; x += 4, y += 4, n -= 4) { const uint32_t q = *w++; *(uint32_t*)x = p>>skew | q<<(32 - skew); p = q; }
		}
	}
	while(n-- > 0) *x++ = *y++;
	return a;
}
OUR_OWN void *memset(void *a, int v, size_t n) { uint8_t *x = a; while(n-- > 0) *x++ = (uint8_t)v; return a; }
OUR_OWN int memcmp(const void *a, const void *b, size_t n) { const uint8_t *x = a, *y = b; for(; n > 0; x++, y++, n--) if(*x != *y) return *x - *y; return 0; }
OUR_OWN size_t strlen(const char *a) { size_t n = 0; while(a[n]) n++; return n; }
#else // The test bench, on a 32-bit PC.
#define FAST
__asm__(".pushsection .text\n.globl line_switch\nline_switch:\n\tmovl 4(%esp), %eax\n\tmovl 8(%esp), %edx\n\tpushl %ebp\n\tpushl %ebx\n\tpushl %esi\n\tpushl %edi\n\tmovl %esp, (%eax)\n\tmovl %edx, %esp\n\tpopl %edi\n\tpopl %esi\n\tpopl %ebx\n\tpopl %ebp\n\tret\n.popsection\n");
#define EMPTY_STACK 5
#endif
void line_switch(void **mine, void *other);

#ifndef SITE
#define SITE "animaletti-diretta.onrender.com"
#endif
#ifndef SITE_PORT
#define SITE_PORT 443
#endif
#define LINES_FRAME  263u
#define LINES_IRQ    80u   // How many lines at a time when the game can interrupt us.
#define LINES_MASKED 12u   // And how many when it can't: the sound updates every 82.
#define MSS          960u
#define INBOX        8192u // Bytes received and not read yet.

// ── stack and time ──
static const DswServices *l_s;
static uint32_t l_stack[2048] __attribute__((aligned(8)));
static void *l_mine, *l_host;
static uint32_t l_start, l_allowed, l_wanted, l_free, l_hasFree;

static void rest(void) { line_switch(&l_mine, l_host); }
static void breathe(void)
{
	const uint32_t r = SCANLINE();
	if((r >= l_start ? r - l_start : r + LINES_FRAME - l_start) >= l_allowed) rest();
}
static void waitMs(uint32_t ms) { const uint32_t t = l_s->getMs(); do rest(); while(l_s->getMs() - t < ms); }

static uint32_t be16(const uint8_t *p) { return (uint32_t)p[0]<<8 | p[1]; }
static uint32_t be32(const uint8_t *p) { return be16(p)<<16 | be16(p + 2); }
static void put16(uint8_t *p, uint32_t v) { p[0] = v>>8; p[1] = v; }
static void put32(uint8_t *p, uint32_t v) { put16(p, v>>16); put16(p + 2, v); }
static uint32_t le32(const uint8_t *p) { return p[0] | (uint32_t)p[1]<<8 | (uint32_t)p[2]<<16 | (uint32_t)p[3]<<24; }
static void putLe(uint8_t *p, uint32_t v) { p[0] = v; p[1] = v>>8; p[2] = v>>16; p[3] = v>>24; }

// ── SHA-256, HMAC, HKDF ──
typedef struct { uint32_t h[8], n; uint8_t b[64]; } Sha;
static const uint32_t SHA_K[64] = {
	0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
	0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
	0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
	0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2,
};
#define ROTR(x, n) ((x)>>(n) | (x)<<(32 - (n)))
FAST static void shaBlock(uint32_t h[8], const uint8_t *p)
{
	uint32_t w[16];
	for(uint32_t i = 0; i < 16; i++) w[i] = be32(p + i * 4);
	uint32_t a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], k = h[7];
	#define STEP(a, b, c, d, e, f, g, k, j) do { \
		uint32_t x = w[(i + j) & 15]; \
		if(i >= 16) { const uint32_t u = w[(i + j + 1) & 15], v = w[(i + j + 14) & 15]; w[(i + j) & 15] = x += w[(i + j + 9) & 15] + (ROTR(u, 7) ^ ROTR(u, 18) ^ u>>3) + (ROTR(v, 17) ^ ROTR(v, 19) ^ v>>10); } \
		k += x + SHA_K[i + j] + (ROTR(e, 6) ^ ROTR(e, 11) ^ ROTR(e, 25)) + (g ^ (e & (f ^ g))); \
		d += k; \
		k += (ROTR(a, 2) ^ ROTR(a, 13) ^ ROTR(a, 22)) + ((a & b) | (c & (a | b))); } while(0)
	for(uint32_t i = 0; i < 64; i += 8)
	{
		STEP(a, b, c, d, e, f, g, k, 0); STEP(k, a, b, c, d, e, f, g, 1); STEP(g, k, a, b, c, d, e, f, 2); STEP(f, g, k, a, b, c, d, e, 3);
		STEP(e, f, g, k, a, b, c, d, 4); STEP(d, e, f, g, k, a, b, c, 5); STEP(c, d, e, f, g, k, a, b, 6); STEP(b, c, d, e, f, g, k, a, 7);
	}
	h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += k;
}
static void shaOpen(Sha *s)
{
	static const uint32_t H[8] = {0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19};
	for(uint32_t i = 0; i < 8; i++) s->h[i] = H[i];
	s->n = 0;
}
static void shaPut(Sha *s, const void *data, uint32_t n)
{
	const uint8_t *p = data;
	while(n-- > 0)
	{
		s->b[s->n++ & 63] = *p++;
		if((s->n & 63) == 0) { shaBlock(s->h, s->b); breathe(); }
	}
}
static void shaClose(const Sha *src, uint8_t out[32]) // On a copy: the count can go on.
{
	Sha s = *src;
	uint8_t tail[72] = {0x80};
	const uint32_t blanks = (119 - (s.n & 63)) % 64 + 1;
	put32(tail + blanks, s.n>>29);
	put32(tail + blanks + 4, s.n<<3);
	shaPut(&s, tail, blanks + 8);
	for(uint32_t i = 0; i < 8; i++) put32(out + i * 4, s.h[i]);
}
static void hmac(const uint8_t *key, uint32_t nc, const void *a, uint32_t na, uint8_t out[32]) // Keys of up to 64 bytes.
{
	uint8_t k[64];
	Sha s;
	for(uint32_t round = 0; round < 2; round++)
	{
		for(uint32_t i = 0; i < 64; i++) k[i] = (i < nc ? key[i] : 0) ^ (round ? 0x5C : 0x36);
		shaOpen(&s);
		shaPut(&s, k, 64);
		if(round) shaPut(&s, out, 32); else shaPut(&s, a, na);
		shaClose(&s, out);
	}
}
// HKDF-Expand-Label from TLS 1.3, up to 32 bytes.
static const uint8_t NOTHING[1];
static void derive(const uint8_t secret[32], const char *name, const uint8_t *context, uint32_t nc, uint8_t *out, uint32_t n)
{
	uint8_t m[80], x[32];
	const uint32_t l = strlen(name);
	uint32_t o = 0;
	m[o++] = 0; m[o++] = n; m[o++] = 6 + l;
	memcpy(m + o, "tls13 ", 6); memcpy(m + o + 6, name, l); o += 6 + l;
	m[o++] = nc; memcpy(m + o, context, nc); o += nc;
	m[o++] = 1;
	hmac(secret, 32, m, o, x);
	memcpy(out, x, n);
}

// ── X25519: numbers of 8 words modulo 2^255-19, kept below 2^256 ──
typedef uint32_t Num[8];
// t = a * b, then the high half times 38 added to the low one. Returns what overflows 2^256.
uint32_t line_mul(uint32_t t[16], const uint32_t a[8], const uint32_t b[8]);
uint32_t line_add(uint32_t r[8], const uint32_t a[8], const uint32_t b[8]);  // With the carry,
uint32_t line_sub(uint32_t r[8], const uint32_t a[8], const uint32_t b[8]); // or with the borrow.
#ifdef __arm__
__asm__(".pushsection .text\n.arm\n.align 2\n"
	// One row: x (r3) times eight words from r2, added to those at r0. The carry stays in r12.
	".macro line_four\n\tldmia r2!, {r4-r7}\n\tldmia r0, {r8-r11}\n"
	"\tmov lr, #0\n\tumlal r8, lr, r3, r4\n\tadds r8, r8, r12\n\tadc r12, lr, #0\n"
	"\tmov lr, #0\n\tumlal r9, lr, r3, r5\n\tadds r9, r9, r12\n\tadc r12, lr, #0\n"
	"\tmov lr, #0\n\tumlal r10, lr, r3, r6\n\tadds r10, r10, r12\n\tadc r12, lr, #0\n"
	"\tmov lr, #0\n\tumlal r11, lr, r3, r7\n\tadds r11, r11, r12\n\tadc r12, lr, #0\n"
	"\tstmia r0!, {r8-r11}\n.endm\n"
	".global line_mul\n.type line_mul, %function\nline_mul:\n\tpush {r4-r11, lr}\n"
	"\tmov r4, #0\n\tmov r5, #0\n\tmov r6, #0\n\tmov r7, #0\n\tstmia r0!, {r4-r7}\n\tstmia r0!, {r4-r7}\n\tsub r0, r0, #32\n"
	".rept 8\n\tldr r3, [r1], #4\n\tmov r12, #0\n\tline_four\n\tline_four\n\tstr r12, [r0], #-28\n\tsub r2, r2, #32\n.endr\n"
	"\tmov r2, r0\n\tsub r0, r0, #32\n\tmov r3, #38\n\tmov r12, #0\n\tline_four\n\tline_four\n"
	"\tmov r0, r12\n\tpop {r4-r11, lr}\n\tbx lr\n"
	".macro line_eight one, others\n\tldmia r1!, {r3-r6}\n\tldmia r2!, {r7-r10}\n\t\\one r3, r3, r7\n\t\\others r4, r4, r8\n\t\\others r5, r5, r9\n\t\\others r6, r6, r10\n\tstmia r0!, {r3-r6}\n"
	"\tldmia r1!, {r3-r6}\n\tldmia r2!, {r7-r10}\n\t\\others r3, r3, r7\n\t\\others r4, r4, r8\n\t\\others r5, r5, r9\n\t\\others r6, r6, r10\n\tstmia r0!, {r3-r6}\n.endm\n"
	".global line_add\n.type line_add, %function\nline_add:\n\tpush {r4-r10}\n\tline_eight adds, adcs\n\tmov r0, #0\n\tadc r0, r0, #0\n\tpop {r4-r10}\n\tbx lr\n"
	".global line_sub\n.type line_sub, %function\nline_sub:\n\tpush {r4-r10}\n\tline_eight subs, sbcs\n\tsbc r0, r0, r0\n\tand r0, r0, #1\n\tpop {r4-r10}\n\tbx lr\n"
	".thumb\n.popsection\n");
#else
uint32_t line_mul(uint32_t t[16], const uint32_t a[8], const uint32_t b[8])
{
	for(uint32_t i = 0; i < 8; i++) t[i] = 0;
	for(uint32_t i = 0; i < 9; i++)
	{
		uint32_t *const r = (i < 8 ? t + i : t), carry = 0;
		for(uint32_t j = 0; j < 8; j++)
		{
			const uint64_t y = (uint64_t)(i < 8 ? a[i] : 38) * (i < 8 ? b[j] : t[8 + j]) + r[j] + carry;
			r[j] = (uint32_t)y;
			carry = (uint32_t)(y>>32);
		}
		if(i == 8) return carry;
		t[i + 8] = carry;
	}
	return 0;
}
uint32_t line_add(uint32_t r[8], const uint32_t a[8], const uint32_t b[8])
{
	uint64_t c = 0;
	for(uint32_t i = 0; i < 8; i++) { c += (uint64_t)a[i] + b[i]; r[i] = (uint32_t)c; c >>= 32; }
	return (uint32_t)c;
}
uint32_t line_sub(uint32_t r[8], const uint32_t a[8], const uint32_t b[8])
{
	uint32_t p = 0;
	for(uint32_t i = 0; i < 8; i++) { const uint64_t x = (uint64_t)a[i] - b[i] - p; r[i] = (uint32_t)x; p = (uint32_t)(x>>32) & 1; }
	return p;
}
#endif
static void foldWith(Num r, uint32_t c) // Adds c * 2^256, that is c * 38.
{
	while(c != 0)
	{
		uint32_t q = c * 38, i = 0;
		do { r[i] += q; q = r[i] < q; } while(q != 0 && ++i < 8);
		c = q;
	}
}
static void mul(Num r, const Num a, const Num b)
{
	uint32_t t[16];
	foldWith(t, line_mul(t, a, b));
	memcpy(r, t, 32);
	breathe();
}
static void add(Num r, const Num a, const Num b) { foldWith(r, line_add(r, a, b)); }
static void sub(Num r, const Num a, const Num b)
{
	uint32_t p = line_sub(r, a, b);
	while(p != 0) // Below zero by 2^256: take away 38.
	{
		uint32_t q = 38, i = 0;
		do { const uint32_t x = r[i]; r[i] = x - q; q = x < q; } while(q != 0 && ++i < 8);
		p = q;
	}
}
static void x25519(uint8_t out[32], const uint8_t secret[32], const uint8_t point[32])
{
	static const Num A24 = {121665};
	Num x1, x2 = {1}, z2 = {0}, x3, z3 = {1}, a, b, c, d, e, f;
	uint8_t k[32];
	memcpy(k, secret, 32);
	k[0] &= 248; k[31] = (k[31] & 127) | 64;
	for(uint32_t i = 0; i < 8; i++) x1[i] = x3[i] = le32(point + i * 4) & (i == 7 ? 0x7FFFFFFFu : 0xFFFFFFFFu);
	uint32_t swap = 0;
	for(int32_t t = 254; t >= 0; t--)
	{
		const uint32_t bit = k[t>>3]>>(t & 7) & 1, m = 0u - (swap ^ bit);
		swap = bit;
		for(uint32_t i = 0; i < 8; i++)
		{
			uint32_t q = m & (x2[i] ^ x3[i]); x2[i] ^= q; x3[i] ^= q;
			q = m & (z2[i] ^ z3[i]); z2[i] ^= q; z3[i] ^= q;
		}
		add(a, x2, z2); sub(b, x2, z2); add(c, x3, z3); sub(d, x3, z3);
		mul(d, d, a); mul(c, c, b);
		mul(e, a, a); mul(f, b, b);
		add(a, d, c); mul(x3, a, a);
		sub(a, d, c); mul(a, a, a); mul(z3, a, x1);
		mul(x2, e, f);
		sub(b, e, f); mul(a, b, A24); add(a, a, e); mul(z2, b, a);
	}
	const uint32_t m = 0u - swap;
	for(uint32_t i = 0; i < 8; i++)
	{
		uint32_t q = m & (x2[i] ^ x3[i]); x2[i] ^= q;
		q = m & (z2[i] ^ z3[i]); z2[i] ^= q;
	}
	// z2^(p-2): all bits set, except 2 and 4.
	memcpy(a, z2, 32);
	for(int32_t t = 253; t >= 0; t--) { mul(a, a, a); if(t != 2 && t != 4) mul(a, a, z2); }
	mul(a, a, x2);
	for(uint32_t round = 0; round < 2; round++) // The true result is below p.
	{
		uint64_t c1 = 19;
		for(uint32_t i = 0; i < 8; i++) { c1 += a[i]; b[i] = (uint32_t)c1; c1 >>= 32; }
		if(c1 != 0 || b[7]>>31 != 0) { b[7] &= 0x7FFFFFFFu; memcpy(a, b, 32); if(c1 != 0) a[7] |= 0x80000000u; }
	}
	for(uint32_t i = 0; i < 8; i++) putLe(out + i * 4, a[i]);
}

// ── ChaCha20-Poly1305 ──
typedef struct { uint8_t key[32], iv[12]; uint32_t seq; } Cipher;
// A block of the secret stream. In words: the DS stores bytes in this very order.
FAST static void chacha(const uint8_t key[32], const uint8_t nonce[12], uint32_t counter, uint32_t out[16])
{
	uint32_t s[16];
	s[0] = 0x61707865; s[1] = 0x3320646e; s[2] = 0x79622d32; s[3] = 0x6b206574;
	for(uint32_t i = 0; i < 8; i++) s[4 + i] = le32(key + i * 4);
	s[12] = counter;
	for(uint32_t i = 0; i < 3; i++) s[13 + i] = le32(nonce + i * 4);
	uint32_t a = s[0], b = s[1], c = s[2], d = s[3], e = s[4], f = s[5], g = s[6], h = s[7], i = s[8], j = s[9], k = s[10], l = s[11], m = s[12], n = s[13], o = s[14], p = s[15];
	#define ROTL(v, n) ((v)<<(n) | (v)>>(32 - (n)))
	#define QUARTER(a, b, c, d) do { a += b; d = ROTL(d ^ a, 16); c += d; b = ROTL(b ^ c, 12); a += b; d = ROTL(d ^ a, 8); c += d; b = ROTL(b ^ c, 7); } while(0)
	for(uint32_t round = 0; round < 10; round++)
	{
		QUARTER(a, e, i, m); QUARTER(b, f, j, n); QUARTER(c, g, k, o); QUARTER(d, h, l, p);
		QUARTER(a, f, k, p); QUARTER(b, g, l, m); QUARTER(c, h, i, n); QUARTER(d, e, j, o);
	}
	const uint32_t x[16] = {a, b, c, d, e, f, g, h, i, j, k, l, m, n, o, p};
	for(uint32_t q = 0; q < 16; q++) out[q] = x[q] + s[q];
}
// Poly1305 in whole words: r has its high bits clear, so sums of four products fit in 64 bits.
typedef struct { uint32_t r[4], h[5], end[4]; } Poly;
static void polyOpen(Poly *p, const uint32_t k[8])
{
	p->r[0] = k[0] & 0x0fffffff;
	for(uint32_t i = 1; i < 4; i++) p->r[i] = k[i] & 0x0ffffffc;
	for(uint32_t i = 0; i < 5; i++) p->h[i] = 0;
	for(uint32_t i = 0; i < 4; i++) p->end[i] = k[4 + i];
}
FAST static void polyBlocks(Poly *p, const uint32_t *m, uint32_t count)
{
	const uint32_t r0 = p->r[0], r1 = p->r[1], r2 = p->r[2], r3 = p->r[3], c1 = r1 + (r1>>2), c2 = r2 + (r2>>2), c3 = r3 + (r3>>2); // c = r * 5 / 4: what leaves 2^130 comes back times 5.
	uint32_t h0 = p->h[0], h1 = p->h[1], h2 = p->h[2], h3 = p->h[3], h4 = p->h[4];
	for(; count > 0; count--, m += 4)
	{
		uint64_t s = (uint64_t)h0 + m[0]; h0 = (uint32_t)s;
		s = (s>>32) + h1 + m[1]; h1 = (uint32_t)s;
		s = (s>>32) + h2 + m[2]; h2 = (uint32_t)s;
		s = (s>>32) + h3 + m[3]; h3 = (uint32_t)s;
		h4 += (uint32_t)(s>>32) + 1;
		// h4 is at most 6, and 2^128 times r (a multiple of 4, except r0) comes back as c.
		uint64_t x = (uint64_t)h0 * r0 + (uint64_t)h1 * c3 + (uint64_t)h2 * c2 + (uint64_t)h3 * c1;
		uint64_t y = (uint64_t)h0 * r1 + (uint64_t)h1 * r0 + (uint64_t)h2 * c3 + (uint64_t)h3 * c2 + h4 * c1;
		uint64_t z = (uint64_t)h0 * r2 + (uint64_t)h1 * r1 + (uint64_t)h2 * r0 + (uint64_t)h3 * c3 + h4 * c2;
		uint64_t w = (uint64_t)h0 * r3 + (uint64_t)h1 * r2 + (uint64_t)h2 * r1 + (uint64_t)h3 * r0 + h4 * c3;
		h4 *= r0;
		y += x>>32; z += y>>32; w += z>>32;
		const uint64_t high = (uint64_t)h4 + (w>>32);
		const uint64_t q = (high>>2) * 5 + (uint32_t)x;
		h0 = (uint32_t)q;
		s = (q>>32) + (uint32_t)y; h1 = (uint32_t)s;
		s = (s>>32) + (uint32_t)z; h2 = (uint32_t)s;
		s = (s>>32) + (uint32_t)w; h3 = (uint32_t)s;
		h4 = ((uint32_t)high & 3) + (uint32_t)(s>>32);
	}
	p->h[0] = h0; p->h[1] = h1; p->h[2] = h2; p->h[3] = h3; p->h[4] = h4;
}
static void polyPut(Poly *p, const uint8_t *m, uint32_t n) // m aligned. Pads with zeros up to 16, as TLS wants.
{
	uint32_t x[4] = {0};
	if(n >= 16) polyBlocks(p, (const uint32_t*)m, n / 16);
	if(n % 16 == 0) return;
	memcpy(x, m + n / 16 * 16, n % 16);
	polyBlocks(p, x, 1);
}
static void polyClose(Poly *p, uint8_t out[16])
{
	uint32_t *const h = p->h;
	uint64_t c = 5; // If h + 5 reaches 2^130, the remainder is h + 5 without that bit.
	for(uint32_t i = 0; i < 4; i++) c = (c + h[i])>>32;
	c = ((c + h[4])>>2) * 5;
	for(uint32_t i = 0; i < 4; i++) { c += (uint64_t)h[i] + p->end[i]; putLe(out + i * 4, (uint32_t)c); c >>= 32; }
}
// Encrypts (or decrypts) n bytes of data in place, aligned; the record header is the 5 bytes at the head.
static void seal(Cipher *k, const uint8_t head[5], uint8_t *data, uint32_t n, uint8_t tag[16], uint32_t opening)
{
	uint8_t nonce[12];
	uint32_t block[16];
	Poly p;
	memcpy(nonce, k->iv, 12);
	for(uint32_t i = 0; i < 4; i++) nonce[11 - i] ^= k->seq>>(i * 8);
	k->seq++;
	chacha(k->key, nonce, 0, block);
	polyOpen(&p, block);
	block[0] = block[1] = block[2] = block[3] = 0;
	memcpy(block, head, 5);
	polyBlocks(&p, block, 1);
	for(uint32_t o = 0, counter = 1; o < n; o += 64, counter++)
	{
		const uint32_t q = (n - o < 64 ? n - o : 64);
		uint32_t *const w = (uint32_t*)(data + o);
		breathe();
		if(opening) polyPut(&p, data + o, q);
		chacha(k->key, nonce, counter, block);
		for(uint32_t i = 0; i < q / 4; i++) w[i] ^= block[i];
		for(uint32_t i = q & ~3u; i < q; i++) data[o + i] ^= ((const uint8_t*)block)[i];
		if(!opening) polyPut(&p, data + o, q);
	}
	breathe();
	block[0] = 5; block[1] = 0; block[2] = n; block[3] = 0;
	polyBlocks(&p, block, 1);
	polyClose(&p, tag);
}

// ── randomness ──
static uint8_t l_seed[32];
static uint32_t l_seeds[16];
static void randomBytes(uint8_t *out, uint32_t n)
{
	while(n > 0)
	{
		const uint32_t now[2] = {l_s->getMs(), SCANLINE()};
		uint8_t x[32];
		hmac(l_seed, 32, now, 8, x);
		hmac(l_seed, 32, x, 32, l_seed);
		const uint32_t q = (n < 32 ? n : 32);
		memcpy(out, x, q);
		out += q; n -= q;
	}
}

// ── TCP: one connection, one segment at a time ──
enum { CLOSED, CALLING, OPEN };
enum { FIN = 1, SYN = 2, RST = 4, PSH = 8, ACK = 16 };
static struct
{
	uint8_t ip[4];
	uint32_t state, port, sent, acked, received, needAck, finished;
	uint32_t head, count; // Of the inbox.
	uint8_t inbox[INBOX];
	uint8_t empty[3], tx[20 + MSS]; // Encrypted data starts at tx + 25: that way it is aligned.
} t __attribute__((aligned(4)));
static struct { uint32_t id, arrived; uint8_t ip[4]; } d; // The question for the DNS.

FAST static uint32_t sumBE(uint32_t s, const uint8_t *p, uint32_t n)
{
	const uint32_t odd = (uintptr_t)p & 1;
	uint32_t r = 0;
	uint64_t w = 0;
	if(odd && n >= 1) { r = (uint32_t)*p++<<8; n--; }
	if(((uintptr_t)p & 2) && n >= 2) { r += *(const uint16_t*)p; p += 2; n -= 2; }
	for(; n >= 4; p += 4, n -= 4) w += *(const uint32_t*)p;
	if(n >= 2) { r += *(const uint16_t*)p; p += 2; n -= 2; }
	if(n >= 1) r += *p;
	r += ((uint32_t)w & 0xFFFF) + ((uint32_t)w>>16) + (uint32_t)(w>>32);
	r = (r & 0xFFFF) + (r>>16);
	r = (r & 0xFFFF) + (r>>16);
	return s + (odd ? r : (r & 0xFF)<<8 | r>>8);
}
static uint32_t sumWith(const uint8_t other[4], uint32_t protocol, const uint8_t *p, uint32_t n)
{
	uint32_t s = sumBE(sumBE(sumBE(protocol + n, l_s->getIp(), 4), other, 4), p, n);
	while(s>>16) s = (s & 0xFFFF) + (s>>16);
	return s ^ 0xFFFF;
}
static uint32_t tcpEmit(uint8_t *p, uint32_t seq, uint32_t flags, uint32_t n) // n: including the header.
{
	put16(p, t.port); put16(p + 2, SITE_PORT);
	put32(p + 4, seq); put32(p + 8, flags & ACK ? t.received : 0);
	p[12] = (flags & SYN ? 6 : 5)<<4; p[13] = flags;
	put16(p + 14, INBOX - t.count);
	p[16] = p[17] = p[18] = p[19] = 0;
	put16(p + 16, sumWith(t.ip, 6, p, n));
	if(!l_s->ipSend(t.ip, 6, p, n)) return 0;
	if(flags & ACK) t.needAck = 0;
	return 1;
}
static void tcpAck(void)
{
	uint8_t p[20];
	if(t.state == OPEN && t.needAck) tcpEmit(p, t.sent, ACK, 20);
}
static void tcpReceive(const uint8_t from[4], const uint8_t *p, uint32_t n)
{
	if(t.state == CLOSED || n < 20 || memcmp(from, t.ip, 4) != 0 || be16(p) != SITE_PORT || be16(p + 2) != t.port) return;
	const uint32_t head = (p[12]>>4) * 4u, flags = p[13], ack = be32(p + 8);
	if(head < 20 || head > n || sumWith(from, 6, p, n) != 0) return;
	uint32_t seq = be32(p + 4);
	if(flags & RST) { if(t.state == CALLING ? ack == t.sent : seq == t.received) t.state = CLOSED; return; }
	if(!(flags & ACK)) return;
	if(t.state == CALLING)
	{
		if(!(flags & SYN) || ack != t.sent) return;
		t.received = seq + 1; t.acked = ack; t.state = OPEN; t.needAck = 1;
		return;
	}
	if(ack - t.acked <= t.sent - t.acked) t.acked = ack;
	p += head; n -= head;
	if(n == 0 && !(flags & (FIN | SYN))) return;
	t.needAck = 1; // Even if we already had it, or it arrives out of order: that tells the other side where we are.
	const uint32_t already = t.received - seq;
	if((flags & SYN) || already > n) return;
	p += already; n -= already;
	if(n > INBOX - t.count) return;
	const uint32_t at = (t.head + t.count) % INBOX, first = (n < INBOX - at ? n : INBOX - at);
	memcpy(t.inbox + at, p, first);
	memcpy(t.inbox, p + first, n - first);
	t.count += n; t.received += n;
	if((flags & FIN) && !t.finished) { t.finished = 1; t.received++; }
}
// Sends and waits for the acknowledgement, retrying more and more slowly.
static uint32_t tcpInsist(uint32_t flags, uint32_t n, uint32_t advance)
{
	const uint32_t seq = t.sent;
	t.sent += advance;
	for(uint32_t attempt = 0, wait = 1000; attempt < 5; attempt++, wait *= 2)
	{
		uint32_t sentOff = tcpEmit(t.tx, seq, flags, n);
		const uint32_t now = l_s->getMs();
		while(l_s->getMs() - now < wait)
		{
			if(t.state == CLOSED) return 0;
			if(t.state == OPEN && t.acked == t.sent) return 1;
			if(sentOff) { rest(); continue; }
			waitMs(50);
			sentOff = tcpEmit(t.tx, seq, flags, n);     // It wasn't possible before: the router's address was missing.
		}
	}
	return 0;
}
static uint32_t tcpOpen(void)
{
	uint8_t x[6];
	randomBytes(x, 6);
	t.port = 49152 + be16(x) % 3000;
	t.sent = be32(x + 2);
	t.head = t.count = t.finished = t.needAck = 0;
	t.state = CALLING;
	t.tx[20] = 2; t.tx[21] = 4; put16(t.tx + 22, MSS);
	return tcpInsist(SYN, 24, 1);
}
static uint32_t tcpSend(uint32_t n) { return tcpInsist(ACK | PSH, 20 + n, n); } // The data is already in t.tx + 20.
static void tcpClose(void)
{
	uint8_t p[20];
	if(t.state != CLOSED) tcpEmit(p, t.sent, RST | ACK, 20);
	t.state = CLOSED;
}
static uint8_t tcpPeek(uint32_t i) { return t.inbox[(t.head + i) % INBOX]; }
static uint32_t tcpRead(uint8_t *out, uint32_t n)
{
	uint32_t now = l_s->getMs();
	while(n > 0)
	{
		if(t.count == 0)
		{
			if(t.state == CLOSED || t.finished || l_s->getMs() - now > 60000) return 0; // The free service can take almost a minute to wake up.
			rest();
			continue;
		}
		now = l_s->getMs();
		const uint32_t first = INBOX - t.count;
		uint32_t q = (n < t.count ? n : t.count);
		if(q > 256) q = 256;
		if(q > INBOX - t.head) q = INBOX - t.head;
		memcpy(out, t.inbox + t.head, q);
		t.head = (t.head + q) % INBOX; t.count -= q;
		out += q; n -= q;
		if(first < MSS * 2 && INBOX - t.count >= MSS * 2) t.needAck = 1; // There was little room, now there is some.
		breathe();
	}
	return 1;
}

// ── DNS ──
static uint32_t dnsAsk(const uint8_t server[4])
{
	uint8_t p[8 + 12 + sizeof(SITE) + 1 + 4] = {0}, x[2];
	const char *s = SITE;
	randomBytes(x, 2);
	d.id = be16(x) | 0x10000;
	d.arrived = 0;
	put16(p, 53053); put16(p + 2, 53); put16(p + 4, sizeof(p));
	put16(p + 8, d.id); p[10] = 1; p[13] = 1;
	uint32_t o = 20;
	while(*s)
	{
		uint32_t n = 0;
		while(s[n] && s[n] != '.') n++;
		p[o++] = n; memcpy(p + o, s, n); o += n; s += n;
		if(*s == '.') s++;
	}
	p[o + 2] = 1; p[o + 4] = 1; // An IPv4 address.
	const uint32_t c = sumWith(server, 17, p, sizeof(p));
	put16(p + 6, c ? c : 0xFFFF);
	const uint32_t now = l_s->getMs();
	uint32_t sentOff = 0;
	while(l_s->getMs() - now < 3000 && !d.arrived)
	{
		if(sentOff) { rest(); continue; }
		sentOff = l_s->ipSend(server, 17, p, sizeof(p));
		if(!sentOff) waitMs(50);
	}
	d.id = 0;
	return d.arrived;
}
static void dnsReceive(const uint8_t *p, uint32_t n)
{
	if(d.id == 0 || n < 20 || be16(p + 2) != 53053 || be16(p + 8) != (d.id & 0xFFFF) || !(p[10] & 0x80)) return;
	uint32_t o = 20, answers = be16(p + 14);
	while(o < n && p[o]) o += p[o] + 1; // The name we asked for.
	o += 5;
	while(answers-- > 0)
	{
		while(o < n && p[o] && (p[o] & 0xC0) != 0xC0) o += p[o] + 1;
		if(o >= n) return;
		o += (p[o] ? 2 : 1);
		if(o + 10 > n) return;
		const uint32_t len = be16(p + o + 8);
		if(o + 10 + len > n) return;
		if(be16(p + o) == 1 && len == 4) { memcpy(d.ip, p + o + 10, 4); d.arrived = 1; return; }
		o += 10 + len;
	}
}
static void lineReceive(const uint8_t from[4], uint8_t protocol, const uint8_t *p, uint32_t n)
{
	if(protocol == 6) tcpReceive(from, p, n); else if(protocol == 17) dnsReceive(p, n);
}

// ── TLS 1.3 ──
#define RECORD_MAX (16384u + 256u)
static uint8_t l_rec[RECORD_MAX] __attribute__((aligned(4)));          // The last record received, decrypted.
static uint32_t l_pos, l_len, l_type;
static Cipher l_up, l_down;
static Sha l_transcript;                        // Everything said so far.
static uint8_t l_secret[32], l_public[32], l_hasKeys;

static uint32_t recordRead(uint32_t encrypted)
{
	for(;;)
	{
		uint8_t head[5], tag[16];
		if(!tcpRead(head, 5)) return 0;
		const uint32_t n = be16(head + 3);
		if(n == 0 || n > RECORD_MAX || !tcpRead(l_rec, n)) return 0;
		if(head[0] == 20) continue; // A courtesy message for older routers.
		l_pos = 0; l_len = n; l_type = head[0];
		if(!encrypted) return 1;
		if(head[0] != 23 || n < 17) return 0;
		l_len = n - 16;
		seal(&l_down, head, l_rec, l_len, tag, 1);
		uint32_t diff = 0;
		for(uint32_t i = 0; i < 16; i++) diff |= tag[i] ^ l_rec[l_len + i];
		if(diff) return 0;
		while(l_len > 0 && l_rec[l_len - 1] == 0) l_len--;
		if(l_len == 0) return 0;
		l_type = l_rec[--l_len];
		return 1;
	}
}
// The data goes in t.tx + 25 (20 for TCP and 5 for the record header).
static uint32_t recordSend(uint32_t type, uint32_t n)
{
	uint8_t *const r = t.tx + 20;
	r[0] = 23; r[1] = 3; r[2] = 3; put16(r + 3, n + 17);
	r[5 + n] = type;
	seal(&l_up, r, r + 5, n + 1, r + 6 + n, 0);
	return tcpSend(n + 22);
}
static uint32_t handshake(uint8_t *out, uint32_t n) // Bytes of the handshake messages, which may straddle several records.
{
	while(n > 0)
	{
		if(l_pos == l_len && !(recordRead(1) && l_type == 22)) return 0;
		uint32_t q = (n < l_len - l_pos ? n : l_len - l_pos);
		if(q > 64) q = 64;
		if(out) { memcpy(out, l_rec + l_pos, q); out += q; }
		else shaPut(&l_transcript, l_rec + l_pos, q);
		l_pos += q; n -= q;
	}
	return 1;
}
static void keys(const uint8_t secret[32], Cipher *c)
{
	derive(secret, "key", NOTHING, 0, c->key, 32);
	derive(secret, "iv", NOTHING, 0, c->iv, 12);
	c->seq = 0;
}
static uint8_t *putExt(uint8_t *p, uint32_t type, const void *a, uint32_t n) { put16(p, type); put16(p + 2, n); memcpy(p + 4, a, n); return p + 4 + n; }
static uint32_t tlsOpen(void)
{
	static const uint8_t NINE[32] = {9}, GROUPS[] = {0, 2, 0, 0x1D}, VERSIONS[] = {2, 3, 4}, ALPN[] = {0, 9, 8, 'h', 't', 't', 'p', '/', '1', '.', '1'};
	static const uint8_t SIG_ALGS[] = {0, 16, 4, 3, 8, 4, 4, 1, 5, 3, 8, 5, 5, 1, 8, 6, 6, 1};
	uint8_t sharedSecret[32], x[32], y[32], z[32], empty[32], cs[32], ss[32], master[32], ext[5 + sizeof(SITE)];
	if(!l_hasKeys) { randomBytes(l_secret, 32); x25519(l_public, l_secret, NINE); l_hasKeys = 1; }

	uint8_t *const r = t.tx + 20, *const h = r + 5, *p = h + 4;
	*p++ = 3; *p++ = 3; randomBytes(p, 32); p += 32;
	*p++ = 0;                                              // No session to resume.
	*p++ = 0; *p++ = 2; *p++ = 0x13; *p++ = 0x03;          // ChaCha20-Poly1305 with SHA-256, nothing else.
	*p++ = 1; *p++ = 0;
	uint8_t *const e = p;
	p += 2;
	const uint32_t n = sizeof(SITE) - 1;
	put16(ext, n + 3); ext[2] = 0; put16(ext + 3, n); memcpy(ext + 5, SITE, n);
	p = putExt(p, 0, ext, n + 5);
	p = putExt(p, 10, GROUPS, sizeof(GROUPS));
	p = putExt(p, 13, SIG_ALGS, sizeof(SIG_ALGS));
	p = putExt(p, 16, ALPN, sizeof(ALPN));
	p = putExt(p, 43, VERSIONS, sizeof(VERSIONS));
	put16(p, 51); put16(p + 2, 38); put16(p + 4, 36); put16(p + 6, 0x1D); put16(p + 8, 32); memcpy(p + 10, l_public, 32); p += 42;
	put16(e, p - e - 2);
	h[0] = 1; h[1] = 0; put16(h + 2, p - h - 4);
	r[0] = 22; r[1] = 3; r[2] = 1; put16(r + 3, p - h);
	shaOpen(&l_transcript);
	shaPut(&l_transcript, h, p - h);
	if(!tcpSend(p - r)) return 0;

	// The server's answer, still in the clear: we care about its key.
	if(!recordRead(0) || l_type != 22 || l_len < 44 || l_rec[0] != 2 || be16(l_rec + 2) + 4 != l_len) return 0;
	shaPut(&l_transcript, l_rec, l_len);
	uint32_t o = 39 + l_rec[38], found = 0;
	if(o + 5 > l_len || be16(l_rec + o) != 0x1303) return 0;
	for(o += 5; o + 4 <= l_len; o += 4 + be16(l_rec + o + 2))
		if(be16(l_rec + o) == 51 && be16(l_rec + o + 2) == 36 && o + 40 <= l_len && be16(l_rec + o + 4) == 0x1D) { memcpy(x, l_rec + o + 8, 32); found = 1; }
	if(!found) return 0;
	x25519(sharedSecret, l_secret, x);

	static const uint8_t ZERO[32];
	Sha s;
	shaOpen(&s); shaClose(&s, empty);
	hmac(ZERO, 32, ZERO, 32, x);
	derive(x, "derived", empty, 32, y, 32);
	hmac(y, 32, sharedSecret, 32, x);
	shaClose(&l_transcript, z);
	derive(x, "c hs traffic", z, 32, cs, 32);
	derive(x, "s hs traffic", z, 32, ss, 32);
	derive(x, "derived", empty, 32, y, 32);
	hmac(y, 32, ZERO, 32, master);
	keys(ss, &l_down);
	keys(cs, &l_up);

	// Settings, certificate and signature are only read, for the transcript; then the server proves it knows the secret.
	l_pos = l_len = 0;
	for(;;)
	{
		if(!handshake(y, 4)) return 0;
		const uint32_t len = be32(y) & 0xFFFFFF;
		if(y[0] == 20)
		{
			if(len != 32 || !handshake(x, 32)) return 0;
			uint8_t f[32], k[32];
			shaClose(&l_transcript, z);
			derive(ss, "finished", NOTHING, 0, k, 32);
			hmac(k, 32, z, 32, f);
			if(memcmp(f, x, 32) != 0) return 0;
			shaPut(&l_transcript, y, 4);
			shaPut(&l_transcript, x, 32);
			break;
		}
		shaPut(&l_transcript, y, 4);
		if(!handshake(0, len)) return 0;
	}
	if(l_pos != l_len) return 0;
	shaClose(&l_transcript, z);
	uint8_t *const f = t.tx + 25;
	f[0] = 20; f[1] = f[2] = 0; f[3] = 32;
	derive(cs, "finished", NOTHING, 0, y, 32);
	hmac(y, 32, z, 32, f + 4);
	if(!recordSend(22, 36)) return 0;
	derive(master, "c ap traffic", z, 32, cs, 32);
	derive(master, "s ap traffic", z, 32, ss, 32);
	keys(cs, &l_up);
	keys(ss, &l_down);
	l_pos = l_len = 0;
	return 1;
}
static uint32_t appRead(uint8_t *out, uint32_t n)
{
	while(n > 0)
	{
		while(l_pos == l_len)
		{
			if(!recordRead(1)) return 0;
			if(l_type == 22 && l_rec[0] == 4) l_pos = l_len; // A ticket for next time: not needed.
			else if(l_type != 23) return 0;
		}
		*out++ = l_rec[l_pos++];
		n--;
	}
	return 1;
}

// ── WebSocket ──
#define MAIL_MAX 916u
static uint8_t l_mail[MAIL_MAX] __attribute__((aligned(4)));
static uint32_t l_mailN, l_ready, l_attempts;
static char l_name[33];                     // Who we are for the website: a fingerprint, not the console's real address.
static void (*l_onArrival)(const uint8_t *data, uint32_t len);

static uint32_t wsSend(uint32_t what, const uint8_t *data, uint32_t n)
{
	uint8_t *p = t.tx + 25;
	*p++ = 0x80 | what;
	if(n < 126) *p++ = 0x80 | n; else { *p++ = 0x80 | 126; put16(p, n); p += 2; }
	p[0] = p[1] = p[2] = p[3] = 0; p += 4;                 // The mask is for browsers, and zeros will do: TLS is already inside.
	memcpy(p, data, n);
	return recordSend(23, p + n - (t.tx + 25));
}
static uint32_t wsOpen(void)
{
	static const char A[] = "GET /3ds/", B[] = " HTTP/1.1\r\nHost: " SITE "\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGFjY3Vpbm9kaXVuaW1hMQ==\r\nUser-Agent: taccuino-3ds\r\n\r\n";
	uint8_t *p = t.tx + 25;
	memcpy(p, A, sizeof(A) - 1); p += sizeof(A) - 1;
	memcpy(p, l_name, 32); p += 32;
	memcpy(p, B, sizeof(B) - 1); p += sizeof(B) - 1;
	if(!recordSend(23, p - (t.tx + 25))) return 0;
	uint8_t c, firstBytes[12];
	uint32_t end = 0;
	for(uint32_t i = 0; i < 4096; i++)
	{
		if(!appRead(&c, 1)) return 0;
		breathe();
		if(i < 12) firstBytes[i] = c;
		if(c == "\r\n\r\n"[end]) end++; else end = (c == '\r');
		if(end == 4) return i > 12 && memcmp(firstBytes + 8, " 101", 4) == 0;
	}
	return 0;
}
static uint32_t recordReady(void) { return l_pos != l_len || (t.count >= 5 && t.count >= 5 + ((uint32_t)tcpPeek(3)<<8 | tcpPeek(4))); }
static uint32_t wsRead(void)
{
	uint8_t h[2], x[125];
	if(!appRead(h, 2) || !(h[0] & 0x80) || h[1] > 125 || !appRead(x, h[1])) return 0; // The website only tells us short things.
	const uint32_t what = h[0] & 15;
	if(what == 8) return 0;
	if(what == 9) return wsSend(10, x, h[1]);
	if(what == 2) l_onArrival(x, h[1]);
	return 1;
}
static void once(void)
{
	static const uint8_t OTHER[4] = {1, 1, 1, 1};
	const uint8_t *const dns = l_s->getDns();
	if(!(dns != 0 && dnsAsk(dns)) && !dnsAsk(OTHER)) return;
	memcpy(t.ip, d.ip, 4);
	if(!l_hasKeys) { static const uint8_t NINE[32] = {9}; randomBytes(l_secret, 32); x25519(l_public, l_secret, NINE); l_hasKeys = 1; } // Before calling: it is the longest computation.
	if(!tcpOpen() || !tlsOpen() || !wsOpen()) return;
	l_mailN = 0;
	l_ready = 1;
	l_attempts = 0;
	while(l_wanted && t.state == OPEN && !t.finished)
	{
		if(recordReady()) { if(!wsRead()) return; }
		else if(l_mailN != 0) { if(!wsSend(2, l_mail, l_mailN)) return; l_mailN = 0; }
		else rest();
	}
}
static void lineLife(void)
{
	hmac((const uint8_t*)"taccuino", 8, l_seeds, sizeof(l_seeds), l_seed);
	uint8_t x[32];
	const uint8_t *mac;
	while((mac = l_s->getMac()) == 0) rest();
	hmac((const uint8_t*)"taccuino-di-unima", 17, mac, 6, x);
	for(uint32_t i = 0; i < 32; i++) l_name[i] = "0123456789abcdef"[x[i / 2]>>(i & 1 ? 0 : 4) & 15];
	for(;;)
	{
		if(!l_wanted) { rest(); continue; }
		once();
		l_ready = 0;
		tcpClose();
		if(l_wanted) waitMs(3000u<<(l_attempts < 4 ? l_attempts : 4)); // Up to 48 seconds.
		l_attempts++;
	}
}

// ── what the module uses ──
static void lineOpen(const DswServices *s, const uint32_t seeds[16], void (*onArrival)(const uint8_t*, uint32_t))
{
	l_s = s;
	l_onArrival = onArrival;
	memcpy(l_seeds, seeds, sizeof(l_seeds));
	uint32_t *const p = &l_stack[2048 - 8 - EMPTY_STACK];
	p[EMPTY_STACK - 1] = (uint32_t)(uintptr_t)lineLife;
	l_mine = p;
	s->ipListen(lineReceive);
}
static void lineRun(uint32_t wanted)
{
	if(!wanted && !l_wanted) return;
	l_wanted = wanted;
	tcpAck();
	const uint32_t now = l_s->getMs(), isFree = IRQ_ON();
	if(isFree) { l_free = now; l_hasFree = 1; }
	else if(l_hasFree && now - l_free < 1000) return;   // The game leaves us its spare time: that is enough.
	l_start = SCANLINE();
	l_allowed = (isFree ? LINES_IRQ : LINES_MASKED);
	line_switch(&l_host, l_mine);
}
static uint32_t lineReady(void) { return l_ready; }
static uint32_t lineFree(void) { return l_ready && l_mailN == 0; }
// Queues a message. 0 if the previous one hasn't left yet.
static uint32_t lineSend(const void *data, uint32_t n)
{
	if(!lineFree() || n > MAIL_MAX) return 0;
	memcpy(l_mail, data, n);
	l_mailN = n;
	return 1;
}
