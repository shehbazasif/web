import { error, redirect, type Cookies, type RequestEvent } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { q } from './db';
import { sixDigitCode, token } from './crypto';
import { getUser, markEmailVerified, setEmailCode } from './users';
import type { User } from './types';

export const SESSION_COOKIE = 'mk_session';
const SESSION_TTL = 30 * 86_400_000;
const CODE_TTL = 15 * 60_000;
// Secure cookies only travel over https. Allow plain http when the site address is http (e.g. localhost).
const SECURE_COOKIES = !dev && !env.ORIGIN?.startsWith('http://');

/** When true, email codes are shown on screen because no email provider is configured. */
export const DEMO_MODE = env.DEMO_MODE !== 'false';

export function createSession(cookies: Cookies, userId: string) {
	const id = token();
	q('INSERT INTO sessions (id, user_id, expires) VALUES (?, ?, ?)').run(id, userId, Date.now() + SESSION_TTL);
	cookies.set(SESSION_COOKIE, id, { path: '/', httpOnly: true, sameSite: 'lax', secure: SECURE_COOKIES, maxAge: SESSION_TTL / 1000 });
}

export function destroySession(cookies: Cookies, sessionId: string | null) {
	if (sessionId) q('DELETE FROM sessions WHERE id = ?').run(sessionId);
	cookies.delete(SESSION_COOKIE, { path: '/' });
}

/**
 * Generates a fresh email verification code. In production, send it with your
 * email provider here (Resend, SendGrid, SES…), ideally through a job queue so
 * the request doesn't wait on the email API.
 */
export function issueEmailCode(user: User) {
	const code = sixDigitCode();
	setEmailCode(user.id, code, Date.now() + CODE_TTL);
	if (DEMO_MODE) console.log(`[email] Verification code for ${user.email}: ${code}`);
	return code;
}

export function checkEmailCode(user: User, code: string) {
	if (!user.emailCode || !user.emailCodeExpires) return 'No code was requested. Send a new one.';
	if (Date.now() > user.emailCodeExpires) return 'That code has expired. Send a new one.';
	if (code.trim() !== user.emailCode) return 'That code is not correct.';
	markEmailVerified(user.id);
	return null;
}

type Ev = Pick<RequestEvent, 'locals' | 'url'>;

/** Page guards. They read the user fresh from the database, so changes (like an approval) apply at once. */
export function requireUser(event: Ev) {
	const id = event.locals.user?.id;
	const user = id ? getUser(id) : undefined;
	if (!user) redirect(303, `/login?next=${encodeURIComponent(event.url.pathname + event.url.search)}`);
	return user;
}

export function requireVerifiedEmail(event: Ev) {
	const user = requireUser(event);
	if (!user.emailVerified) redirect(303, `/verify-email?next=${encodeURIComponent(event.url.pathname)}`);
	return user;
}

export function requireVerifiedSeller(event: Ev) {
	const user = requireVerifiedEmail(event);
	if (user.sellerStatus !== 'verified') redirect(303, '/account/verification');
	return user;
}

export function requireAdmin(event: Ev) {
	const user = requireUser(event);
	if (user.role !== 'admin') error(403, 'Admins only');
	return user;
}

export function safeNext(next: string | null) {
	return next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}
