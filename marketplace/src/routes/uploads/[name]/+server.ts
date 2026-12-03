import fs from 'node:fs';
import { Readable } from 'node:stream';
import { error } from '@sveltejs/kit';
import { contentType, uploadPath } from '$lib/server/uploads';
import { documentOwner } from '$lib/server/verifications';

export async function GET({ params, locals }) {
	const file = uploadPath(params.name);
	const stat = file ? await fs.promises.stat(file).catch(() => null) : null;
	if (!file || !stat) error(404, 'Not found');

	// Identity documents are private: only the owner and admins may open them.
	const owner = documentOwner(params.name);
	if (owner) {
		const u = locals.user;
		if (!u || (u.role !== 'admin' && u.id !== owner)) error(404, 'Not found');
	}

	// Streamed, so a large photo never sits fully in memory or blocks other requests.
	return new Response(Readable.toWeb(fs.createReadStream(file)) as ReadableStream, {
		headers: {
			'content-type': contentType(params.name),
			'content-length': String(stat.size),
			'cache-control': owner ? 'private, no-store' : 'public, max-age=31536000, immutable'
		}
	});
}
