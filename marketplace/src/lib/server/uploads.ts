import fs from 'node:fs/promises';
import path from 'node:path';
import { UPLOAD_DIR, newId } from './db';

const TYPES: Record<string, string> = {
	'image/jpeg': '.jpg',
	'image/png': '.png',
	'image/webp': '.webp',
	'image/gif': '.gif',
	'application/pdf': '.pdf'
};
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export type UploadResult = { ok: true; name: string | null } | { ok: false; error: string };

/** Checks the file's real signature, not just the type the browser claims. */
function sniff(buf: Buffer) {
	if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return '.jpg';
	if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return '.png';
	if (buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return '.webp';
	if (buf.subarray(0, 4).toString() === 'GIF8') return '.gif';
	if (buf.subarray(0, 5).toString() === '%PDF-') return '.pdf';
	return null;
}

/** Stores an upload and returns its generated name, or name null when no file was chosen. */
export async function storeUpload(value: FormDataEntryValue | null, allowPdf = false): Promise<UploadResult> {
	if (!(value instanceof File) || value.size === 0) return { ok: true, name: null };
	const msg = allowPdf ? 'Upload a JPG, PNG, WEBP or PDF file.' : 'Upload a JPG, PNG, WEBP or GIF image.';
	if (value.size > MAX_UPLOAD_BYTES) return { ok: false, error: 'Files must be 5 MB or smaller.' };
	const buf = Buffer.from(await value.arrayBuffer());
	const ext = sniff(buf);
	if (!ext || !TYPES[value.type] || (ext === '.pdf' && !allowPdf)) return { ok: false, error: msg };
	const name = newId('f') + ext;
	await fs.writeFile(path.join(UPLOAD_DIR, name), buf);
	return { ok: true, name };
}

/** Only names we generated are accepted, so a crafted path can't escape the folder. */
export function uploadPath(name: string) {
	if (!/^f_[a-f0-9]{16}\.(jpg|png|webp|gif|pdf)$/.test(name)) return null;
	return path.join(UPLOAD_DIR, name);
}

export function contentType(name: string) {
	const ext = path.extname(name);
	return Object.entries(TYPES).find(([, e]) => e === ext)?.[0] ?? 'application/octet-stream';
}
