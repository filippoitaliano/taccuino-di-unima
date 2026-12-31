// SPDX-License-Identifier: GPL-3.0-or-later
// Tests what patch/core.patch adds to the Wi-Fi core's network: leaving home through the router.
// Compiled together with the already patched core, see mod3ds/tests/core.sh.
#include <stdio.h>
#undef NDEBUG
#include "net.c"

static struct { u8 dst[6]; u16 type; u8 data[1500]; u32 len; } g_out[16];
static u32 g_count, g_udp, g_ip;
static u8 g_last[1500], g_from[4], g_prot;
static u32 g_len;
static const u8 ME[6] = {2, 0, 0, 0, 0, 1}, ROUTER[6] = {2, 0, 0, 0, 0, 9}, PC[6] = {2, 0, 0, 0, 0, 20};

static void emit(const u8 dst[6], const u16 type, const void *const data, const u32 size)
{
	assert(g_count < 16 && size <= NET_MAX_PACKET);
	memcpy(g_out[g_count].dst, dst, 6);
	memcpy(g_out[g_count].data, data, size);
	g_out[g_count].type = type;
	g_out[g_count++].len = size;
}
static void udp(const u16 port, const u8 srcIp[4], const u16 srcPort, const u8 *const data, const u32 size) { (void)port; (void)srcIp; (void)srcPort; (void)data; (void)size; g_udp++; }
static void ip(const u8 srcIp[4], const u8 protocol, const u8 *const data, const u32 size) { memcpy(g_from, srcIp, 4); g_prot = protocol; memcpy(g_last, data, size); g_len = size; g_ip++; }

static void deliver(const u8 mac[6], const u8 src[4], const u8 dst[4], const u8 prot, const void *const data, const u32 n)
{
	u8 p[1500] = {0x45};
	Ip *const h = (Ip*)p;
	putBe16(h->size, 20 + n);
	h->ttl = 60;
	h->protocol = prot;
	memcpy(h->src, src, 4);
	memcpy(h->dst, dst, 4);
	putBe16(h->checksum, finishSum(sumBytes(0, h, 20)));
	memcpy(p + 20, data, n);
	netHandle(mac, ETH_TYPE_IPV4, p, 20 + n);
}
static void dhcpReply(const u8 type, const bool full)
{
	static const u8 router[4] = {192, 168, 1, 1}, me[4] = {192, 168, 1, 7}, everyone[4] = {255, 255, 255, 255};
	u8 p[400] = {0};
	Udp *const u = (Udp*)p;
	Dhcp *const d = (Dhcp*)(p + 8);
	d->operation = 2; d->hwType = 1; d->hwSize = 6;
	putBe32(d->id, g_net.dhcpId);
	memcpy(d->yourIp, me, 4);
	memcpy(d->mac, ME, 6);
	putBe32(d->magic, DHCP_MAGIC);
	u8 *o = addOption(d->options, OPT_MESSAGE_TYPE, &type, 1);
	o = addOption(o, OPT_SERVER_ID, router, 4);
	if(full)
	{
		static const u8 otherRouter[4] = {192, 168, 1, 254}, dns[8] = {9, 9, 9, 9, 8, 8, 8, 8};
		o = addOption(o, OPT_ROUTER, otherRouter, 4);
		o = addOption(o, OPT_DNS, dns, 8);
	}
	*o++ = OPT_END;
	const u32 n = o - p;
	putBe16(u->srcPort, 67); putBe16(u->dstPort, 68); putBe16(u->size, n);
	deliver(ROUTER, router, everyone, IP_PROTO_UDP, p, n);
}
static void arp(const u8 mac[6], const u8 a[4])
{
	Arp r = {{0, 1}, {8, 0}, 6, 4, {0, ARP_REPLY}, {0}, {0}, {0}, {0}};
	memcpy(r.srcMac, mac, 6); memcpy(r.srcIp, a, 4); memcpy(r.dstMac, ME, 6); memcpy(r.dstIp, g_net.ip, 4);
	netHandle(mac, ETH_TYPE_ARP, (const u8*)&r, sizeof(r));
}
static void connectNet(const bool full)
{
	netInit(ME, 1234, emit, udp);
	dhcpReply(DHCP_OFFER, full);
	dhcpReply(DHCP_ACK, full);
	assert(netGetIp() != NULL);
	g_count = 0;
}

int main(void)
{
	static const u8 outside[4] = {216, 24, 57, 4}, router[4] = {192, 168, 1, 254}, firstIp[4] = {192, 168, 1, 1}, pc[4] = {192, 168, 1, 20}, dns[4] = {9, 9, 9, 9}, other[4] = {192, 168, 1, 8};
	netSetIpFunc(ip);
	netInit(ME, 1234, emit, udp);
	g_count = 0;
	assert(!netSendIp(outside, 6, "ping", 4) && netGetDns() == NULL && g_count == 0); // Without an address there's no way out.

	connectNet(true);
	assert(memcmp(netGetDns(), dns, 4) == 0);
	assert(!netSendIp(outside, 6, "ping", 4));                                          // First we ask where the router is.
	assert(g_count == 1 && g_out[0].type == ETH_TYPE_ARP && memcmp(((Arp*)g_out[0].data)->dstIp, router, 4) == 0);
	arp(ROUTER, router);
	g_count = 0;
	assert(netSendIp(outside, 6, "ping", 4) && g_count == 1 && g_out[0].type == ETH_TYPE_IPV4 && g_out[0].len == 24);
	const Ip *const h = (const Ip*)g_out[0].data;
	assert(memcmp(g_out[0].dst, ROUTER, 6) == 0 && memcmp(h->dst, outside, 4) == 0 && memcmp(h->src, netGetIp(), 4) == 0 && h->protocol == 6 && finishSum(sumBytes(0, h, 20)) == 0 && memcmp(h + 1, "ping", 4) == 0);
	static u8 big[NET_MAX_PACKET];
	assert(netSendIp(outside, 6, big, 980) && !netSendIp(outside, 6, big, 981));

	g_count = 0;                                                                     // At home we go straight there.
	assert(!netSendIp(pc, 17, "x", 1) && memcmp(((Arp*)g_out[0].data)->dstIp, pc, 4) == 0);
	arp(PC, pc);
	assert(netSendIp(pc, 17, "x", 1) && memcmp(g_out[g_count - 1].dst, PC, 6) == 0);

	deliver(ROUTER, outside, netGetIp(), 6, "response", 8);                               // What comes back.
	assert(g_ip == 1 && g_prot == 6 && g_len == 8 && memcmp(g_last, "response", 8) == 0 && memcmp(g_from, outside, 4) == 0);
	deliver(ROUTER, outside, other, 6, "response", 8);                                    // It wasn't for us.
	assert(g_ip == 1);
	const u8 fromDns[12] = {0, 53, 0xCF, 0x3D, 0, 12, 0, 0, 1, 2, 3, 4}, fromBridge[12] = {0xCD, 0x35, 0xCD, 0x35, 0, 12, 0, 0, 1, 2, 3, 4};
	deliver(ROUTER, dns, netGetIp(), 17, fromDns, 12);
	assert(g_ip == 2 && g_prot == 17 && g_len == 12 && g_udp == 0);
	deliver(PC, pc, netGetIp(), 17, fromBridge, 12);                                       // The home bridge arrives as before.
	assert(g_ip == 2 && g_udp == 1);

	connectNet(false);                                                                   // A router of few words: whoever gave us the address will do.
	assert(netGetDns() == NULL && !netSendIp(outside, 6, "ping", 4) && memcmp(((Arp*)g_out[0].data)->dstIp, firstIp, 4) == 0);
	puts("Core: leaves home through the right router, and only receives its own answers.");
	return 0;
}
