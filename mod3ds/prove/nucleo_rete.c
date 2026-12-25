// SPDX-License-Identifier: GPL-3.0-or-later
// Prova di quello che patch/nucleo.patch aggiunge alla rete del nucleo Wi-Fi: uscire di casa passando dal router.
// Si compila insieme al nucleo gia' modificato, vedi mod3ds/prove/nucleo.sh.
#include <stdio.h>
#undef NDEBUG
#include "net.c"

static struct { u8 dst[6]; u16 tipo; u8 dati[1500]; u32 lun; } g_usciti[16];
static u32 g_quanti, g_udp, g_ip;
static u8 g_ultimo[1500], g_da[4], g_prot;
static u32 g_lun;
static const u8 IO[6] = {2, 0, 0, 0, 0, 1}, ROUTER[6] = {2, 0, 0, 0, 0, 9}, PC[6] = {2, 0, 0, 0, 0, 20};

static void esce(const u8 dst[6], const u16 tipo, const void *const data, const u32 size)
{
	assert(g_quanti < 16 && size <= NET_MAX_PACKET);
	memcpy(g_usciti[g_quanti].dst, dst, 6);
	memcpy(g_usciti[g_quanti].dati, data, size);
	g_usciti[g_quanti].tipo = tipo;
	g_usciti[g_quanti++].lun = size;
}
static void udp(const u16 port, const u8 srcIp[4], const u16 srcPort, const u8 *const data, const u32 size) { (void)port; (void)srcIp; (void)srcPort; (void)data; (void)size; g_udp++; }
static void ip(const u8 srcIp[4], const u8 protocol, const u8 *const data, const u32 size) { memcpy(g_da, srcIp, 4); g_prot = protocol; memcpy(g_ultimo, data, size); g_lun = size; g_ip++; }

static void entra(const u8 mac[6], const u8 src[4], const u8 dst[4], const u8 prot, const void *const dati, const u32 n)
{
	u8 p[1500] = {0x45};
	Ip *const h = (Ip*)p;
	putBe16(h->size, 20 + n);
	h->ttl = 60;
	h->protocol = prot;
	memcpy(h->src, src, 4);
	memcpy(h->dst, dst, 4);
	putBe16(h->checksum, finishSum(sumBytes(0, h, 20)));
	memcpy(p + 20, dati, n);
	netHandle(mac, ETH_TYPE_IPV4, p, 20 + n);
}
static void rispostaDhcp(const u8 tipo, const bool completa)
{
	static const u8 router[4] = {192, 168, 1, 1}, io[4] = {192, 168, 1, 7}, tutti[4] = {255, 255, 255, 255};
	u8 p[400] = {0};
	Udp *const u = (Udp*)p;
	Dhcp *const d = (Dhcp*)(p + 8);
	d->operation = 2; d->hwType = 1; d->hwSize = 6;
	putBe32(d->id, g_net.dhcpId);
	memcpy(d->yourIp, io, 4);
	memcpy(d->mac, IO, 6);
	putBe32(d->magic, DHCP_MAGIC);
	u8 *o = addOption(d->options, OPT_MESSAGE_TYPE, &tipo, 1);
	o = addOption(o, OPT_SERVER_ID, router, 4);
	if(completa)
	{
		static const u8 altroRouter[4] = {192, 168, 1, 254}, dns[8] = {9, 9, 9, 9, 8, 8, 8, 8};
		o = addOption(o, OPT_ROUTER, altroRouter, 4);
		o = addOption(o, OPT_DNS, dns, 8);
	}
	*o++ = OPT_END;
	const u32 n = o - p;
	putBe16(u->srcPort, 67); putBe16(u->dstPort, 68); putBe16(u->size, n);
	entra(ROUTER, router, tutti, IP_PROTO_UDP, p, n);
}
static void arp(const u8 mac[6], const u8 a[4])
{
	Arp r = {{0, 1}, {8, 0}, 6, 4, {0, ARP_REPLY}, {0}, {0}, {0}, {0}};
	memcpy(r.srcMac, mac, 6); memcpy(r.srcIp, a, 4); memcpy(r.dstMac, IO, 6); memcpy(r.dstIp, g_net.ip, 4);
	netHandle(mac, ETH_TYPE_ARP, (const u8*)&r, sizeof(r));
}
static void collega(const bool completa)
{
	netInit(IO, 1234, esce, udp);
	rispostaDhcp(DHCP_OFFER, completa);
	rispostaDhcp(DHCP_ACK, completa);
	assert(netGetIp() != NULL);
	g_quanti = 0;
}

int main(void)
{
	static const u8 fuori[4] = {216, 24, 57, 4}, router[4] = {192, 168, 1, 254}, primo[4] = {192, 168, 1, 1}, pc[4] = {192, 168, 1, 20}, dns[4] = {9, 9, 9, 9}, altro[4] = {192, 168, 1, 8};
	netSetIpFunc(ip);
	netInit(IO, 1234, esce, udp);
	g_quanti = 0;
	assert(!netSendIp(fuori, 6, "ciao", 4) && netGetDns() == NULL && g_quanti == 0); // Senza indirizzo non si esce.

	collega(true);
	assert(memcmp(netGetDns(), dns, 4) == 0);
	assert(!netSendIp(fuori, 6, "ciao", 4));                                          // Prima si chiede dov'e' il router.
	assert(g_quanti == 1 && g_usciti[0].tipo == ETH_TYPE_ARP && memcmp(((Arp*)g_usciti[0].dati)->dstIp, router, 4) == 0);
	arp(ROUTER, router);
	g_quanti = 0;
	assert(netSendIp(fuori, 6, "ciao", 4) && g_quanti == 1 && g_usciti[0].tipo == ETH_TYPE_IPV4 && g_usciti[0].lun == 24);
	const Ip *const h = (const Ip*)g_usciti[0].dati;
	assert(memcmp(g_usciti[0].dst, ROUTER, 6) == 0 && memcmp(h->dst, fuori, 4) == 0 && memcmp(h->src, netGetIp(), 4) == 0 && h->protocol == 6 && finishSum(sumBytes(0, h, 20)) == 0 && memcmp(h + 1, "ciao", 4) == 0);
	static u8 grande[NET_MAX_PACKET];
	assert(netSendIp(fuori, 6, grande, 980) && !netSendIp(fuori, 6, grande, 981));

	g_quanti = 0;                                                                     // In casa si va diretti.
	assert(!netSendIp(pc, 17, "x", 1) && memcmp(((Arp*)g_usciti[0].dati)->dstIp, pc, 4) == 0);
	arp(PC, pc);
	assert(netSendIp(pc, 17, "x", 1) && memcmp(g_usciti[g_quanti - 1].dst, PC, 6) == 0);

	entra(ROUTER, fuori, netGetIp(), 6, "risposta", 8);                               // Quello che torna.
	assert(g_ip == 1 && g_prot == 6 && g_lun == 8 && memcmp(g_ultimo, "risposta", 8) == 0 && memcmp(g_da, fuori, 4) == 0);
	entra(ROUTER, fuori, altro, 6, "risposta", 8);                                    // Non era per noi.
	assert(g_ip == 1);
	const u8 daDns[12] = {0, 53, 0xCF, 0x3D, 0, 12, 0, 0, 1, 2, 3, 4}, daPonte[12] = {0xCD, 0x35, 0xCD, 0x35, 0, 12, 0, 0, 1, 2, 3, 4};
	entra(ROUTER, dns, netGetIp(), 17, daDns, 12);
	assert(g_ip == 2 && g_prot == 17 && g_lun == 12 && g_udp == 0);
	entra(PC, pc, netGetIp(), 17, daPonte, 12);                                       // Il ponte di casa arriva come prima.
	assert(g_ip == 2 && g_udp == 1);

	collega(false);                                                                   // Un router di poche parole: vale chi ci ha dato l'indirizzo.
	assert(netGetDns() == NULL && !netSendIp(fuori, 6, "ciao", 4) && memcmp(((Arp*)g_usciti[0].dati)->dstIp, primo, 4) == 0);
	puts("Nucleo: esce di casa dal router giusto, e riceve solo le risposte per lui.");
	return 0;
}
