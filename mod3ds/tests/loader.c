// SPDX-License-Identifier: GPL-3.0-or-later
// Tests the part of the loader that puts the Wi-Fi core and the module in place (findDsWifi() from nds-bootstrap with our patch).
// gcc -m32 -Istubs -I<nds-bootstrap>/retail/common/include -DSOURCE='"<nds-bootstrap>/retail/bootloaderi/source/arm7/ds_wifi.c"' loader.c
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <sys/mman.h>
// In place of the libnds headers and tonccpy.h, which are empty in stubs/.
typedef uint8_t u8; typedef uint16_t u16; typedef uint32_t u32; typedef volatile uint32_t vu32;
static void tonccpy(void *a, const void *b, u32 n) { memcpy(a, b, n); }
static void toncset(void *a, int c, u32 n) { memset(a, c, n); }
#include SOURCE

#define EXPECT(x) do { if(!(x)) { printf("NO  line %d: %s\n", __LINE__, #x); failed = 1; } } while(0)
static int failed;
static void core(u32 dest, u32 size)      // A fake core, as prepared by whoever reads it from the SD card.
{
	memset((void*)dest, 0, size); for(u32 i = 40; i < size / 4; i++) ((u32*)dest)[i] = i * 7919;
	DswHeader *h = (DswHeader*)dest; h->magic = DSW_MAGIC; h->startAddr = DS_WIFI_LOCATION; h->endAddr = DS_WIFI_LOCATION + 0x30000;
	DslInfo *i = (DslInfo*)(h + 1); i->magic = DSL_MAGIC; i->coreSize = size; i->sum = dswCalcSum(h);
}
static void module(FILE *f)
{
	DswModule *m = (DswModule*)DS_WIFI_BUFFERED_MODULE(0); rewind(f); const u32 size = fread(m, 1, DS_WIFI_BUFFERED_MODULE_SIZE, f);
	EXPECT(fgetc(f) == EOF); EXPECT(dswModuleFileOk(m, size, DS_WIFI_LOCATION, 0)); m->fileSize = size; m->sum = dswModuleSum(m);
}
static void setOptions(u32 o) { ((u32*)DS_WIFI_BUFFERED_OPTIONS)[0] = DS_WIFI_BUFFERED_OPTIONS_MAGIC; ((u32*)DS_WIFI_BUFFERED_OPTIONS)[1] = o; }
static void clean(void) { memset((void*)DS_WIFI_BUFFERED_LOCATION, 0, DS_WIFI_BUFFERED_SIZE); memset((void*)DS_WIFI_AREA, 0x5A, DS_WIFI_MODULES_SIZE + DS_WIFI_SIZE); }
int main(int n, char **v)
{
	FILE *f = n > 1 ? fopen(v[1], "rb") : NULL; if(!f) return 2;
	const int F = MAP_PRIVATE | MAP_ANONYMOUS | MAP_FIXED_NOREPLACE;
	if(mmap((void*)0x02600000, 0x00200000, 3, F, -1, 0) == MAP_FAILED || mmap((void*)0x0DF80000, 0x00080000, 3, F, -1, 0) == MAP_FAILED) return 2;
	const DswModule *slot = (const DswModule*)DSW_MODULE_SLOT(DS_WIFI_LOCATION, 0); const u32 *other = (const u32*)DSW_MODULE_SLOT(DS_WIFI_LOCATION, 1), *buffer = (const u32*)DS_WIFI_BUFFERED_LOCATION;
	const char ini[] = "[wifi]\r\nmodern_wifi = 1\r\ntunneling = 1\r\nremote_input = 0\r\n"; const u32 enabled = dswParseOptions(ini, sizeof(ini) - 1); EXPECT(enabled == (DSW_OPT_MODERN_WIFI | DSW_OPT_TUNNELING));

	clean(); core(DS_WIFI_BUFFERED_LOCATION, 0xC000); module(f); setOptions(enabled);                       // Our case: everything from the SD card.
	EXPECT(findDsWifi() == 0x30000); EXPECT(isIntact((const DswHeader*)DS_WIFI_LOCATION, DS_WIFI_LOCATION)); EXPECT(dswModuleReady(slot, DS_WIFI_LOCATION, 0)); EXPECT(*other == 0);
	for(u32 i = 0; i < DS_WIFI_BUFFERED_SIZE / 4; i++) if(buffer[i]) { EXPECT(!"clean buffer"); break; }
	for(u32 a = DS_WIFI_LOCATION + 0xC000; a < DS_WIFI_LOCATION + 0x30000; a += 4) if(*(u32*)a) { EXPECT(!"clean variables"); break; }

	((u32*)DS_WIFI_LOCATION)[100] ^= 1; core(DS_WIFI_BUFFERED_LOCATION, 0xC000); module(f); setOptions(enabled); // Second start: the one in memory has already been used.
	EXPECT(findDsWifi() == 0x30000); EXPECT(isIntact((const DswHeader*)DS_WIFI_LOCATION, DS_WIFI_LOCATION));

	clean(); core(DS_WIFI_LOCATION, 0xA000); module(f); setOptions(enabled);                                // With the modified Luma3DS.
	EXPECT(findDsWifi() == 0x30000); EXPECT(((const DslInfo*)((const DswHeader*)DS_WIFI_LOCATION + 1))->coreSize == 0xA000); EXPECT(dswModuleReady(slot, DS_WIFI_LOCATION, 0));

	clean(); core(DS_WIFI_BUFFERED_LOCATION, 0xC000); module(f); setOptions(0); EXPECT(findDsWifi() == 0);  // Off: nothing in its place.
	EXPECT(!isIntact((const DswHeader*)DS_WIFI_LOCATION, DS_WIFI_LOCATION));
	clean(); core(DS_WIFI_BUFFERED_LOCATION, 0xC000); ((u32*)DS_WIFI_BUFFERED_LOCATION)[99]++; setOptions(enabled); EXPECT(findDsWifi() == 0); // Damaged file.
	clean(); core(DS_WIFI_BUFFERED_LOCATION, 0xC000); module(f); ((u32*)DS_WIFI_BUFFERED_MODULE(0))[50]++; setOptions(enabled); EXPECT(findDsWifi() == 0x30000); EXPECT(slot->magic == 0);
	puts(failed ? "loader: something is wrong" : "loader: all good"); return failed;
}
