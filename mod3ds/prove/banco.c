// SPDX-License-Identifier: GPL-3.0-or-later
// Banco di prova: fa girare il vero modulo (taccuino.c) su un PC, con la memoria del DS finta agli indirizzi veri e UDP vero.
// gcc -m32 banco.c -o banco && ./banco IRAI 0x0221BACC partita.sav [indirizzo del ponte]. Comandi da tastiera, uno per riga.
#define _GNU_SOURCE
#include <arpa/inet.h>
#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/socket.h>
#include <time.h>
#include <unistd.h>
char __run_start__[4], __run_end__[4];
#include "../modulo/taccuino.c"

static int g_sock; static DswUdpFunc g_func; static struct in_addr g_ponteIp; static uint16_t g_porta = PORTA; static int g_rete = 1; static unsigned g_mandati, g_piuGrande;
static const uint8_t *ip(void) { static const uint8_t x[4] = {127, 0, 0, 2}; return g_rete ? x : NULL; }
static uint32_t g_ora0 = 0xFFFFF000u; // Da dove parte l'orologio: di norma poco prima che il contatore ricominci da zero.
static uint32_t ms(void)
{
	static struct timespec z; struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); if(z.tv_sec == 0) z = t; // Dal primo sguardo, non dall'accensione del computer.
	return (uint32_t)((t.tv_sec - z.tv_sec) * 1000 + (t.tv_nsec - z.tv_nsec) / 1000000) + g_ora0;
}
static uint32_t udp(const uint8_t dst[4], uint16_t port, const void *data, uint32_t size)
{
	if(size > 972) abort();
	struct sockaddr_in a = {.sin_family = AF_INET, .sin_port = htons(port == PORTA ? g_porta : port)};
	if(dst[0] == 255) a.sin_addr = g_ponteIp; else memcpy(&a.sin_addr, dst, 4);
	g_mandati++; if(size > g_piuGrande) g_piuGrande = size;
	return sendto(g_sock, data, size, 0, (struct sockaddr*)&a, sizeof(a)) == (ssize_t)size;
}
static void ascolta(uint16_t port, DswUdpFunc f)
{
	struct sockaddr_in a = {.sin_family = AF_INET, .sin_port = htons(port == PORTA ? g_porta : port)}; inet_aton("127.0.0.2", &a.sin_addr);
	if(bind(g_sock, (struct sockaddr*)&a, sizeof(a)) != 0) { perror("bind"); exit(2); }
	g_func = f;
}
static uint32_t impronta(void) { uint32_t s = 0; for(uint32_t *p = (uint32_t*)0x02000000; p < (uint32_t*)0x03000000; p++) s = (s<<1 | s>>31) + *p; return s; }
static void carica(const char *file, uint32_t base) { FILE *f = fopen(file, "rb"); if(!f || fread((void*)base, 1, 0x24000, f) != 0x24000) { perror(file); exit(2); } fclose(f); }

int main(int n, char **v)
{
	if(n < 4) return 2;
	if(mmap((void*)0x02000000, 0x01000000, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS | MAP_FIXED_NOREPLACE, -1, 0) != (void*)0x02000000) { perror("mmap"); return 2; }
	for(uint32_t *p = (uint32_t*)0x02000000, x = 1; p < (uint32_t*)0x02400000; p++) *p = (x = x * 1664525u + 1013904223u); // Memoria piena di altro.
	memcpy((void*)0x02FFFE0C, v[1], 4);
	const uint32_t base = strtoul(v[2], 0, 0);
	if(strcmp(v[3], "-")) carica(v[3], base);
	memset((void*)(base + LOTTA), 0, 0x70);
	inet_aton(n > 4 ? v[4] : "127.0.0.1", &g_ponteIp); if(n > 5) g_porta = (uint16_t)atoi(v[5]); if(n > 6) g_ora0 = strtoul(v[6], 0, 0); // Una porta sua: quella vera può essere del taccuino aperto.
	g_sock = socket(AF_INET, SOCK_DGRAM, 0); fcntl(g_sock, F_SETFL, O_NONBLOCK); fcntl(0, F_SETFL, O_NONBLOCK);
	static const DswServices s = {ip, ip, udp, ascolta, ms, 972}; static DswShared sh;
	g_module.init(&sh, &s);
	printf("gioco %x voluta %u riprova %x\n", g_gioco, sh.localWanted, sh.reserved); fflush(stdout);
	char riga[256]; size_t r = 0;
	for(;;)
	{
		uint8_t b[1500]; struct sockaddr_in da; socklen_t l = sizeof(da); ssize_t k;
		while((k = recvfrom(g_sock, b, sizeof(b), 0, (struct sockaddr*)&da, &l)) >= 0) if(g_func) g_func((uint8_t*)&da.sin_addr, b, k);
		g_module.run();
		char c; ssize_t q;
		while((q = read(0, &c, 1)) == 1)
		{
			if(c != '\n') { if(r < sizeof(riga) - 1) riga[r++] = c; continue; }
			riga[r] = 0; r = 0; uint32_t a, x; char f[200];
			if(sscanf(riga, "scrivi %x %x", &a, &x) == 2) *(uint32_t*)a = x;
			else if(sscanf(riga, "mezza %x %x", &a, &x) == 2) *(uint16_t*)a = x;
			else if(sscanf(riga, "carica %199s %x", f, &a) == 2) carica(f, a);
			else if(sscanf(riga, "vuota %x", &a) == 1) memset((void*)a, 0, 0x24000);
			else if(!strcmp(riga, "impronta")) printf("impronta %x\n", impronta());
			else if(!strcmp(riga, "conta")) printf("mandati %u massimo %u base %x\n", g_mandati, g_piuGrande, g_base);
			else if(!strcmp(riga, "rete 0")) g_rete = 0;
			else if(!strcmp(riga, "rete 1")) g_rete = 1;
			else if(!strcmp(riga, "fine")) return 0;
			fflush(stdout);
		}
		if(q == 0) return 0;
		usleep(4000);
	}
}
