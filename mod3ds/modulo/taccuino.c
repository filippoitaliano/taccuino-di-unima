// SPDX-License-Identifier: GPL-3.0-or-later
// Taccuino di Unima, lato 3DS: gira sull'ARM7 accanto a Pokemon Bianco o Nero e racconta la partita al taccuino:
// di norma al sito, con una linea cifrata (linea.h); al computer di casa, via UDP, se li' e' acceso il ponte.
// E' un modulo di gen4-modern-wifi (https://github.com/jsillick/gen4-modern-wifi, ds_wifi_module.h), che mette la rete.
// Legge soltanto: non scrive mai nella memoria del gioco ne' nel salvataggio.
#include <stdint.h>
#include "terzi/ds_wifi_module.h"
#include "linea.h"

#define PORTA       52533u      // Sopra 49152 il nucleo consegna anche i messaggi a tutta la rete.
#define FIRMA       0x314E5554u // "TUN1"
#define CARICO      896u        // Byte di dati per pacchetto.
#define ANNUNCIO_MS 2000u       // Ogni quanto si cerca il ponte.
#define ANNUNCIO_PIANO_MS 10000u // E quando la partita arriva gia' al sito.
#define SILENZIO_MS 12000u      // Dopo quanto lo si considera sparito.
#define PASSO_MS    40u         // Al massimo un pacchetto ogni tanto: il gioco viene prima.
#define RIPASSO_MS  20000u      // Ogni pezzo si rimanda comunque, se un pacchetto si perde.
#define VIVA_MS     250u
#define BATTITO_MS  3000u

enum { CIAO = 1, PEZZO = 2, VIVA = 3, ECCOMI = 0x81 };

typedef struct { uint32_t firma; uint8_t tipo, stato; uint16_t seq; uint32_t gioco, a, b; } Testa; // 20 byte
typedef struct { uint16_t specie, max, ps, strumento; uint32_t altro; uint32_t liv; } InCampo;      // 16 byte
typedef struct { uint8_t quanti, illusione, vuoto[2]; InCampo p[3]; } Lato;
typedef struct { uint16_t mappa; uint8_t doppia, vuoto; Lato lati[4]; uint8_t orologio[8]; uint32_t mezzi; } Viva; // orologio: com'era all'avvio; mezzi: i mezzi minuti passati da allora

// Le parti del salvataggio che servono. Le stesse di src/lib/gen5.ts, in fette da CARICO.
typedef struct { uint32_t ini, lun; } Fetta;
static const Fetta FETTE[] = {
	{0x18400, CARICO}, {0x18400 + CARICO, CARICO}, {0x18400 + CARICO * 2, 0x9C0 - CARICO * 2},
	{0x19400, 0x68}, {0x18E00, CARICO}, {0x18E00 + CARICO, 0x534 - CARICO}, {0x19500, 0x9C}, {0x21200, 0xEC},
	{0x20100, CARICO}, {0x20100 + CARICO, 0x3EC - CARICO}, {0x21600, CARICO}, {0x21600 + CARICO, 0x4D4 - CARICO},
};
#define N_FETTE (sizeof(FETTE) / sizeof(FETTE[0]))
// Pezzi grossi o che cambiano di rado: si guardano a turno con gli altri, una fetta a testa, e si ripetono con calma.
#define BOX_LUN  0x18400u
#define N_BOX    ((BOX_LUN + CARICO - 1) / CARICO)
#define N_LENTE  (N_BOX + 2)
#define N_TUTTE  (N_FETTE + N_LENTE)
#define RIPASSO_LENTO_MS 120000u
static Fetta fetta(uint32_t i)
{
	if(i < N_FETTE) return FETTE[i];
	i -= N_FETTE;
	if(i == 0) return (Fetta){0x1D900, 0x5C};              // Quando e' cominciata l'avventura.
	if(i == 1) return (Fetta){0x20E00, 0x1CC};             // La Pensione.
	const uint32_t a = (i - 2) * CARICO;                   // I Box.
	return (Fetta){a, BOX_LUN - a < CARICO ? BOX_LUN - a : CARICO};
}

// Dove sta il salvataggio nella memoria: dipende dalla lingua. Se non e' qui lo si cerca.
typedef struct { char lingua; uint32_t bianco, nero; } Casa;
static const Casa CASE[] = {
	{'I', 0x0221BACC, 0x0221BAAC}, {'O', 0x0221BBCC, 0x0221BBAC}, {'D', 0x0221BB0C, 0x0221BAEC}, {'F', 0x0221BB4C, 0x0221BB2C},
	{'S', 0x0221BB6C, 0x0221BB6C}, {'J', 0x0221BA2C, 0x0221BA0C}, {'K', 0x0221C2AC, 0x0221C2AC},
};
#define CERCA_DA 0x0221A000u
#define CERCA_A  0x0221E000u
#define PERSONA  0x19400u
// Lontananze dal salvataggio. Mappa e lotta: in ogni lingua gli indirizzi noti prima e dopo si spostano tutti insieme al salvataggio.
// DOPPIA e' sicura solo in inglese: li' vicino lo spostamento cambia di qualche byte. Decide il taccuino se fidarsi.
#define MAPPA    0x33D60u
#define LOTTA    0x4DC8Cu
#define DOPPIA   0x8A74Cu
#define INTORNO  0x200u         // Se la lotta non e' al suo posto, la si cerca fin qui, prima e dopo.
#define RAM_DA   0x02000000u
#define RAM_A    0x02400000u

extern char __run_start__[], __run_end__[]; // Da linker_module.ld.

static DswShared *g_dsw;
static const DswServices *g_s;
static uint32_t g_gioco, g_base, g_cerca, g_attesa;       // g_attesa: prossima verifica della base.
static uint32_t g_orologio, g_avvio;                      // Dove l'SDK tiene data e ora dell'accensione, e quando siamo partiti.
static uint8_t g_ponte[4];
enum { NESSUNO, CASA, SULSITO };
static uint32_t g_via, g_saluto;                          // Dove va la partita, e se dobbiamo ancora presentarci.
static uint32_t g_haPonte, g_sentito, g_annuncio, g_ultimo, g_giro, g_giroLento, g_turno;
static uint32_t g_somme[N_TUTTE], g_quando[N_TUTTE];
static uint32_t g_sommaViva, g_quandoViva, g_provaViva;
static uint32_t g_scarto, g_passo;                        // Di quanto la lotta e' lontana dal suo posto, e a che punto e' la ricerca.
static uint16_t g_seq;
static uint32_t g_pacco[(sizeof(Testa) + CARICO) / 4];    // Allineato: si copia a parole.

static uint8_t  b8(uint32_t a)  { return *(const volatile uint8_t*)(uintptr_t)a; }
static uint16_t b16(uint32_t a) { return *(const volatile uint16_t*)(uintptr_t)a; }
static uint32_t b32(uint32_t a) { return *(const volatile uint32_t*)(uintptr_t)a; }
static int inRam(uint32_t a, uint32_t lun) { return a >= RAM_DA && a < RAM_A && a + lun <= RAM_A && a % 4 == 0; }

static uint32_t sommaDi(const uint32_t *p, uint32_t parole)
{
	uint32_t s = 0x811C9DC5u;
	while(parole-- > 0) s = (s<<5 | s>>27) ^ *p++, s += 0x9E3779B9u;
	return s;
}

static uint32_t leggiGioco(void)
{
	static const uint32_t posti[3] = {0x02FFFE0C, 0x027FFE0C, 0x023FFE0C}; // L'intestazione, secondo l'SDK del gioco.
	for(uint32_t i = 0; i < 3; i++)
	{
		const uint32_t c = b32(posti[i]);
		if((c & 0xFFFFFFu) != 0x415249u && (c & 0xFFFFFFu) != 0x425249u) continue; // "IRA" Bianco, "IRB" Nero.
		g_orologio = posti[i] - 0x24;
		return c;
	}
	return 0;
}

// C'e' una partita aperta con il salvataggio che comincia da base?
static int partitaIn(uint32_t base)
{
	if(!inRam(base, 0x24000)) return 0;
	const uint32_t p = base + PERSONA;
	const uint8_t versione = ((g_gioco>>16 & 0xFF) == 'A' ? 20 : 21);
	if(b8(p + 0x1F) != versione) return 0;
	const uint8_t lingua = b8(p + 0x1E);
	if(lingua < 1 || lingua > 8 || lingua == 6) return 0;
	if(b16(p + 0x24) > 999 || b8(p + 0x26) > 59 || b8(p + 0x27) > 59) return 0;
	const uint16_t c = b16(p + 4);                         // Il nome: qualcosa, poi la fine entro 8 lettere.
	if(c == 0 || c == 0xFFFF) return 0;
	uint32_t i = 1;
	while(i < 8 && b16(p + 4 + i * 2) != 0xFFFF) i++;
	if(i == 8 || b32(p + 0x14) == 0) return 0;
	return b32(base + 0x18E04) <= 6;                       // Pokemon in squadra.
}

static void trovaBase(uint32_t ora)
{
	if(g_base != 0)
	{
		if((int32_t)(ora - g_attesa) < 0) return;
		g_attesa = ora + 1000;
		if(partitaIn(g_base)) return;
		g_base = 0;                                    // Tornato al titolo, per esempio.
	}
	if(g_cerca == 0)
	{
		if((int32_t)(ora - g_attesa) < 0) return;
		for(uint32_t i = 0; i < sizeof(CASE) / sizeof(CASE[0]); i++)
		{
			if((uint8_t)CASE[i].lingua != g_gioco>>24) continue;
			const uint32_t c = ((g_gioco>>16 & 0xFF) == 'A' ? CASE[i].bianco : CASE[i].nero);
			if(partitaIn(c)) g_base = c;
		}
		g_cerca = CERCA_DA;
	}
	for(uint32_t i = 0; i < 64 && g_base == 0 && g_cerca < CERCA_A; i++, g_cerca += 4)
		if(partitaIn(g_cerca)) g_base = g_cerca;
	if(g_base != 0 || g_cerca >= CERCA_A)
	{
		g_cerca = 0;
		g_attesa = ora + 1000;
		g_provaViva = ora - VIVA_MS;                   // Lo stato e' cambiato, forse: dirlo subito.
	}
}

static void rimandaTutto(void)
{
	for(uint32_t i = 0; i < N_TUTTE; i++) g_quando[i] = 0;
	g_quandoViva = 0;
}

static const uint8_t *meta(void) { return g_via == CASA ? g_ponte : 0; }

// dove: un indirizzo della rete di casa, o 0 per il sito.
static uint32_t manda(const uint8_t *dove, uint8_t tipo, uint32_t a, uint32_t lun)
{
	Testa *const t = (Testa*)g_pacco;
	t->firma = FIRMA;
	t->tipo  = tipo;
	t->stato = (g_base != 0);
	t->seq   = g_seq;
	t->gioco = g_gioco;
	t->a     = a;
	t->b     = 0;
	if(!(dove != 0 ? g_s->udpSend(dove, PORTA, g_pacco, sizeof(Testa) + lun) : lineaManda(g_pacco, sizeof(Testa) + lun))) return 0;
	g_seq++;
	return 1;
}

// Copia in c la creatura in p, se lo e' davvero.
static int creatura(uint32_t p, InCampo *c)
{
	if(!inRam(p, 0x40) || !inRam(b32(p), 0xDC)) return 0;
	const uint32_t *const da = (const uint32_t*)(uintptr_t)(p + 0x0C);
	for(uint32_t k = 0; k < 4; k++) ((uint32_t*)c)[k] = da[k];
	return c->specie != 0 && c->specie <= 649 && c->max != 0 && c->max <= 999 && c->ps <= c->max && (c->liv & 0xFF) != 0 && (c->liv & 0xFF) <= 100;
}

// Una lotta ha qualcuno davanti da tutte e due le parti.
static int lottaIn(uint32_t a)
{
	InCampo c;
	return creatura(b32(a), &c) && creatura(b32(a + 0x1C), &c);
}

// Il posto previsto vince sempre. Se li' non c'e' niente si guarda intorno, poco per volta.
static void trovaLotta(void)
{
	const uint32_t casa = g_base + LOTTA;
	if(lottaIn(casa)) { g_scarto = 0; return; }
	if(g_scarto != 0 && lottaIn(casa + g_scarto)) return;
	g_scarto = 0;
	for(uint32_t i = 0; i < 16; i++)
	{
		const uint32_t s = g_passo * 4 - INTORNO;
		g_passo = (g_passo + 1) % (INTORNO / 2);
		if(!lottaIn(casa + s)) continue;
		g_scarto = s;
		return;
	}
}

// Le tre creature davanti di ogni lato della lotta, se la memoria e' quella di una lotta vera.
static void leggiLotta(Viva *v)
{
	trovaLotta();
	for(uint32_t l = 0; l < 4; l++)
	{
		const uint32_t lato = g_base + LOTTA + g_scarto + l * 0x1C;
		Lato *const x = &v->lati[l];
		for(uint32_t i = 0; i < 3; i++)
		{
			const uint32_t p = b32(lato + i * 4);
			if(!creatura(p, &x->p[i])) break;
			if(b32(p + 4) != 0) x->illusione |= 1u<<i;
			x->quanti++;
		}
	}
	v->doppia = b8(g_base + DOPPIA);
}

static int mandaViva(uint32_t ora)
{
	if(ora - g_provaViva < VIVA_MS) return 0;
	g_provaViva = ora;
	uint32_t *const dati = g_pacco + sizeof(Testa) / 4;
	for(uint32_t i = 0; i < sizeof(Viva) / 4; i++) dati[i] = 0;
	if(g_base != 0)
	{
		Viva *const v = (Viva*)dati;
		v->mappa = b16(g_base + MAPPA);
		for(uint32_t i = 0; i < 2; i++) ((uint32_t*)v->orologio)[i] = b32(g_orologio + i * 4);
		v->mezzi = (ora - g_avvio) / 30000u;
		leggiLotta(v);
	}
	const uint32_t s = sommaDi(dati, sizeof(Viva) / 4) + (g_base != 0);
	if(s == g_sommaViva && g_quandoViva != 0 && ora - g_quandoViva < BATTITO_MS) return 0;
	if(!manda(meta(), VIVA, 0, sizeof(Viva))) return 1;
	g_sommaViva = s;
	g_quandoViva = ora | 1;
	return 1;
}

// Una fetta per volta: la copia, e se e' cambiata la spedisce.
static void mandaFetta(uint32_t ora)
{
	uint32_t i;
	g_turno ^= 1;
	if(g_turno) { i = g_giro; g_giro = (g_giro + 1) % N_FETTE; }
	else { i = N_FETTE + g_giroLento; g_giroLento = (g_giroLento + 1) % N_LENTE; }
	const Fetta f = fetta(i);
	const uint32_t parole = f.lun / 4;
	const uint32_t *const da = (const uint32_t*)(uintptr_t)(g_base + f.ini);
	uint32_t *const in = g_pacco + sizeof(Testa) / 4;
	memcpy(in, da, f.lun);
	const uint32_t s = sommaDi(in, parole);
	// Verso il sito niente si perde per strada, quindi niente ripassi.
	if(s == g_somme[i] && g_quando[i] != 0 && (g_via == SULSITO || ora - g_quando[i] < (i < N_FETTE ? RIPASSO_MS : RIPASSO_LENTO_MS))) return;
	if(!manda(meta(), PEZZO, f.ini, f.lun)) return;
	g_somme[i]  = s;
	g_quando[i] = ora | 1;
	g_ultimo    = ora;
}

static int eccomi(const uint8_t *dati, uint32_t lun) { return lun >= 20 && dati[0] == 'T' && dati[1] == 'U' && dati[2] == 'N' && dati[3] == '1' && dati[4] == ECCOMI; }

static void dalSito(const uint8_t *dati, uint32_t lun)
{
	if(eccomi(dati, lun) && (dati[5] & 1)) rimandaTutto();
}

static void sentito(const uint8_t da[4], const uint8_t *dati, uint32_t lun)
{
	if(!eccomi(dati, lun)) return;
	uint32_t altro = !g_haPonte;
	for(uint32_t i = 0; i < 4; i++)
	{
		if(g_ponte[i] != da[i]) altro = 1;
		g_ponte[i] = da[i];
	}
	g_haPonte = 1;
	g_sentito = g_s->getMs();
	if(altro || (dati[5] & 1)) rimandaTutto();             // Bit 0: il ponte ha appena aperto, vuole tutto.
}

static void init(DswShared *shared, const DswServices *services)
{
	g_dsw = shared;
	g_s = services;
	g_gioco = leggiGioco();
	if(g_gioco == 0) return;                               // Un altro gioco: non facciamo niente.
	g_avvio = services->getMs();
	g_attesa = g_avvio;                                    // L'orologio non parte per forza da zero.
	g_annuncio = g_attesa - ANNUNCIO_MS;                   // Il primo annuncio, subito.
	services->udpListen(PORTA, sentito);
	lineaApri(services, shared->random, dalSito);
	shared->reserved = 0x5455;                             // "UT": chi ospita il nucleo riprova da solo, vedi la patch.
	shared->localWanted = 1;                               // Tiene accesa la rete.
}

static void run(void)
{
	if(g_gioco == 0) return;
	g_dsw->localWanted = 1;
	if(g_s->getIp() == 0) return;
	const uint32_t ora = g_s->getMs();
	trovaBase(ora);
	if(g_haPonte && ora - g_sentito > SILENZIO_MS) g_haPonte = 0;
	lineaGira(!g_haPonte);                                 // Chi accende il ponte in casa vuole la partita li'.
	const uint32_t via = (g_haPonte ? CASA : lineaPronta() ? SULSITO : NESSUNO);
	if(via != g_via) { g_via = via; g_saluto = 1; rimandaTutto(); }
	if(!g_haPonte)
	{
		static const uint8_t tutti[4] = {255, 255, 255, 255};
		if(ora - g_annuncio >= (via == SULSITO ? ANNUNCIO_PIANO_MS : ANNUNCIO_MS) && manda(tutti, CIAO, 0, 0)) g_annuncio = ora;
	}
	if(via == NESSUNO || (via == SULSITO && !lineaLibera())) return;
	if(via == SULSITO && g_saluto) { if(manda(0, CIAO, 0, 0)) g_saluto = 0; return; }
	if(ora - g_ultimo < PASSO_MS || mandaViva(ora)) return;
	if(g_base != 0) mandaFetta(ora);
}

#ifdef __arm__
__attribute__((section(".header"), used))
#endif
const DswModule g_module =
{
	.magic     = DSW_MODULE_MAGIC,
	.option    = DSW_OPT_TUNNELING, // Il posto 0, quello del tunnel: la partita locale con altri DS resta spenta.
#ifdef __arm__
	.startAddr = (uint32_t)__run_start__,
	.endAddr   = (uint32_t)__run_end__,
#endif
	.init      = init,
	.run       = run,
};
