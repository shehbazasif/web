import { randomBytes, randomInt, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt) as (pw: string, salt: string, len: number) => Promise<Buffer>;

/*
 * scrypt is deliberately slow (~50 ms). The async version runs on libuv's
 * thread pool, so one person logging in never freezes the server for everyone
 * else. Only the one-off seed uses the sync version.
 */
export async function hashPassword(password: string) {
	const salt = randomBytes(16).toString('hex');
	const hash = await scryptAsync(password, salt, 64);
	return `${salt}:${hash.toString('hex')}`;
}

export function hashPasswordSync(password: string) {
	const salt = randomBytes(16).toString('hex');
	return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string) {
	const [salt, hash] = stored.split(':');
	if (!salt || !hash) return false;
	const candidate = await scryptAsync(password, salt, 64);
	const expected = Buffer.from(hash, 'hex');
	return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

/** A real hash to compare against when the email doesn't exist, so response time doesn't reveal which emails are registered. */
export const DUMMY_HASH = hashPasswordSync('not-a-real-password');

export function sixDigitCode() {
	return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

export function token() {
	return randomBytes(32).toString('hex');
}
