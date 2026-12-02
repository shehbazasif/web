import { error, fail, redirect } from '@sveltejs/kit';
import { requireVerifiedSeller } from '$lib/server/auth';
import { CATEGORIES, CONDITIONS, db, save, type User } from '$lib/server/db';
import { parseListing } from '$lib/server/listings';
import { storeUpload } from '$lib/server/uploads';

function ownListing(user: User, listingId: string) {
	const listing = db.listings.find((l) => l.id === listingId && l.status === 'active');
	if (!listing || listing.sellerId !== user.id) error(404, 'Listing not found');
	return listing;
}

export function load(event) {
	const user = requireVerifiedSeller(event);
	const l = ownListing(user, event.params.id);
	return {
		listing: l,
		values: {
			title: l.title,
			description: l.description,
			price: String(l.priceCents / 100),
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
		const listing = ownListing(user, event.params.id);
		const form = await event.request.formData();
		const parsed = parseListing(form);
		if ('error' in parsed) return fail(400, { error: parsed.error, values: parsed.raw });
		const upload = await storeUpload(form.get('image'));
		if (!upload.ok) return fail(400, { error: upload.error, values: parsed.raw });

		Object.assign(listing, parsed.value);
		if (upload.name) listing.image = upload.name;
		save();
		redirect(303, `/listings/${listing.id}`);
	},
	remove: async (event) => {
		const user = requireVerifiedSeller(event);
		const listing = ownListing(user, event.params.id);
		listing.status = 'removed';
		db.cart = db.cart.filter((c) => c.listingId !== listing.id);
		save();
		redirect(303, '/dashboard');
	}
};
