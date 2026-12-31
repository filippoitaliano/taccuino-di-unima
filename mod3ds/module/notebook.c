// SPDX-License-Identifier: GPL-3.0-or-later
// Unova Notebook, 3DS side: runs on the ARM7 next to Pokemon White or Black and tells the notebook about the game:
// normally the website, over an encrypted line (line.h); or a computer at home, over UDP, if the bridge is running there.
// It is a module for gen4-modern-wifi (https://github.com/jsillick/gen4-modern-wifi, ds_wifi_module.h), which provides the network.
// Read-only: it never writes to the game's memory or to the save.
#include <stdint.h>
#include "vendor/ds_wifi_module.h"
#include "line.h"

#define PORT             52533u      // Above 49152 the core also delivers messages sent to the whole network.
#define SIGNATURE        0x314E5554u // "TUN1"
#define PAYLOAD          896u        // Data bytes per packet.
#define ANNOUNCE_MS      2000u       // How often to look for the bridge.
#define ANNOUNCE_SLOW_MS 10000u      // And when the game already reaches the website.
#define SILENCE_MS       12000u      // After how long it counts as gone.
#define STEP_MS          40u         // At most one packet every so often: the game comes first.
#define REPEAT_MS        20000u      // Every piece is sent again anyway, in case a packet gets lost.
#define LIVE_MS          250u
#define HEARTBEAT_MS     3000u

enum { HELLO = 1, PIECE = 2, LIVE = 3, HERE_I_AM = 0x81 };

typedef struct { uint32_t signature; uint8_t type, state; uint16_t seq; uint32_t game, a, b; } Header; // 20 bytes
typedef struct { uint16_t species, max, hp, item; uint32_t other; uint32_t level; } OnField;      // 16 bytes
typedef struct { uint8_t count, illusion, empty[2]; OnField p[3]; } Side;
typedef struct { uint16_t map; uint8_t isDouble, empty; Side sides[4]; uint8_t clock[8]; uint32_t halves; } Live; // clock: as it was at power-on; halves: the half minutes gone by since then

// The parts of the save we need. The same as in src/lib/gen5.ts, in slices of PAYLOAD.
typedef struct { uint32_t start, len; } Slice;
static const Slice SLICES[] = {
	{0x18400, PAYLOAD}, {0x18400 + PAYLOAD, PAYLOAD}, {0x18400 + PAYLOAD * 2, 0x9C0 - PAYLOAD * 2},
	{0x19400, 0x68}, {0x18E00, PAYLOAD}, {0x18E00 + PAYLOAD, 0x534 - PAYLOAD}, {0x19500, 0x9C}, {0x21200, 0xEC},
	{0x20100, PAYLOAD}, {0x20100 + PAYLOAD, 0x3EC - PAYLOAD}, {0x21600, PAYLOAD}, {0x21600 + PAYLOAD, 0x4D4 - PAYLOAD},
};
#define N_SLICES (sizeof(SLICES) / sizeof(SLICES[0]))
// Large pieces, or ones that rarely change: looked at in turn with the others, one slice each, and repeated at leisure.
#define BOX_LEN  0x18400u
#define N_BOX    ((BOX_LEN + PAYLOAD - 1) / PAYLOAD)
#define N_SLOW  (N_BOX + 2)
#define N_ALL  (N_SLICES + N_SLOW)
#define REPEAT_SLOW_MS 120000u
static Slice slice(uint32_t i)
{
	if(i < N_SLICES) return SLICES[i];
	i -= N_SLICES;
	if(i == 0) return (Slice){0x1D900, 0x5C};              // When the adventure began.
	if(i == 1) return (Slice){0x20E00, 0x1CC};             // The Day Care.
	const uint32_t a = (i - 2) * PAYLOAD;                   // The Boxes.
	return (Slice){a, BOX_LEN - a < PAYLOAD ? BOX_LEN - a : PAYLOAD};
}

// Where the save sits in memory: it depends on the language. If it isn't here, we search for it.
typedef struct { char language; uint32_t white, black; } Home;
static const Home HOMES[] = {
	{'I', 0x0221BACC, 0x0221BAAC}, {'O', 0x0221BBCC, 0x0221BBAC}, {'D', 0x0221BB0C, 0x0221BAEC}, {'F', 0x0221BB4C, 0x0221BB2C},
	{'S', 0x0221BB6C, 0x0221BB6C}, {'J', 0x0221BA2C, 0x0221BA0C}, {'K', 0x0221C2AC, 0x0221C2AC},
};
#define SEARCH_FROM 0x0221A000u
#define SEARCH_TO   0x0221E000u
#define TRAINER     0x19400u
// Distances from the save. Map and battle: in every language the known addresses before and after move together with the save.
// DOUBLE is only certain in English: near it the shift differs by a few bytes. The notebook decides whether to trust it.
#define MAP      0x33D60u
#define BATTLE   0x4DC8Cu
#define DOUBLE   0x8A74Cu
#define NEARBY   0x200u // If the battle isn't in its place, look for it this far, before and after.
#define RAM_FROM 0x02000000u
#define RAM_TO   0x02400000u

extern char __run_start__[], __run_end__[]; // From linker_module.ld.

static DswShared *g_dsw;
static const DswServices *g_s;
static uint32_t g_game, g_base, g_search, g_wait;       // g_wait: next check of the base.
static uint32_t g_clock, g_started;                      // Where the SDK keeps the date and time of power-on, and when we started.
static uint8_t g_bridge[4];
enum { NOWHERE, HOME, WEBSITE };
static uint32_t g_route, g_greet;                          // Where the game is going, and whether we still have to introduce ourselves.
static uint32_t g_hasBridge, g_heard, g_announced, g_last, g_round, g_slowRound, g_turn;
static uint32_t g_sums[N_ALL], g_when[N_ALL];
static uint32_t g_liveSum, g_liveWhen, g_liveTry;
static uint32_t g_offset, g_step;                        // How far the battle is from its place, and how far the search has got.
static uint16_t g_seq;
static uint32_t g_packet[(sizeof(Header) + PAYLOAD) / 4];    // Aligned: it is copied in words.

static uint8_t  b8(uint32_t a)  { return *(const volatile uint8_t*)(uintptr_t)a; }
static uint16_t b16(uint32_t a) { return *(const volatile uint16_t*)(uintptr_t)a; }
static uint32_t b32(uint32_t a) { return *(const volatile uint32_t*)(uintptr_t)a; }
static int inRam(uint32_t a, uint32_t len) { return a >= RAM_FROM && a < RAM_TO && a + len <= RAM_TO && a % 4 == 0; }

static uint32_t hashOf(const uint32_t *p, uint32_t words)
{
	uint32_t s = 0x811C9DC5u;
	while(words-- > 0) s = (s<<5 | s>>27) ^ *p++, s += 0x9E3779B9u;
	return s;
}

static uint32_t readGame(void)
{
	static const uint32_t places[3] = {0x02FFFE0C, 0x027FFE0C, 0x023FFE0C}; // The header, according to the game's SDK.
	for(uint32_t i = 0; i < 3; i++)
	{
		const uint32_t c = b32(places[i]);
		if((c & 0xFFFFFFu) != 0x415249u && (c & 0xFFFFFFu) != 0x425249u) continue; // "IRA" White, "IRB" Black.
		g_clock = places[i] - 0x24;
		return c;
	}
	return 0;
}

// Is there an open game whose save starts at base?
static int gameAt(uint32_t base)
{
	if(!inRam(base, 0x24000)) return 0;
	const uint32_t p = base + TRAINER;
	const uint8_t version = ((g_game>>16 & 0xFF) == 'A' ? 20 : 21);
	if(b8(p + 0x1F) != version) return 0;
	const uint8_t language = b8(p + 0x1E);
	if(language < 1 || language > 8 || language == 6) return 0;
	if(b16(p + 0x24) > 999 || b8(p + 0x26) > 59 || b8(p + 0x27) > 59) return 0;
	const uint16_t c = b16(p + 4);                         // The name: something, then its end within 8 letters.
	if(c == 0 || c == 0xFFFF) return 0;
	uint32_t i = 1;
	while(i < 8 && b16(p + 4 + i * 2) != 0xFFFF) i++;
	if(i == 8 || b32(p + 0x14) == 0) return 0;
	return b32(base + 0x18E04) <= 6;                       // Pokemon in the party.
}

static void findBase(uint32_t now)
{
	if(g_base != 0)
	{
		if((int32_t)(now - g_wait) < 0) return;
		g_wait = now + 1000;
		if(gameAt(g_base)) return;
		g_base = 0;                                    // Back to the title screen, for example.
	}
	if(g_search == 0)
	{
		if((int32_t)(now - g_wait) < 0) return;
		for(uint32_t i = 0; i < sizeof(HOMES) / sizeof(HOMES[0]); i++)
		{
			if((uint8_t)HOMES[i].language != g_game>>24) continue;
			const uint32_t c = ((g_game>>16 & 0xFF) == 'A' ? HOMES[i].white : HOMES[i].black);
			if(gameAt(c)) g_base = c;
		}
		g_search = SEARCH_FROM;
	}
	for(uint32_t i = 0; i < 64 && g_base == 0 && g_search < SEARCH_TO; i++, g_search += 4)
		if(gameAt(g_search)) g_base = g_search;
	if(g_base != 0 || g_search >= SEARCH_TO)
	{
		g_search = 0;
		g_wait = now + 1000;
		g_liveTry = now - LIVE_MS;                   // The state may have changed: say so right away.
	}
}

static void resendAll(void)
{
	for(uint32_t i = 0; i < N_ALL; i++) g_when[i] = 0;
	g_liveWhen = 0;
}

static const uint8_t *target(void) { return g_route == HOME ? g_bridge : 0; }

// dest: an address on the home network, or 0 for the website.
static uint32_t sendPacket(const uint8_t *dest, uint8_t type, uint32_t a, uint32_t len)
{
	Header *const t = (Header*)g_packet;
	t->signature = SIGNATURE;
	t->type  = type;
	t->state = (g_base != 0);
	t->seq   = g_seq;
	t->game = g_game;
	t->a     = a;
	t->b     = 0;
	if(!(dest != 0 ? g_s->udpSend(dest, PORT, g_packet, sizeof(Header) + len) : lineSend(g_packet, sizeof(Header) + len))) return 0;
	g_seq++;
	return 1;
}

// Copies the creature at p into c, if it really is one.
static int creature(uint32_t p, OnField *c)
{
	if(!inRam(p, 0x40) || !inRam(b32(p), 0xDC)) return 0;
	const uint32_t *const from = (const uint32_t*)(uintptr_t)(p + 0x0C);
	for(uint32_t k = 0; k < 4; k++) ((uint32_t*)c)[k] = from[k];
	return c->species != 0 && c->species <= 649 && c->max != 0 && c->max <= 999 && c->hp <= c->max && (c->level & 0xFF) != 0 && (c->level & 0xFF) <= 100;
}

// A battle has someone in front on both sides.
static int battleAt(uint32_t a)
{
	OnField c;
	return creature(b32(a), &c) && creature(b32(a + 0x1C), &c);
}

// The expected place always wins. If nothing is there, look around, a little at a time.
static void findBattle(void)
{
	const uint32_t home = g_base + BATTLE;
	if(battleAt(home)) { g_offset = 0; return; }
	if(g_offset != 0 && battleAt(home + g_offset)) return;
	g_offset = 0;
	for(uint32_t i = 0; i < 16; i++)
	{
		const uint32_t s = g_step * 4 - NEARBY;
		g_step = (g_step + 1) % (NEARBY / 2);
		if(!battleAt(home + s)) continue;
		g_offset = s;
		return;
	}
}

// The three creatures in front on each side of the battle, if this memory really is a battle.
static void readBattle(Live *v)
{
	findBattle();
	for(uint32_t l = 0; l < 4; l++)
	{
		const uint32_t side = g_base + BATTLE + g_offset + l * 0x1C;
		Side *const x = &v->sides[l];
		for(uint32_t i = 0; i < 3; i++)
		{
			const uint32_t p = b32(side + i * 4);
			if(!creature(p, &x->p[i])) break;
			if(b32(p + 4) != 0) x->illusion |= 1u<<i;
			x->count++;
		}
	}
	v->isDouble = b8(g_base + DOUBLE);
}

static int sendLive(uint32_t now)
{
	if(now - g_liveTry < LIVE_MS) return 0;
	g_liveTry = now;
	uint32_t *const data = g_packet + sizeof(Header) / 4;
	for(uint32_t i = 0; i < sizeof(Live) / 4; i++) data[i] = 0;
	if(g_base != 0)
	{
		Live *const v = (Live*)data;
		v->map = b16(g_base + MAP);
		for(uint32_t i = 0; i < 2; i++) ((uint32_t*)v->clock)[i] = b32(g_clock + i * 4);
		v->halves = (now - g_started) / 30000u;
		readBattle(v);
	}
	const uint32_t s = hashOf(data, sizeof(Live) / 4) + (g_base != 0);
	if(s == g_liveSum && g_liveWhen != 0 && now - g_liveWhen < HEARTBEAT_MS) return 0;
	if(!sendPacket(target(), LIVE, 0, sizeof(Live))) return 1;
	g_liveSum = s;
	g_liveWhen = now | 1;
	return 1;
}

// One slice at a time: copy it, and send it if it changed.
static void sendSlice(uint32_t now)
{
	uint32_t i;
	g_turn ^= 1;
	if(g_turn) { i = g_round; g_round = (g_round + 1) % N_SLICES; }
	else { i = N_SLICES + g_slowRound; g_slowRound = (g_slowRound + 1) % N_SLOW; }
	const Slice f = slice(i);
	const uint32_t words = f.len / 4;
	const uint32_t *const from = (const uint32_t*)(uintptr_t)(g_base + f.start);
	uint32_t *const in = g_packet + sizeof(Header) / 4;
	memcpy(in, from, f.len);
	const uint32_t s = hashOf(in, words);
	// Nothing gets lost on the way to the website, so no repeats.
	if(s == g_sums[i] && g_when[i] != 0 && (g_route == WEBSITE || now - g_when[i] < (i < N_SLICES ? REPEAT_MS : REPEAT_SLOW_MS))) return;
	if(!sendPacket(target(), PIECE, f.start, f.len)) return;
	g_sums[i]  = s;
	g_when[i] = now | 1;
	g_last    = now;
}

static int isHereIAm(const uint8_t *data, uint32_t len) { return len >= 20 && data[0] == 'T' && data[1] == 'U' && data[2] == 'N' && data[3] == '1' && data[4] == HERE_I_AM; }

static void fromSite(const uint8_t *data, uint32_t len)
{
	if(isHereIAm(data, len) && (data[5] & 1)) resendAll();
}

static void heard(const uint8_t from[4], const uint8_t *data, uint32_t len)
{
	if(!isHereIAm(data, len)) return;
	uint32_t other = !g_hasBridge;
	for(uint32_t i = 0; i < 4; i++)
	{
		if(g_bridge[i] != from[i]) other = 1;
		g_bridge[i] = from[i];
	}
	g_hasBridge = 1;
	g_heard = g_s->getMs();
	if(other || (data[5] & 1)) resendAll();             // Bit 0: the bridge has just opened and wants everything.
}

static void init(DswShared *shared, const DswServices *services)
{
	g_dsw = shared;
	g_s = services;
	g_game = readGame();
	if(g_game == 0) return;                               // Another game: do nothing.
	g_started = services->getMs();
	g_wait = g_started;                                    // The clock doesn't necessarily start from zero.
	g_announced = g_wait - ANNOUNCE_MS;                   // The first announcement, right away.
	services->udpListen(PORT, heard);
	lineOpen(services, shared->random, fromSite);
	shared->reserved = 0x5455;                             // "UT": the core's host tries again by itself, see the patch.
	shared->localWanted = 1;                               // Keeps the network on.
}

static void run(void)
{
	if(g_game == 0) return;
	g_dsw->localWanted = 1;
	if(g_s->getIp() == 0) return;
	const uint32_t now = g_s->getMs();
	findBase(now);
	if(g_hasBridge && now - g_heard > SILENCE_MS) g_hasBridge = 0;
	lineRun(!g_hasBridge);                                 // Whoever runs the bridge at home wants the game there.
	const uint32_t route = (g_hasBridge ? HOME : lineReady() ? WEBSITE : NOWHERE);
	if(route != g_route) { g_route = route; g_greet = 1; resendAll(); }
	if(!g_hasBridge)
	{
		static const uint8_t everyone[4] = {255, 255, 255, 255};
		if(now - g_announced >= (route == WEBSITE ? ANNOUNCE_SLOW_MS : ANNOUNCE_MS) && sendPacket(everyone, HELLO, 0, 0)) g_announced = now;
	}
	if(route == NOWHERE || (route == WEBSITE && !lineFree())) return;
	if(route == WEBSITE && g_greet) { if(sendPacket(0, HELLO, 0, 0)) g_greet = 0; return; }
	if(now - g_last < STEP_MS || sendLive(now)) return;
	if(g_base != 0) sendSlice(now);
}

#ifdef __arm__
__attribute__((section(".header"), used))
#endif
const DswModule g_module =
{
	.magic     = DSW_MODULE_MAGIC,
	.option    = DSW_OPT_TUNNELING, // Slot 0, the tunnelling one: local play with other DS consoles stays off.
#ifdef __arm__
	.startAddr = (uint32_t)__run_start__,
	.endAddr   = (uint32_t)__run_end__,
#endif
	.init      = init,
	.run       = run,
};
