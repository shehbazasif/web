import fs from 'node:fs';
import { error } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { contentType, uploadPath } from '$lib/server/uploads';

export function GET({ params, locals }) {
	const file = uploadPath(params.name);
	if (!file) error(404, 'Not found');

	// Identity documents are private: only the owner and admins may open them.
	const verification = db.verifications.find((v) => v.documentFile === params.name);
	if (verification) {
		const u = locals.user;
		if (!u || (u.role !== 'admin' && u.id !== verification.userId)) error(404, 'Not found');
	}

	return new Response(fs.readFileSync(file), {
		headers: {
			'content-type': contentType(params.name),
			'cache-control': verification ? 'private, no-store' : 'public, max-age=31536000, immutable',
			'x-content-type-options': 'nosniff'
		}
	});
}
