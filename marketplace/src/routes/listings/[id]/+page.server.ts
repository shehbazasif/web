import { error, fail, redirect } from '@sveltejs/kit';
import { requireVerifiedEmail } from '$lib/server/auth';
import { db, save, sellerSummary } from '$lib/server/db';
import { withSeller } from '$lib/server/listings';
import type { RequestEvent } from './$types';

function getListing(id: string) {
	const listing = db.listings.find((l) => l.id === id && l.status === 'active');
	if (!listing) error(404, 'This listing is no longer available.');
	return listing;
}

export function load({ params, locals }) {
	const listing = getListing(params.id);
	const more = db.listings
		.filter((l) => l.sellerId === listing.sellerId && l.id !== listing.id && l.status === 'active' && l.stock > 0)
		.slice(0, 4)
		.map(withSeller);
	return {
		listing,
		seller: sellerSummary(listing.sellerId),
		isOwner: locals.user?.id === listing.sellerId,
		inCart: locals.user ? (db.cart.find((c) => c.userId === locals.user!.id && c.listingId === listing.id)?.qty ?? 0) : 0,
		more
	};
}

async function addToCart(event: RequestEvent) {
	const user = requireVerifiedEmail(event);
	const listing = getListing(event.params.id);
	if (listing.sellerId === user.id) return { error: "You can't buy your own listing." };
	const qty = Math.max(1, Math.floor(Number((await event.request.formData()).get('qty')) || 1));
	const existing = db.cart.find((c) => c.userId === user.id && c.listingId === listing.id);
	const total = (existing?.qty ?? 0) + qty;
	if (total > listing.stock) return { error: `Only ${listing.stock} available.` };
	if (existing) existing.qty = total;
	else db.cart.push({ userId: user.id, listingId: listing.id, qty });
	save();
	return null;
}

export const actions = {
	add: async (event) => {
		const problem = await addToCart(event);
		if (problem) return fail(400, problem);
		return { added: true };
	},
	buy: async (event) => {
		const problem = await addToCart(event);
		if (problem) return fail(400, problem);
		redirect(303, '/cart');
	}
};
