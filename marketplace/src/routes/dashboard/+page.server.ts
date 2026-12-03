import { convert } from '$lib/currency';
import { requireUser } from '$lib/server/auth';
import { dashboardListings } from '$lib/server/listings';
import { sellerStats } from '$lib/server/orders';
import { getRates } from '$lib/server/rates';
import { sellerSummary } from '$lib/server/users';

export function load(event) {
	const user = requireUser(event);
	const listings = dashboardListings(user.id);
	const { revenue, toShip } = sellerStats(user.id);
	const rates = getRates();
	return {
		sellerStatus: user.sellerStatus,
		summary: sellerSummary(user.id)!,
		stats: {
			// Orders can be paid in different currencies; show the sum in the viewer's.
			revenueMinor: revenue.reduce((s, r) => s + convert(r.total, r.currency, event.locals.currency, rates), 0),
			toShip,
			activeListings: listings.length,
			unitsSold: listings.reduce((s, l) => s + l.sold, 0)
		},
		listings
	};
}
