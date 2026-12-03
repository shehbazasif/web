import { error, fail, redirect } from '@sveltejs/kit';
import { requireVerifiedSeller } from '$lib/server/auth';
import { getListing, parseListing, removeListing, updateListing } from '$lib/server/listings';
import { CATEGORIES, CONDITIONS } from '$lib/server/types';
import { storeUpload } from '$lib/server/uploads';

function ownListing(userId: string, listingId: string) {
	const listing = getListing(listingId);
	if (!listing || listing.sellerId !== userId) error(404, 'Listing not found');
	return listing;
}

export function load(event) {
	const user = requireVerifiedSeller(event);
	const l = ownListing(user.id, event.params.id);
	return {
		listing: l,
		values: {
			title: l.title,
			description: l.description,
			price: String(l.priceMinor / 100),
			currency: l.currency,
			category: l.category,
			condition: l.condition,
			location: l.location,
			stock: String(l.stock)
		},
		categories: CATEGORIES,
		conditions: CONDITIONS
	};
}

export const actions = {
	save: async (event) => {
		const user = requireVerifiedSeller(event);
		const listing = ownListing(user.id, event.params.id);
		const form = await event.request.formData();
		const parsed = parseListing(form);
		if ('error' in parsed) return fail(400, { error: parsed.error, values: parsed.raw });
		const upload = await storeUpload(form.get('image'));
		if (!upload.ok) return fail(400, { error: upload.error, values: parsed.raw });
		updateListing(listing.id, user.id, parsed.value, upload.name);
		redirect(303, `/listings/${listing.id}`);
	},
	remove: async (event) => {
		const user = requireVerifiedSeller(event);
		removeListing(ownListing(user.id, event.params.id).id, user.id);
		redirect(303, '/dashboard');
	}
};
