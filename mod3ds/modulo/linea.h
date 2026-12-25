// SPDX-License-Identifier: GPL-3.0-or-later
// La linea diretta tra il 3DS e il sito: DNS, TCP, TLS 1.3 (X25519, ChaCha20-Poly1305, SHA-256) e WebSocket, il minimo che serve.
// Gira su una pila sua e si ferma spesso (respiro): il processore e' quello del suono e dei tasti del gioco, che vengono prima.
// Non controlla il certificato del server: nessuno puo' leggere di passaggio, ma chi comandasse la rete potrebbe fingersi il sito.
// Le uniche cose che viaggiano sono i dati della partita.
#pragma once
#include <stdint.h>
#include <string.h>
#include "terzi/ds_wifi_module.h"

#ifdef __arm__
#define VELOCE __attribute__((target("arm"), noinline)) // In Thumb mancano le moltiplicazioni a 64 bit.
#define RIGA() (*(volatile uint16_t*)0x04000006)        // La riga che lo schermo sta disegnando: l'unico orologio fine.
uint32_t linea_cpsr(void);
#define IRQ_ACCESI() (*(volatile uint32_t*)0x04000208 != 0 && (linea_cpsr() & 0x80) == 0)
__asm__(".pushsection .text\n.arm\n.align 2\n"
	".global linea_cambia\n.type linea_cambia, %function\nlinea_cambia:\n\tpush {r4-r11, lr}\n\tstr sp, [r0]\n\tmov sp, r1\n\tpop {r4-r11, lr}\n\tbx lr\n"
	".global linea_cpsr\n.type linea_cpsr, %function\nlinea_cpsr:\n\tmrs r0, cpsr\n\tbx lr\n.thumb\n.popsection\n");
#define PILA_VUOTA 9 // r4-r11 e l'indirizzo da cui partire.
#define IN_CASA_NOSTRA __attribute__((used, target("arm"), optimize("no-tree-loop-distribute-patterns")))
typedef struct { uint32_t w[8]; } Otto;
IN_CASA_NOSTRA void *memcpy(void *a, const void *da, size_t n) // La memoria e' lenta, ma a raffiche costa molto meno.
{
	uint8_t *x = a;
	const uint8_t *y = da;
	if(n >= 16)
	{
		for(; (uintptr_t)x & 3; n--) *x++ = *y++;
		const uint32_t storto = ((uintptr_t)y & 3) * 8;
		if(storto == 0)
		{
			for(; n >= 32; x += 32, y += 32, n -= 32) *(Otto*)x = *(const Otto*)y;
			for(; n >= 4; x += 4, y += 4, n -= 4) *(uint32_t*)x = *(const uint32_t*)y;
		}
		else
		{
			const uint32_t *w = (const uint32_t*)(y - storto / 8);
			for(uint32_t p = *w++; n >= 4; x += 4, y += 4, n -= 4) { const uint32_t q = *w++; *(uint32_t*)x = p>>storto | q<<(32 - storto); p = q; }
		}
	}
	while(n-- > 0) *x++ = *y++;
	return a;
}
IN_CASA_NOSTRA void *memset(void *a, int v, size_t n) { uint8_t *x = a; while(n-- > 0) *x++ = (uint8_t)v; return a; }
IN_CASA_NOSTRA int memcmp(const void *a, const void *b, size_t n) { const uint8_t *x = a, *y = b; for(; n > 0; x++, y++, n--) if(*x != *y) return *x - *y; return 0; }
IN_CASA_NOSTRA size_t strlen(const char *a) { size_t n = 0; while(a[n]) n++; return n; }
#else // Il banco di prova, su un PC a 32 bit.
#define VELOCE
__asm__(".pushsection .text\n.globl linea_cambia\nlinea_cambia:\n\tmovl 4(%esp), %eax\n\tmovl 8(%esp), %edx\n\tpushl %ebp\n\tpushl %ebx\n\tpushl %esi\n\tpushl %edi\n\tmovl %esp, (%eax)\n\tmovl %edx, %esp\n\tpopl %edi\n\tpopl %esi\n\tpopl %ebx\n\tpopl %ebp\n\tret\n.popsection\n");
#define PILA_VUOTA 5
#endif
void linea_cambia(void **mia, void *altra);

#ifndef SITO
#define SITO "animaletti-diretta.onrender.com"
#endif
#ifndef SITO_PORTA
#define SITO_PORTA 443
#endif
#define RIGHE_VBLANK 263u
#define RIGHE_IRQ    80u   // Quante righe per volta quando il gioco puo' interromperci.
#define RIGHE_CHIUSE 12u   // E quante quando non puo': il suono si aggiorna ogni 82.
#define MSS          960u
#define SCATOLA      8192u // Byte ricevuti e non ancora letti.

// ── pila e tempo ──
static const DswServices *l_s;
static uint32_t l_pila[2048] __attribute__((aligned(8)));
static void *l_mia, *l_ospite;
static uint32_t l_inizio, l_concesse, l_voluta, l_libero, l_haLibero;

static void pausa(void) { linea_cambia(&l_mia, l_ospite); }
static void respiro(void)
{
	const uint32_t r = RIGA();
	if((r >= l_inizio ? r - l_inizio : r + RIGHE_VBLANK - l_inizio) >= l_concesse) pausa();
}
static void aspetta(uint32_t ms) { const uint32_t t = l_s->getMs(); do pausa(); while(l_s->getMs() - t < ms); }

static uint32_t be16(const uint8_t *p) { return (uint32_t)p[0]<<8 | p[1]; }
static uint32_t be32(const uint8_t *p) { return be16(p)<<16 | be16(p + 2); }
static void scrivi16(uint8_t *p, uint32_t v) { p[0] = v>>8; p[1] = v; }
static void scrivi32(uint8_t *p, uint32_t v) { scrivi16(p, v>>16); scrivi16(p + 2, v); }
static uint32_t le32(const uint8_t *p) { return p[0] | (uint32_t)p[1]<<8 | (uint32_t)p[2]<<16 | (uint32_t)p[3]<<24; }
static void scriviLe(uint8_t *p, uint32_t v) { p[0] = v; p[1] = v>>8; p[2] = v>>16; p[3] = v>>24; }

// ── SHA-256, HMAC, HKDF ──
typedef struct { uint32_t h[8], n; uint8_t b[64]; } Sha;
static const uint32_t SHA_K[64] = {
	0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
	0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
	0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
	0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2,
};
#define RUOTA(x, n) ((x)>>(n) | (x)<<(32 - (n)))
VELOCE static void shaBlocco(uint32_t h[8], const uint8_t *p)
{
	uint32_t w[16];
	for(uint32_t i = 0; i < 16; i++) w[i] = be32(p + i * 4);
	uint32_t a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], k = h[7];
	#define PASSO(a, b, c, d, e, f, g, k, j) do { \
		uint32_t x = w[(i + j) & 15]; \
		if(i >= 16) { const uint32_t u = w[(i + j + 1) & 15], v = w[(i + j + 14) & 15]; w[(i + j) & 15] = x += w[(i + j + 9) & 15] + (RUOTA(u, 7) ^ RUOTA(u, 18) ^ u>>3) + (RUOTA(v, 17) ^ RUOTA(v, 19) ^ v>>10); } \
		k += x + SHA_K[i + j] + (RUOTA(e, 6) ^ RUOTA(e, 11) ^ RUOTA(e, 25)) + (g ^ (e & (f ^ g))); \
		d += k; \
		k += (RUOTA(a, 2) ^ RUOTA(a, 13) ^ RUOTA(a, 22)) + ((a & b) | (c & (a | b))); } while(0)
	for(uint32_t i = 0; i < 64; i += 8)
	{
		PASSO(a, b, c, d, e, f, g, k, 0); PASSO(k, a, b, c, d, e, f, g, 1); PASSO(g, k, a, b, c, d, e, f, 2); PASSO(f, g, k, a, b, c, d, e, 3);
		PASSO(e, f, g, k, a, b, c, d, 4); PASSO(d, e, f, g, k, a, b, c, 5); PASSO(c, d, e, f, g, k, a, b, 6); PASSO(b, c, d, e, f, g, k, a, 7);
	}
	h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += k;
}
static void shaApri(Sha *s)
{
	static const uint32_t H[8] = {0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19};
	for(uint32_t i = 0; i < 8; i++) s->h[i] = H[i];
	s->n = 0;
}
static void shaMetti(Sha *s, const void *dati, uint32_t n)
{
	const uint8_t *p = dati;
	while(n-- > 0)
	{
		s->b[s->n++ & 63] = *p++;
		if((s->n & 63) == 0) { shaBlocco(s->h, s->b); respiro(); }
	}
}
static void shaChiudi(const Sha *di, uint8_t out[32]) // Su una copia: il conto puo' continuare.
{
	Sha s = *di;
	uint8_t coda[72] = {0x80};
	const uint32_t vuoti = (119 - (s.n & 63)) % 64 + 1;
	scrivi32(coda + vuoti, s.n>>29);
	scrivi32(coda + vuoti + 4, s.n<<3);
	shaMetti(&s, coda, vuoti + 8);
	for(uint32_t i = 0; i < 8; i++) scrivi32(out + i * 4, s.h[i]);
}
static void hmac(const uint8_t *chiave, uint32_t nc, const void *a, uint32_t na, uint8_t out[32]) // Chiavi fino a 64 byte.
{
	uint8_t k[64];
	Sha s;
	for(uint32_t giro = 0; giro < 2; giro++)
	{
		for(uint32_t i = 0; i < 64; i++) k[i] = (i < nc ? chiave[i] : 0) ^ (giro ? 0x5C : 0x36);
		shaApri(&s);
		shaMetti(&s, k, 64);
		if(giro) shaMetti(&s, out, 32); else shaMetti(&s, a, na);
		shaChiudi(&s, out);
	}
}
// HKDF-Expand-Label di TLS 1.3, fino a 32 byte.
static const uint8_t NIENTE[1];
static void ricava(const uint8_t segreto[32], const char *nome, const uint8_t *contesto, uint32_t nc, uint8_t *out, uint32_t n)
{
	uint8_t m[80], x[32];
	const uint32_t l = strlen(nome);
	uint32_t o = 0;
	m[o++] = 0; m[o++] = n; m[o++] = 6 + l;
	memcpy(m + o, "tls13 ", 6); memcpy(m + o + 6, nome, l); o += 6 + l;
	m[o++] = nc; memcpy(m + o, contesto, nc); o += nc;
	m[o++] = 1;
	hmac(segreto, 32, m, o, x);
	memcpy(out, x, n);
}

// ── X25519: numeri di 8 parole modulo 2^255-19, tenuti sotto 2^256 ──
typedef uint32_t Num[8];
// t = a * b, poi la meta' alta per 38 sommata a quella bassa. Restituisce quello che avanza oltre 2^256.
uint32_t linea_per(uint32_t t[16], const uint32_t a[8], const uint32_t b[8]);
uint32_t linea_piu(uint32_t r[8], const uint32_t a[8], const uint32_t b[8]);  // Con il riporto,
uint32_t linea_meno(uint32_t r[8], const uint32_t a[8], const uint32_t b[8]); // o con il prestito.
#ifdef __arm__
__asm__(".pushsection .text\n.arm\n.align 2\n"
	// Una riga: x (r3) per otto parole da r2, sommate a quelle in r0. Il riporto resta in r12.
	".macro linea_quattro\n\tldmia r2!, {r4-r7}\n\tldmia r0, {r8-r11}\n"
	"\tmov lr, #0\n\tumlal r8, lr, r3, r4\n\tadds r8, r8, r12\n\tadc r12, lr, #0\n"
	"\tmov lr, #0\n\tumlal r9, lr, r3, r5\n\tadds r9, r9, r12\n\tadc r12, lr, #0\n"
	"\tmov lr, #0\n\tumlal r10, lr, r3, r6\n\tadds r10, r10, r12\n\tadc r12, lr, #0\n"
	"\tmov lr, #0\n\tumlal r11, lr, r3, r7\n\tadds r11, r11, r12\n\tadc r12, lr, #0\n"
	"\tstmia r0!, {r8-r11}\n.endm\n"
	".global linea_per\n.type linea_per, %function\nlinea_per:\n\tpush {r4-r11, lr}\n"
	"\tmov r4, #0\n\tmov r5, #0\n\tmov r6, #0\n\tmov r7, #0\n\tstmia r0!, {r4-r7}\n\tstmia r0!, {r4-r7}\n\tsub r0, r0, #32\n"
	".rept 8\n\tldr r3, [r1], #4\n\tmov r12, #0\n\tlinea_quattro\n\tlinea_quattro\n\tstr r12, [r0], #-28\n\tsub r2, r2, #32\n.endr\n"
	"\tmov r2, r0\n\tsub r0, r0, #32\n\tmov r3, #38\n\tmov r12, #0\n\tlinea_quattro\n\tlinea_quattro\n"
	"\tmov r0, r12\n\tpop {r4-r11, lr}\n\tbx lr\n"
	".macro linea_otto uno, altri\n\tldmia r1!, {r3-r6}\n\tldmia r2!, {r7-r10}\n\t\\uno r3, r3, r7\n\t\\altri r4, r4, r8\n\t\\altri r5, r5, r9\n\t\\altri r6, r6, r10\n\tstmia r0!, {r3-r6}\n"
	"\tldmia r1!, {r3-r6}\n\tldmia r2!, {r7-r10}\n\t\\altri r3, r3, r7\n\t\\altri r4, r4, r8\n\t\\altri r5, r5, r9\n\t\\altri r6, r6, r10\n\tstmia r0!, {r3-r6}\n.endm\n"
	".global linea_piu\n.type linea_piu, %function\nlinea_piu:\n\tpush {r4-r10}\n\tlinea_otto adds, adcs\n\tmov r0, #0\n\tadc r0, r0, #0\n\tpop {r4-r10}\n\tbx lr\n"
	".global linea_meno\n.type linea_meno, %function\nlinea_meno:\n\tpush {r4-r10}\n\tlinea_otto subs, sbcs\n\tsbc r0, r0, r0\n\tand r0, r0, #1\n\tpop {r4-r10}\n\tbx lr\n"
	".thumb\n.popsection\n");
#else
uint32_t linea_per(uint32_t t[16], const uint32_t a[8], const uint32_t b[8])
{
	for(uint32_t i = 0; i < 8; i++) t[i] = 0;
	for(uint32_t i = 0; i < 9; i++)
	{
		uint32_t *const r = (i < 8 ? t + i : t), resto = 0;
		for(uint32_t j = 0; j < 8; j++)
		{
			const uint64_t y = (uint64_t)(i < 8 ? a[i] : 38) * (i < 8 ? b[j] : t[8 + j]) + r[j] + resto;
			r[j] = (uint32_t)y;
			resto = (uint32_t)(y>>32);
		}
		if(i == 8) return resto;
		t[i + 8] = resto;
	}
	return 0;
}
uint32_t linea_piu(uint32_t r[8], const uint32_t a[8], const uint32_t b[8])
{
	uint64_t c = 0;
	for(uint32_t i = 0; i < 8; i++) { c += (uint64_t)a[i] + b[i]; r[i] = (uint32_t)c; c >>= 32; }
	return (uint32_t)c;
}
uint32_t linea_meno(uint32_t r[8], const uint32_t a[8], const uint32_t b[8])
{
	uint32_t p = 0;
	for(uint32_t i = 0; i < 8; i++) { const uint64_t x = (uint64_t)a[i] - b[i] - p; r[i] = (uint32_t)x; p = (uint32_t)(x>>32) & 1; }
	return p;
}
#endif
static void piegaCon(Num r, uint32_t c) // Aggiunge c * 2^256, cioe' c * 38.
{
	while(c != 0)
	{
		uint32_t q = c * 38, i = 0;
		do { r[i] += q; q = r[i] < q; } while(q != 0 && ++i < 8);
		c = q;
	}
}
static void per(Num r, const Num a, const Num b)
{
	uint32_t t[16];
	piegaCon(t, linea_per(t, a, b));
	memcpy(r, t, 32);
	respiro();
}
static void piu(Num r, const Num a, const Num b) { piegaCon(r, linea_piu(r, a, b)); }
static void meno(Num r, const Num a, const Num b)
{
	uint32_t p = linea_meno(r, a, b);
	while(p != 0) // Sotto zero di 2^256: si toglie 38.
	{
		uint32_t q = 38, i = 0;
		do { const uint32_t x = r[i]; r[i] = x - q; q = x < q; } while(q != 0 && ++i < 8);
		p = q;
	}
}
static void x25519(uint8_t out[32], const uint8_t segreto[32], const uint8_t punto[32])
{
	static const Num A24 = {121665};
	Num x1, x2 = {1}, z2 = {0}, x3, z3 = {1}, a, b, c, d, e, f;
	uint8_t k[32];
	memcpy(k, segreto, 32);
	k[0] &= 248; k[31] = (k[31] & 127) | 64;
	for(uint32_t i = 0; i < 8; i++) x1[i] = x3[i] = le32(punto + i * 4) & (i == 7 ? 0x7FFFFFFFu : 0xFFFFFFFFu);
	uint32_t scambio = 0;
	for(int32_t t = 254; t >= 0; t--)
	{
		const uint32_t bit = k[t>>3]>>(t & 7) & 1, m = 0u - (scambio ^ bit);
		scambio = bit;
		for(uint32_t i = 0; i < 8; i++)
		{
			uint32_t q = m & (x2[i] ^ x3[i]); x2[i] ^= q; x3[i] ^= q;
			q = m & (z2[i] ^ z3[i]); z2[i] ^= q; z3[i] ^= q;
		}
		piu(a, x2, z2); meno(b, x2, z2); piu(c, x3, z3); meno(d, x3, z3);
		per(d, d, a); per(c, c, b);
		per(e, a, a); per(f, b, b);
		piu(a, d, c); per(x3, a, a);
		meno(a, d, c); per(a, a, a); per(z3, a, x1);
		per(x2, e, f);
		meno(b, e, f); per(a, b, A24); piu(a, a, e); per(z2, b, a);
	}
	const uint32_t m = 0u - scambio;
	for(uint32_t i = 0; i < 8; i++)
	{
		uint32_t q = m & (x2[i] ^ x3[i]); x2[i] ^= q;
		q = m & (z2[i] ^ z3[i]); z2[i] ^= q;
	}
	// z2^(p-2): tutti i bit a uno, tranne il 2 e il 4.
	memcpy(a, z2, 32);
	for(int32_t t = 253; t >= 0; t--) { per(a, a, a); if(t != 2 && t != 4) per(a, a, z2); }
	per(a, a, x2);
	for(uint32_t giro = 0; giro < 2; giro++) // Il risultato vero e' sotto p.
	{
		uint64_t c1 = 19;
		for(uint32_t i = 0; i < 8; i++) { c1 += a[i]; b[i] = (uint32_t)c1; c1 >>= 32; }
		if(c1 != 0 || b[7]>>31 != 0) { b[7] &= 0x7FFFFFFFu; memcpy(a, b, 32); if(c1 != 0) a[7] |= 0x80000000u; }
	}
	for(uint32_t i = 0; i < 8; i++) scriviLe(out + i * 4, a[i]);
}

// ── ChaCha20-Poly1305 ──
typedef struct { uint8_t chiave[32], iv[12]; uint32_t seq; } Cifra;
// Un blocco di sequenza segreta. A parole: il DS mette i byte in quest'ordine.
VELOCE static void chacha(const uint8_t chiave[32], const uint8_t nonce[12], uint32_t conto, uint32_t out[16])
{
	uint32_t s[16];
	s[0] = 0x61707865; s[1] = 0x3320646e; s[2] = 0x79622d32; s[3] = 0x6b206574;
	for(uint32_t i = 0; i < 8; i++) s[4 + i] = le32(chiave + i * 4);
	s[12] = conto;
	for(uint32_t i = 0; i < 3; i++) s[13 + i] = le32(nonce + i * 4);
	uint32_t a = s[0], b = s[1], c = s[2], d = s[3], e = s[4], f = s[5], g = s[6], h = s[7], i = s[8], j = s[9], k = s[10], l = s[11], m = s[12], n = s[13], o = s[14], p = s[15];
	#define SIN(v, n) ((v)<<(n) | (v)>>(32 - (n)))
	#define QUARTO(a, b, c, d) do { a += b; d = SIN(d ^ a, 16); c += d; b = SIN(b ^ c, 12); a += b; d = SIN(d ^ a, 8); c += d; b = SIN(b ^ c, 7); } while(0)
	for(uint32_t giro = 0; giro < 10; giro++)
	{
		QUARTO(a, e, i, m); QUARTO(b, f, j, n); QUARTO(c, g, k, o); QUARTO(d, h, l, p);
		QUARTO(a, f, k, p); QUARTO(b, g, l, m); QUARTO(c, h, i, n); QUARTO(d, e, j, o);
	}
	const uint32_t x[16] = {a, b, c, d, e, f, g, h, i, j, k, l, m, n, o, p};
	for(uint32_t q = 0; q < 16; q++) out[q] = x[q] + s[q];
}
// Poly1305 a parole intere: r ha i bit alti liberi, quindi le somme di quattro prodotti stanno in 64 bit.
typedef struct { uint32_t r[4], h[5], fine[4]; } Poly;
static void polyApri(Poly *p, const uint32_t k[8])
{
	p->r[0] = k[0] & 0x0fffffff;
	for(uint32_t i = 1; i < 4; i++) p->r[i] = k[i] & 0x0ffffffc;
	for(uint32_t i = 0; i < 5; i++) p->h[i] = 0;
	for(uint32_t i = 0; i < 4; i++) p->fine[i] = k[4 + i];
}
VELOCE static void polyBlocchi(Poly *p, const uint32_t *m, uint32_t quanti)
{
	const uint32_t r0 = p->r[0], r1 = p->r[1], r2 = p->r[2], r3 = p->r[3], c1 = r1 + (r1>>2), c2 = r2 + (r2>>2), c3 = r3 + (r3>>2); // c = r * 5 / 4: quello che esce da 2^130 rientra per 5.
	uint32_t h0 = p->h[0], h1 = p->h[1], h2 = p->h[2], h3 = p->h[3], h4 = p->h[4];
	for(; quanti > 0; quanti--, m += 4)
	{
		uint64_t s = (uint64_t)h0 + m[0]; h0 = (uint32_t)s;
		s = (s>>32) + h1 + m[1]; h1 = (uint32_t)s;
		s = (s>>32) + h2 + m[2]; h2 = (uint32_t)s;
		s = (s>>32) + h3 + m[3]; h3 = (uint32_t)s;
		h4 += (uint32_t)(s>>32) + 1;
		// h4 vale al massimo 6, e 2^128 per r (multiplo di 4, tranne r0) rientra come c.
		uint64_t x = (uint64_t)h0 * r0 + (uint64_t)h1 * c3 + (uint64_t)h2 * c2 + (uint64_t)h3 * c1;
		uint64_t y = (uint64_t)h0 * r1 + (uint64_t)h1 * r0 + (uint64_t)h2 * c3 + (uint64_t)h3 * c2 + h4 * c1;
		uint64_t z = (uint64_t)h0 * r2 + (uint64_t)h1 * r1 + (uint64_t)h2 * r0 + (uint64_t)h3 * c3 + h4 * c2;
		uint64_t w = (uint64_t)h0 * r3 + (uint64_t)h1 * r2 + (uint64_t)h2 * r1 + (uint64_t)h3 * r0 + h4 * c3;
		h4 *= r0;
		y += x>>32; z += y>>32; w += z>>32;
		const uint64_t alto = (uint64_t)h4 + (w>>32);
		const uint64_t q = (alto>>2) * 5 + (uint32_t)x;
		h0 = (uint32_t)q;
		s = (q>>32) + (uint32_t)y; h1 = (uint32_t)s;
		s = (s>>32) + (uint32_t)z; h2 = (uint32_t)s;
		s = (s>>32) + (uint32_t)w; h3 = (uint32_t)s;
		h4 = ((uint32_t)alto & 3) + (uint32_t)(s>>32);
	}
	p->h[0] = h0; p->h[1] = h1; p->h[2] = h2; p->h[3] = h3; p->h[4] = h4;
}
static void polyMetti(Poly *p, const uint8_t *m, uint32_t n) // m allineato. Riempie di zeri fino a 16, come vuole TLS.
{
	uint32_t x[4] = {0};
	if(n >= 16) polyBlocchi(p, (const uint32_t*)m, n / 16);
	if(n % 16 == 0) return;
	memcpy(x, m + n / 16 * 16, n % 16);
	polyBlocchi(p, x, 1);
}
static void polyChiudi(Poly *p, uint8_t out[16])
{
	uint32_t *const h = p->h;
	uint64_t c = 5; // Se h + 5 arriva a 2^130, il resto e' h + 5 senza quel bit.
	for(uint32_t i = 0; i < 4; i++) c = (c + h[i])>>32;
	c = ((c + h[4])>>2) * 5;
	for(uint32_t i = 0; i < 4; i++) { c += (uint64_t)h[i] + p->fine[i]; scriviLe(out + i * 4, (uint32_t)c); c >>= 32; }
}
// Cifra (o decifra) sul posto n byte di dati, allineati; l'intestazione del record sono i 5 byte in testa.
static void sigilla(Cifra *k, const uint8_t testa[5], uint8_t *dati, uint32_t n, uint8_t bollo[16], uint32_t apre)
{
	uint8_t nonce[12];
	uint32_t blocco[16];
	Poly p;
	memcpy(nonce, k->iv, 12);
	for(uint32_t i = 0; i < 4; i++) nonce[11 - i] ^= k->seq>>(i * 8);
	k->seq++;
	chacha(k->chiave, nonce, 0, blocco);
	polyApri(&p, blocco);
	blocco[0] = blocco[1] = blocco[2] = blocco[3] = 0;
	memcpy(blocco, testa, 5);
	polyBlocchi(&p, blocco, 1);
	for(uint32_t o = 0, conto = 1; o < n; o += 64, conto++)
	{
		const uint32_t q = (n - o < 64 ? n - o : 64);
		uint32_t *const w = (uint32_t*)(dati + o);
		respiro();
		if(apre) polyMetti(&p, dati + o, q);
		chacha(k->chiave, nonce, conto, blocco);
		for(uint32_t i = 0; i < q / 4; i++) w[i] ^= blocco[i];
		for(uint32_t i = q & ~3u; i < q; i++) dati[o + i] ^= ((const uint8_t*)blocco)[i];
		if(!apre) polyMetti(&p, dati + o, q);
	}
	respiro();
	blocco[0] = 5; blocco[1] = 0; blocco[2] = n; blocco[3] = 0;
	polyBlocchi(&p, blocco, 1);
	polyChiudi(&p, bollo);
}

// ── caso ──
static uint8_t l_seme[32];
static uint32_t l_semi[16];
static void caso(uint8_t *out, uint32_t n)
{
	while(n > 0)
	{
		const uint32_t ora[2] = {l_s->getMs(), RIGA()};
		uint8_t x[32];
		hmac(l_seme, 32, ora, 8, x);
		hmac(l_seme, 32, x, 32, l_seme);
		const uint32_t q = (n < 32 ? n : 32);
		memcpy(out, x, q);
		out += q; n -= q;
	}
}

// ── TCP: una connessione, un segmento per volta ──
enum { CHIUSA, CHIAMA, APERTA };
enum { FIN = 1, SYN = 2, RST = 4, PSH = 8, ACK = 16 };
static struct
{
	uint8_t ip[4];
	uint32_t stato, porta, mandati, confermati, ricevuti, daConfermare, finito;
	uint32_t testa, quanti; // Della scatola.
	uint8_t scatola[SCATOLA];
	uint8_t vuoto[3], tx[20 + MSS]; // I dati cifrati cominciano a tx + 25: cosi' sono allineati.
} t __attribute__((aligned(4)));
static struct { uint32_t id, arrivata; uint8_t ip[4]; } d; // La domanda al DNS.

VELOCE static uint32_t somma(uint32_t s, const uint8_t *p, uint32_t n)
{
	const uint32_t dispari = (uintptr_t)p & 1;
	uint32_t r = 0;
	uint64_t w = 0;
	if(dispari && n >= 1) { r = (uint32_t)*p++<<8; n--; }
	if(((uintptr_t)p & 2) && n >= 2) { r += *(const uint16_t*)p; p += 2; n -= 2; }
	for(; n >= 4; p += 4, n -= 4) w += *(const uint32_t*)p;
	if(n >= 2) { r += *(const uint16_t*)p; p += 2; n -= 2; }
	if(n >= 1) r += *p;
	r += ((uint32_t)w & 0xFFFF) + ((uint32_t)w>>16) + (uint32_t)(w>>32);
	r = (r & 0xFFFF) + (r>>16);
	r = (r & 0xFFFF) + (r>>16);
	return s + (dispari ? r : (r & 0xFF)<<8 | r>>8);
}
static uint32_t sommaCon(const uint8_t altro[4], uint32_t protocollo, const uint8_t *p, uint32_t n)
{
	uint32_t s = somma(somma(somma(protocollo + n, l_s->getIp(), 4), altro, 4), p, n);
	while(s>>16) s = (s & 0xFFFF) + (s>>16);
	return s ^ 0xFFFF;
}
static uint32_t tcpSpedisci(uint8_t *p, uint32_t seq, uint32_t cosa, uint32_t n) // n: con l'intestazione.
{
	scrivi16(p, t.porta); scrivi16(p + 2, SITO_PORTA);
	scrivi32(p + 4, seq); scrivi32(p + 8, cosa & ACK ? t.ricevuti : 0);
	p[12] = (cosa & SYN ? 6 : 5)<<4; p[13] = cosa;
	scrivi16(p + 14, SCATOLA - t.quanti);
	p[16] = p[17] = p[18] = p[19] = 0;
	scrivi16(p + 16, sommaCon(t.ip, 6, p, n));
	if(!l_s->ipSend(t.ip, 6, p, n)) return 0;
	if(cosa & ACK) t.daConfermare = 0;
	return 1;
}
static void tcpConferma(void)
{
	uint8_t p[20];
	if(t.stato == APERTA && t.daConfermare) tcpSpedisci(p, t.mandati, ACK, 20);
}
static void tcpRiceve(const uint8_t da[4], const uint8_t *p, uint32_t n)
{
	if(t.stato == CHIUSA || n < 20 || memcmp(da, t.ip, 4) != 0 || be16(p) != SITO_PORTA || be16(p + 2) != t.porta) return;
	const uint32_t testa = (p[12]>>4) * 4u, cosa = p[13], ack = be32(p + 8);
	if(testa < 20 || testa > n || sommaCon(da, 6, p, n) != 0) return;
	uint32_t seq = be32(p + 4);
	if(cosa & RST) { if(t.stato == CHIAMA ? ack == t.mandati : seq == t.ricevuti) t.stato = CHIUSA; return; }
	if(!(cosa & ACK)) return;
	if(t.stato == CHIAMA)
	{
		if(!(cosa & SYN) || ack != t.mandati) return;
		t.ricevuti = seq + 1; t.confermati = ack; t.stato = APERTA; t.daConfermare = 1;
		return;
	}
	if(ack - t.confermati <= t.mandati - t.confermati) t.confermati = ack;
	p += testa; n -= testa;
	if(n == 0 && !(cosa & (FIN | SYN))) return;
	t.daConfermare = 1; // Anche se era gia' arrivato, o arriva fuori posto: cosi' l'altro capisce dove siamo.
	const uint32_t gia = t.ricevuti - seq;
	if((cosa & SYN) || gia > n) return;
	p += gia; n -= gia;
	if(n > SCATOLA - t.quanti) return;
	const uint32_t da0 = (t.testa + t.quanti) % SCATOLA, prima = (n < SCATOLA - da0 ? n : SCATOLA - da0);
	memcpy(t.scatola + da0, p, prima);
	memcpy(t.scatola, p + prima, n - prima);
	t.quanti += n; t.ricevuti += n;
	if((cosa & FIN) && !t.finito) { t.finito = 1; t.ricevuti++; }
}
// Manda e aspetta la conferma, riprovando sempre piu' piano.
static uint32_t tcpInsisti(uint32_t cosa, uint32_t n, uint32_t conta)
{
	const uint32_t seq = t.mandati;
	t.mandati += conta;
	for(uint32_t prova = 0, attesa = 1000; prova < 5; prova++, attesa *= 2)
	{
		uint32_t partito = tcpSpedisci(t.tx, seq, cosa, n);
		const uint32_t ora = l_s->getMs();
		while(l_s->getMs() - ora < attesa)
		{
			if(t.stato == CHIUSA) return 0;
			if(t.stato == APERTA && t.confermati == t.mandati) return 1;
			if(partito) { pausa(); continue; }
			aspetta(50);
			partito = tcpSpedisci(t.tx, seq, cosa, n);     // Prima non si poteva: mancava l'indirizzo del router.
		}
	}
	return 0;
}
static uint32_t tcpApri(void)
{
	uint8_t x[6];
	caso(x, 6);
	t.porta = 49152 + be16(x) % 3000;
	t.mandati = be32(x + 2);
	t.testa = t.quanti = t.finito = t.daConfermare = 0;
	t.stato = CHIAMA;
	t.tx[20] = 2; t.tx[21] = 4; scrivi16(t.tx + 22, MSS);
	return tcpInsisti(SYN, 24, 1);
}
static uint32_t tcpManda(uint32_t n) { return tcpInsisti(ACK | PSH, 20 + n, n); } // I dati sono gia' in t.tx + 20.
static void tcpChiudi(void)
{
	uint8_t p[20];
	if(t.stato != CHIUSA) tcpSpedisci(p, t.mandati, RST | ACK, 20);
	t.stato = CHIUSA;
}
static uint8_t tcpGuarda(uint32_t i) { return t.scatola[(t.testa + i) % SCATOLA]; }
static uint32_t tcpLeggi(uint8_t *out, uint32_t n)
{
	uint32_t ora = l_s->getMs();
	while(n > 0)
	{
		if(t.quanti == 0)
		{
			if(t.stato == CHIUSA || t.finito || l_s->getMs() - ora > 60000) return 0; // Il servizio gratuito puo' metterci quasi un minuto a svegliarsi.
			pausa();
			continue;
		}
		ora = l_s->getMs();
		const uint32_t prima = SCATOLA - t.quanti;
		uint32_t q = (n < t.quanti ? n : t.quanti);
		if(q > 256) q = 256;
		if(q > SCATOLA - t.testa) q = SCATOLA - t.testa;
		memcpy(out, t.scatola + t.testa, q);
		t.testa = (t.testa + q) % SCATOLA; t.quanti -= q;
		out += q; n -= q;
		if(prima < MSS * 2 && SCATOLA - t.quanti >= MSS * 2) t.daConfermare = 1; // C'era poco posto, ora ce n'e'.
		respiro();
	}
	return 1;
}

// ── DNS ──
static uint32_t dnsChiedi(const uint8_t server[4])
{
	uint8_t p[8 + 12 + sizeof(SITO) + 1 + 4] = {0}, x[2];
	const char *s = SITO;
	caso(x, 2);
	d.id = be16(x) | 0x10000;
	d.arrivata = 0;
	scrivi16(p, 53053); scrivi16(p + 2, 53); scrivi16(p + 4, sizeof(p));
	scrivi16(p + 8, d.id); p[10] = 1; p[13] = 1;
	uint32_t o = 20;
	while(*s)
	{
		uint32_t n = 0;
		while(s[n] && s[n] != '.') n++;
		p[o++] = n; memcpy(p + o, s, n); o += n; s += n;
		if(*s == '.') s++;
	}
	p[o + 2] = 1; p[o + 4] = 1; // Un indirizzo IPv4.
	const uint32_t c = sommaCon(server, 17, p, sizeof(p));
	scrivi16(p + 6, c ? c : 0xFFFF);
	const uint32_t ora = l_s->getMs();
	uint32_t partito = 0;
	while(l_s->getMs() - ora < 3000 && !d.arrivata)
	{
		if(partito) { pausa(); continue; }
		partito = l_s->ipSend(server, 17, p, sizeof(p));
		if(!partito) aspetta(50);
	}
	d.id = 0;
	return d.arrivata;
}
static void dnsRiceve(const uint8_t *p, uint32_t n)
{
	if(d.id == 0 || n < 20 || be16(p + 2) != 53053 || be16(p + 8) != (d.id & 0xFFFF) || !(p[10] & 0x80)) return;
	uint32_t o = 20, risposte = be16(p + 14);
	while(o < n && p[o]) o += p[o] + 1; // Il nome che avevamo chiesto.
	o += 5;
	while(risposte-- > 0)
	{
		while(o < n && p[o] && (p[o] & 0xC0) != 0xC0) o += p[o] + 1;
		if(o >= n) return;
		o += (p[o] ? 2 : 1);
		if(o + 10 > n) return;
		const uint32_t lun = be16(p + o + 8);
		if(o + 10 + lun > n) return;
		if(be16(p + o) == 1 && lun == 4) { memcpy(d.ip, p + o + 10, 4); d.arrivata = 1; return; }
		o += 10 + lun;
	}
}
static void lineaRiceve(const uint8_t da[4], uint8_t protocollo, const uint8_t *p, uint32_t n)
{
	if(protocollo == 6) tcpRiceve(da, p, n); else if(protocollo == 17) dnsRiceve(p, n);
}

// ── TLS 1.3 ──
#define RECORD_MAX (16384u + 256u)
static uint8_t l_rec[RECORD_MAX] __attribute__((aligned(4)));          // L'ultimo record ricevuto, decifrato.
static uint32_t l_pos, l_lun, l_tipo;
static Cifra l_su, l_giu;
static Sha l_storia;                        // Tutto quello che ci si e' detti finora.
static uint8_t l_segreto[32], l_pubblica[32], l_haChiavi;

static uint32_t recordLeggi(uint32_t cifrato)
{
	for(;;)
	{
		uint8_t testa[5], bollo[16];
		if(!tcpLeggi(testa, 5)) return 0;
		const uint32_t n = be16(testa + 3);
		if(n == 0 || n > RECORD_MAX || !tcpLeggi(l_rec, n)) return 0;
		if(testa[0] == 20) continue; // Un saluto di cortesia per i router piu' vecchi.
		l_pos = 0; l_lun = n; l_tipo = testa[0];
		if(!cifrato) return 1;
		if(testa[0] != 23 || n < 17) return 0;
		l_lun = n - 16;
		sigilla(&l_giu, testa, l_rec, l_lun, bollo, 1);
		uint32_t diverso = 0;
		for(uint32_t i = 0; i < 16; i++) diverso |= bollo[i] ^ l_rec[l_lun + i];
		if(diverso) return 0;
		while(l_lun > 0 && l_rec[l_lun - 1] == 0) l_lun--;
		if(l_lun == 0) return 0;
		l_tipo = l_rec[--l_lun];
		return 1;
	}
}
// I dati vanno scritti in t.tx + 25 (20 di TCP e 5 di testa del record).
static uint32_t recordManda(uint32_t tipo, uint32_t n)
{
	uint8_t *const r = t.tx + 20;
	r[0] = 23; r[1] = 3; r[2] = 3; scrivi16(r + 3, n + 17);
	r[5 + n] = tipo;
	sigilla(&l_su, r, r + 5, n + 1, r + 6 + n, 0);
	return tcpManda(n + 22);
}
static uint32_t stretta(uint8_t *out, uint32_t n) // Byte dei messaggi della stretta di mano, che possono stare a cavallo di piu' record.
{
	while(n > 0)
	{
		if(l_pos == l_lun && !(recordLeggi(1) && l_tipo == 22)) return 0;
		uint32_t q = (n < l_lun - l_pos ? n : l_lun - l_pos);
		if(q > 64) q = 64;
		if(out) { memcpy(out, l_rec + l_pos, q); out += q; }
		else shaMetti(&l_storia, l_rec + l_pos, q);
		l_pos += q; n -= q;
	}
	return 1;
}
static void chiavi(const uint8_t segreto[32], Cifra *c)
{
	ricava(segreto, "key", NIENTE, 0, c->chiave, 32);
	ricava(segreto, "iv", NIENTE, 0, c->iv, 12);
	c->seq = 0;
}
static uint8_t *mettiExt(uint8_t *p, uint32_t tipo, const void *a, uint32_t n) { scrivi16(p, tipo); scrivi16(p + 2, n); memcpy(p + 4, a, n); return p + 4 + n; }
static uint32_t tlsApri(void)
{
	static const uint8_t NOVE[32] = {9}, GRUPPI[] = {0, 2, 0, 0x1D}, VERSIONI[] = {2, 3, 4}, ALPN[] = {0, 9, 8, 'h', 't', 't', 'p', '/', '1', '.', '1'};
	static const uint8_t FIRME[] = {0, 16, 4, 3, 8, 4, 4, 1, 5, 3, 8, 5, 5, 1, 8, 6, 6, 1};
	uint8_t condiviso[32], x[32], y[32], z[32], vuoto[32], cs[32], ss[32], maestro[32], ext[5 + sizeof(SITO)];
	if(!l_haChiavi) { caso(l_segreto, 32); x25519(l_pubblica, l_segreto, NOVE); l_haChiavi = 1; }

	uint8_t *const r = t.tx + 20, *const h = r + 5, *p = h + 4;
	*p++ = 3; *p++ = 3; caso(p, 32); p += 32;
	*p++ = 0;                                              // Nessuna sessione da riprendere.
	*p++ = 0; *p++ = 2; *p++ = 0x13; *p++ = 0x03;          // ChaCha20-Poly1305 con SHA-256, e basta.
	*p++ = 1; *p++ = 0;
	uint8_t *const e = p;
	p += 2;
	const uint32_t n = sizeof(SITO) - 1;
	scrivi16(ext, n + 3); ext[2] = 0; scrivi16(ext + 3, n); memcpy(ext + 5, SITO, n);
	p = mettiExt(p, 0, ext, n + 5);
	p = mettiExt(p, 10, GRUPPI, sizeof(GRUPPI));
	p = mettiExt(p, 13, FIRME, sizeof(FIRME));
	p = mettiExt(p, 16, ALPN, sizeof(ALPN));
	p = mettiExt(p, 43, VERSIONI, sizeof(VERSIONI));
	scrivi16(p, 51); scrivi16(p + 2, 38); scrivi16(p + 4, 36); scrivi16(p + 6, 0x1D); scrivi16(p + 8, 32); memcpy(p + 10, l_pubblica, 32); p += 42;
	scrivi16(e, p - e - 2);
	h[0] = 1; h[1] = 0; scrivi16(h + 2, p - h - 4);
	r[0] = 22; r[1] = 3; r[2] = 1; scrivi16(r + 3, p - h);
	shaApri(&l_storia);
	shaMetti(&l_storia, h, p - h);
	if(!tcpManda(p - r)) return 0;

	// La risposta del server, ancora in chiaro: ci interessa la sua chiave.
	if(!recordLeggi(0) || l_tipo != 22 || l_lun < 44 || l_rec[0] != 2 || be16(l_rec + 2) + 4 != l_lun) return 0;
	shaMetti(&l_storia, l_rec, l_lun);
	uint32_t o = 39 + l_rec[38], trovata = 0;
	if(o + 5 > l_lun || be16(l_rec + o) != 0x1303) return 0;
	for(o += 5; o + 4 <= l_lun; o += 4 + be16(l_rec + o + 2))
		if(be16(l_rec + o) == 51 && be16(l_rec + o + 2) == 36 && o + 40 <= l_lun && be16(l_rec + o + 4) == 0x1D) { memcpy(x, l_rec + o + 8, 32); trovata = 1; }
	if(!trovata) return 0;
	x25519(condiviso, l_segreto, x);

	static const uint8_t ZERO[32];
	Sha s;
	shaApri(&s); shaChiudi(&s, vuoto);
	hmac(ZERO, 32, ZERO, 32, x);
	ricava(x, "derived", vuoto, 32, y, 32);
	hmac(y, 32, condiviso, 32, x);
	shaChiudi(&l_storia, z);
	ricava(x, "c hs traffic", z, 32, cs, 32);
	ricava(x, "s hs traffic", z, 32, ss, 32);
	ricava(x, "derived", vuoto, 32, y, 32);
	hmac(y, 32, ZERO, 32, maestro);
	chiavi(ss, &l_giu);
	chiavi(cs, &l_su);

	// Impostazioni, certificato e firma si leggono soltanto, per il conto; poi il server prova di conoscere il segreto.
	l_pos = l_lun = 0;
	for(;;)
	{
		if(!stretta(y, 4)) return 0;
		const uint32_t lun = be32(y) & 0xFFFFFF;
		if(y[0] == 20)
		{
			if(lun != 32 || !stretta(x, 32)) return 0;
			uint8_t f[32], k[32];
			shaChiudi(&l_storia, z);
			ricava(ss, "finished", NIENTE, 0, k, 32);
			hmac(k, 32, z, 32, f);
			if(memcmp(f, x, 32) != 0) return 0;
			shaMetti(&l_storia, y, 4);
			shaMetti(&l_storia, x, 32);
			break;
		}
		shaMetti(&l_storia, y, 4);
		if(!stretta(0, lun)) return 0;
	}
	if(l_pos != l_lun) return 0;
	shaChiudi(&l_storia, z);
	uint8_t *const f = t.tx + 25;
	f[0] = 20; f[1] = f[2] = 0; f[3] = 32;
	ricava(cs, "finished", NIENTE, 0, y, 32);
	hmac(y, 32, z, 32, f + 4);
	if(!recordManda(22, 36)) return 0;
	ricava(maestro, "c ap traffic", z, 32, cs, 32);
	ricava(maestro, "s ap traffic", z, 32, ss, 32);
	chiavi(cs, &l_su);
	chiavi(ss, &l_giu);
	l_pos = l_lun = 0;
	return 1;
}
static uint32_t appLeggi(uint8_t *out, uint32_t n)
{
	while(n > 0)
	{
		while(l_pos == l_lun)
		{
			if(!recordLeggi(1)) return 0;
			if(l_tipo == 22 && l_rec[0] == 4) l_pos = l_lun; // Un biglietto per la prossima volta: non serve.
			else if(l_tipo != 23) return 0;
		}
		*out++ = l_rec[l_pos++];
		n--;
	}
	return 1;
}

// ── WebSocket ──
#define POSTA_MAX 916u
static uint8_t l_posta[POSTA_MAX] __attribute__((aligned(4)));
static uint32_t l_postaN, l_pronta, l_tentativi;
static char l_nome[33];                     // Chi siamo per il sito: un'impronta, non l'indirizzo vero della console.
static void (*l_arrivato)(const uint8_t *dati, uint32_t lun);

static uint32_t wsManda(uint32_t che, const uint8_t *dati, uint32_t n)
{
	uint8_t *p = t.tx + 25;
	*p++ = 0x80 | che;
	if(n < 126) *p++ = 0x80 | n; else { *p++ = 0x80 | 126; scrivi16(p, n); p += 2; }
	p[0] = p[1] = p[2] = p[3] = 0; p += 4;                 // La maschera serve ai browser, e di zeri va bene: dentro c'e' gia' TLS.
	memcpy(p, dati, n);
	return recordManda(23, p + n - (t.tx + 25));
}
static uint32_t wsApri(void)
{
	static const char A[] = "GET /3ds/", B[] = " HTTP/1.1\r\nHost: " SITO "\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGFjY3Vpbm9kaXVuaW1hMQ==\r\nUser-Agent: taccuino-3ds\r\n\r\n";
	uint8_t *p = t.tx + 25;
	memcpy(p, A, sizeof(A) - 1); p += sizeof(A) - 1;
	memcpy(p, l_nome, 32); p += 32;
	memcpy(p, B, sizeof(B) - 1); p += sizeof(B) - 1;
	if(!recordManda(23, p - (t.tx + 25))) return 0;
	uint8_t c, primi[12];
	uint32_t fine = 0;
	for(uint32_t i = 0; i < 4096; i++)
	{
		if(!appLeggi(&c, 1)) return 0;
		respiro();
		if(i < 12) primi[i] = c;
		if(c == "\r\n\r\n"[fine]) fine++; else fine = (c == '\r');
		if(fine == 4) return i > 12 && memcmp(primi + 8, " 101", 4) == 0;
	}
	return 0;
}
static uint32_t recordPronto(void) { return l_pos != l_lun || (t.quanti >= 5 && t.quanti >= 5 + ((uint32_t)tcpGuarda(3)<<8 | tcpGuarda(4))); }
static uint32_t wsLeggi(void)
{
	uint8_t h[2], x[125];
	if(!appLeggi(h, 2) || !(h[0] & 0x80) || h[1] > 125 || !appLeggi(x, h[1])) return 0; // Il sito ci dice solo cose corte.
	const uint32_t che = h[0] & 15;
	if(che == 8) return 0;
	if(che == 9) return wsManda(10, x, h[1]);
	if(che == 2) l_arrivato(x, h[1]);
	return 1;
}
static void unaVolta(void)
{
	static const uint8_t ALTRO[4] = {1, 1, 1, 1};
	const uint8_t *const dns = l_s->getDns();
	if(!(dns != 0 && dnsChiedi(dns)) && !dnsChiedi(ALTRO)) return;
	memcpy(t.ip, d.ip, 4);
	if(!l_haChiavi) { static const uint8_t NOVE[32] = {9}; caso(l_segreto, 32); x25519(l_pubblica, l_segreto, NOVE); l_haChiavi = 1; } // Prima di chiamare: e' il conto piu' lungo.
	if(!tcpApri() || !tlsApri() || !wsApri()) return;
	l_postaN = 0;
	l_pronta = 1;
	l_tentativi = 0;
	while(l_voluta && t.stato == APERTA && !t.finito)
	{
		if(recordPronto()) { if(!wsLeggi()) return; }
		else if(l_postaN != 0) { if(!wsManda(2, l_posta, l_postaN)) return; l_postaN = 0; }
		else pausa();
	}
}
static void lineaVita(void)
{
	hmac((const uint8_t*)"taccuino", 8, l_semi, sizeof(l_semi), l_seme);
	uint8_t x[32];
	const uint8_t *mac;
	while((mac = l_s->getMac()) == 0) pausa();
	hmac((const uint8_t*)"taccuino-di-unima", 17, mac, 6, x);
	for(uint32_t i = 0; i < 32; i++) l_nome[i] = "0123456789abcdef"[x[i / 2]>>(i & 1 ? 0 : 4) & 15];
	for(;;)
	{
		if(!l_voluta) { pausa(); continue; }
		unaVolta();
		l_pronta = 0;
		tcpChiudi();
		if(l_voluta) aspetta(3000u<<(l_tentativi < 4 ? l_tentativi : 4)); // Fino a 48 secondi.
		l_tentativi++;
	}
}

// ── quello che usa il modulo ──
static void lineaApri(const DswServices *s, const uint32_t semi[16], void (*arrivato)(const uint8_t*, uint32_t))
{
	l_s = s;
	l_arrivato = arrivato;
	memcpy(l_semi, semi, sizeof(l_semi));
	uint32_t *const p = &l_pila[2048 - 8 - PILA_VUOTA];
	p[PILA_VUOTA - 1] = (uint32_t)(uintptr_t)lineaVita;
	l_mia = p;
	s->ipListen(lineaRiceve);
}
static void lineaGira(uint32_t voluta)
{
	if(!voluta && !l_voluta) return;
	l_voluta = voluta;
	tcpConferma();
	const uint32_t ora = l_s->getMs(), libero = IRQ_ACCESI();
	if(libero) { l_libero = ora; l_haLibero = 1; }
	else if(l_haLibero && ora - l_libero < 1000) return;   // Il gioco ci lascia il tempo che gli avanza: basta quello.
	l_inizio = RIGA();
	l_concesse = (libero ? RIGHE_IRQ : RIGHE_CHIUSE);
	linea_cambia(&l_ospite, l_mia);
}
static uint32_t lineaPronta(void) { return l_pronta; }
static uint32_t lineaLibera(void) { return l_pronta && l_postaN == 0; }
// Mette in partenza un messaggio. 0 se quello di prima non e' ancora andato.
static uint32_t lineaManda(const void *dati, uint32_t n)
{
	if(!lineaLibera() || n > POSTA_MAX) return 0;
	memcpy(l_posta, dati, n);
	l_postaN = n;
	return 1;
}
