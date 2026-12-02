import fs from 'node:fs';
import path from 'node:path';
import { UPLOAD_DIR, id } from './db';

const TYPES: Record<string, string> = {
	'image/jpeg': '.jpg',
	'image/png': '.png',
	'image/webp': '.webp',
	'image/gif': '.gif',
	'application/pdf': '.pdf'
};
const MAX_BYTES = 5 * 1024 * 1024;

export type UploadResult = { ok: true; name: string | null } | { ok: false; error: string };

/**
 * Stores an uploaded file and returns its generated name. Returns name null when
 * no file was chosen. `allowPdf` is for identity documents only.
 */
export async function storeUpload(value: FormDataEntryValue | null, allowPdf = false): Promise<UploadResult> {
	if (!(value instanceof File) || value.size === 0) return { ok: true, name: null };
	const ext = TYPES[value.type];
	if (!ext || (ext === '.pdf' && !allowPdf)) {
		return { ok: false, error: allowPdf ? 'Upload a JPG, PNG, WEBP or PDF file.' : 'Upload a JPG, PNG, WEBP or GIF image.' };
	}
	if (value.size > MAX_BYTES) return { ok: false, error: 'Files must be 5 MB or smaller.' };
	const name = id('f') + ext;
	fs.writeFileSync(path.join(UPLOAD_DIR, name), Buffer.from(await value.arrayBuffer()));
	return { ok: true, name };
}

export function uploadPath(name: string) {
	// Only allow names we generated, so a crafted path can't escape the folder.
	if (!/^f_[a-f0-9]{16}\.(jpg|png|webp|gif|pdf)$/.test(name)) return null;
	const p = path.join(UPLOAD_DIR, name);
	return fs.existsSync(p) ? p : null;
}

export function contentType(name: string) {
	const ext = path.extname(name);
	return Object.entries(TYPES).find(([, e]) => e === ext)?.[0] ?? 'application/octet-stream';
}
