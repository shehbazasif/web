import { requireUser } from '$lib/server/auth';
import { db, sellerSummary } from '$lib/server/db';

export function load(event) {
	const user = requireUser(event);
	const listings = db.listings.filter((l) => l.sellerId === user.id && l.status === 'active').sort((a, b) => b.createdAt - a.createdAt);
	const sales = db.orders.filter((o) => o.sellerId === user.id && o.status !== 'cancelled');
	const soldByListing = new Map<string, number>();
	for (const o of sales) for (const i of o.items) soldByListing.set(i.listingId, (soldByListing.get(i.listingId) ?? 0) + i.qty);

	return {
		sellerStatus: user.sellerStatus,
		emailVerified: user.emailVerified,
		summary: sellerSummary(user.id),
		stats: {
			revenueCents: sales.reduce((s, o) => s + o.totalCents, 0),
			toShip: sales.filter((o) => o.status === 'paid').length,
			activeListings: listings.length,
			unitsSold: [...soldByListing.values()].reduce((a, b) => a + b, 0)
		},
		listings: listings.map((l) => ({ ...l, sold: soldByListing.get(l.id) ?? 0 }))
	};
}
