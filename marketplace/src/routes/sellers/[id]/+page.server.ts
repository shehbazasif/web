import { error } from '@sveltejs/kit';
import { db, findUser, sellerSummary } from '$lib/server/db';
import { withSeller } from '$lib/server/listings';

export function load({ params }) {
	if (!findUser(params.id)) error(404, 'Seller not found');
	return {
		seller: sellerSummary(params.id),
		listings: db.listings.filter((l) => l.sellerId === params.id && l.status === 'active').map(withSeller),
		reviews: db.reviews
			.filter((r) => r.sellerId === params.id)
			.sort((a, b) => b.createdAt - a.createdAt)
			.map((r) => ({ ...r, buyerName: findUser(r.buyerId)?.name ?? 'Buyer' }))
	};
}
