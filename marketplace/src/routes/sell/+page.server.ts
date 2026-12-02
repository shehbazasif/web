import { fail, redirect } from '@sveltejs/kit';
import { requireVerifiedSeller } from '$lib/server/auth';
import { CATEGORIES, CONDITIONS, db, id, save } from '$lib/server/db';
import { parseListing } from '$lib/server/listings';
import { storeUpload } from '$lib/server/uploads';

export function load(event) {
	requireVerifiedSeller(event);
	return { categories: CATEGORIES, conditions: CONDITIONS };
}

export const actions = {
	save: async (event) => {
		const user = requireVerifiedSeller(event);
		const form = await event.request.formData();
		const parsed = parseListing(form);
		if ('error' in parsed) return fail(400, { error: parsed.error, values: parsed.raw });
		const upload = await storeUpload(form.get('image'));
		if (!upload.ok) return fail(400, { error: upload.error, values: parsed.raw });

		const listing = {
			id: id('lst'),
			sellerId: user.id,
			...parsed.value,
			image: upload.name,
			status: 'active' as const,
			createdAt: Date.now()
		};
		db.listings.push(listing);
		save();
		redirect(303, `/listings/${listing.id}`);
	}
};
