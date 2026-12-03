import { fail, redirect } from '@sveltejs/kit';
import { requireVerifiedSeller } from '$lib/server/auth';
import { createListing, parseListing } from '$lib/server/listings';
import { CATEGORIES, CONDITIONS } from '$lib/server/types';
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
		const id = createListing(user.id, parsed.value, upload.name);
		redirect(303, `/listings/${id}`);
	}
};
