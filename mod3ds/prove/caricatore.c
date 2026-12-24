// SPDX-License-Identifier: GPL-3.0-or-later
// Prova la parte del loader che mette al loro posto il nucleo Wi-Fi e il modulo (findDsWifi() di nds-bootstrap con la nostra patch).
// gcc -m32 -Ifinti -I<nds-bootstrap>/retail/common/include -DSORGENTE='"<nds-bootstrap>/retail/bootloaderi/source/arm7/ds_wifi.c"' caricatore.c
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <sys/mman.h>
// Al posto degli header di libnds e di tonccpy.h, che in finti/ sono vuoti.
typedef uint8_t u8; typedef uint16_t u16; typedef uint32_t u32; typedef volatile uint32_t vu32;
static void tonccpy(void *a, const void *b, u32 n) { memcpy(a, b, n); }
static void toncset(void *a, int c, u32 n) { memset(a, c, n); }
#include SORGENTE

#define VOGLIO(x) do { if(!(x)) { printf("NO  riga %d: %s\n", __LINE__, #x); male = 1; } } while(0)
static int male;
static void nucleo(u32 dove, u32 size)      // Un nucleo finto, come lo prepara chi lo legge dalla SD.
{
	memset((void*)dove, 0, size); for(u32 i = 40; i < size / 4; i++) ((u32*)dove)[i] = i * 7919;
	DswHeader *h = (DswHeader*)dove; h->magic = DSW_MAGIC; h->startAddr = DS_WIFI_LOCATION; h->endAddr = DS_WIFI_LOCATION + 0x30000;
	DslInfo *i = (DslInfo*)(h + 1); i->magic = DSL_MAGIC; i->coreSize = size; i->sum = dswCalcSum(h);
}
static void modulo(FILE *f)
{
	DswModule *m = (DswModule*)DS_WIFI_BUFFERED_MODULE(0); rewind(f); const u32 size = fread(m, 1, DS_WIFI_BUFFERED_MODULE_SIZE, f);
	VOGLIO(fgetc(f) == EOF); VOGLIO(dswModuleFileOk(m, size, DS_WIFI_LOCATION, 0)); m->fileSize = size; m->sum = dswModuleSum(m);
}
static void opzioni(u32 o) { ((u32*)DS_WIFI_BUFFERED_OPTIONS)[0] = DS_WIFI_BUFFERED_OPTIONS_MAGIC; ((u32*)DS_WIFI_BUFFERED_OPTIONS)[1] = o; }
static void pulito(void) { memset((void*)DS_WIFI_BUFFERED_LOCATION, 0, DS_WIFI_BUFFERED_SIZE); memset((void*)DS_WIFI_AREA, 0x5A, DS_WIFI_MODULES_SIZE + DS_WIFI_SIZE); }
int main(int n, char **v)
{
	FILE *f = n > 1 ? fopen(v[1], "rb") : NULL; if(!f) return 2;
	const int F = MAP_PRIVATE | MAP_ANONYMOUS | MAP_FIXED_NOREPLACE;
	if(mmap((void*)0x02600000, 0x00200000, 3, F, -1, 0) == MAP_FAILED || mmap((void*)0x0DF80000, 0x00080000, 3, F, -1, 0) == MAP_FAILED) return 2;
	const DswModule *posto = (const DswModule*)DSW_MODULE_SLOT(DS_WIFI_LOCATION, 0); const u32 *altro = (const u32*)DSW_MODULE_SLOT(DS_WIFI_LOCATION, 1), *buffer = (const u32*)DS_WIFI_BUFFERED_LOCATION;
	const char ini[] = "[wifi]\r\nmodern_wifi = 1\r\ntunneling = 1\r\nremote_input = 0\r\n"; const u32 accesi = dswParseOptions(ini, sizeof(ini) - 1); VOGLIO(accesi == (DSW_OPT_MODERN_WIFI | DSW_OPT_TUNNELING));

	pulito(); nucleo(DS_WIFI_BUFFERED_LOCATION, 0xC000); modulo(f); opzioni(accesi);                       // Il nostro caso: tutto dalla SD.
	VOGLIO(findDsWifi() == 0x30000); VOGLIO(isIntact((const DswHeader*)DS_WIFI_LOCATION, DS_WIFI_LOCATION)); VOGLIO(dswModuleReady(posto, DS_WIFI_LOCATION, 0)); VOGLIO(*altro == 0);
	for(u32 i = 0; i < DS_WIFI_BUFFERED_SIZE / 4; i++) if(buffer[i]) { VOGLIO(!"buffer pulito"); break; }
	for(u32 a = DS_WIFI_LOCATION + 0xC000; a < DS_WIFI_LOCATION + 0x30000; a += 4) if(*(u32*)a) { VOGLIO(!"variabili pulite"); break; }

	((u32*)DS_WIFI_LOCATION)[100] ^= 1; nucleo(DS_WIFI_BUFFERED_LOCATION, 0xC000); modulo(f); opzioni(accesi); // Secondo avvio: quello in memoria e' gia' stato usato.
	VOGLIO(findDsWifi() == 0x30000); VOGLIO(isIntact((const DswHeader*)DS_WIFI_LOCATION, DS_WIFI_LOCATION));

	pulito(); nucleo(DS_WIFI_LOCATION, 0xA000); modulo(f); opzioni(accesi);                                // Con il Luma3DS modificato.
	VOGLIO(findDsWifi() == 0x30000); VOGLIO(((const DslInfo*)((const DswHeader*)DS_WIFI_LOCATION + 1))->coreSize == 0xA000); VOGLIO(dswModuleReady(posto, DS_WIFI_LOCATION, 0));

	pulito(); nucleo(DS_WIFI_BUFFERED_LOCATION, 0xC000); modulo(f); opzioni(0); VOGLIO(findDsWifi() == 0);  // Spento: niente al suo posto.
	VOGLIO(!isIntact((const DswHeader*)DS_WIFI_LOCATION, DS_WIFI_LOCATION));
	pulito(); nucleo(DS_WIFI_BUFFERED_LOCATION, 0xC000); ((u32*)DS_WIFI_BUFFERED_LOCATION)[99]++; opzioni(accesi); VOGLIO(findDsWifi() == 0); // File rovinato.
	pulito(); nucleo(DS_WIFI_BUFFERED_LOCATION, 0xC000); modulo(f); ((u32*)DS_WIFI_BUFFERED_MODULE(0))[50]++; opzioni(accesi); VOGLIO(findDsWifi() == 0x30000); VOGLIO(posto->magic == 0);
	puts(male ? "caricatore: qualcosa non torna" : "caricatore: tutto a posto"); return male;
}
