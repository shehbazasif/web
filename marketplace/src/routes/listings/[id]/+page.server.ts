import { error, fail, redirect } from '@sveltejs/kit';
import { requireVerifiedEmail } from '$lib/server/auth';
import { getListing, moreFromSeller } from '$lib/server/listings';
import { addToCart, cartQty } from '$lib/server/orders';
import { sellerSummary } from '$lib/server/users';
import type { RequestEvent } from './$types';

export function load({ params, locals }) {
	const listing = getListing(params.id);
	if (!listing) error(404, 'This listing is no longer available.');
	return {
		listing,
		seller: sellerSummary(listing.sellerId)!,
		isOwner: locals.user?.id === listing.sellerId,
		inCart: locals.user ? cartQty(locals.user.id, listing.id) : 0,
		more: moreFromSeller(listing.sellerId, listing.id)
	};
}

async function add(event: RequestEvent) {
	const user = requireVerifiedEmail(event);
	const qty = Math.min(9999, Math.max(1, Math.floor(Number((await event.request.formData()).get('qty')) || 1)));
	return addToCart(user.id, event.params.id, qty);
}

export const actions = {
	add: async (event) => {
		const problem = await add(event);
		if (problem) return fail(400, { error: problem });
		return { added: true };
	},
	buy: async (event) => {
		const problem = await add(event);
		if (problem) return fail(400, { error: problem });
		redirect(303, '/cart');
	}
};
