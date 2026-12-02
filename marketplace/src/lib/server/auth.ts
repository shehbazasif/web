import { error, redirect, type Cookies, type RequestEvent } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { db, save, type User } from './db';
import { sixDigitCode, token } from './crypto';

export const SESSION_COOKIE = 'mk_session';
const SESSION_TTL = 30 * 86_400_000;
const CODE_TTL = 15 * 60_000;

/** When true, email codes are shown on screen because no email provider is configured. */
export const DEMO_MODE = env.DEMO_MODE !== 'false';

export function createSession(cookies: Cookies, userId: string) {
	const session = { id: token(), userId, expires: Date.now() + SESSION_TTL };
	db.sessions.push(session);
	// Drop expired sessions while we are here.
	db.sessions = db.sessions.filter((s) => s.expires > Date.now());
	save();
	cookies.set(SESSION_COOKIE, session.id, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		maxAge: SESSION_TTL / 1000
	});
}

export function destroySession(cookies: Cookies, sessionId: string | null) {
	if (sessionId) {
		db.sessions = db.sessions.filter((s) => s.id !== sessionId);
		save();
	}
	cookies.delete(SESSION_COOKIE, { path: '/' });
}

/**
 * Generates a fresh email verification code. In a real deployment, send it with
 * your email provider here (Resend, SendGrid, SES…) instead of logging it.
 */
export function issueEmailCode(user: User) {
	user.emailCode = sixDigitCode();
	user.emailCodeExpires = Date.now() + CODE_TTL;
	save();
	console.log(`[email] Verification code for ${user.email}: ${user.emailCode}`);
	return user.emailCode;
}

export function checkEmailCode(user: User, code: string) {
	if (!user.emailCode || !user.emailCodeExpires) return 'No code was requested. Send a new one.';
	if (Date.now() > user.emailCodeExpires) return 'That code has expired. Send a new one.';
	if (code.trim() !== user.emailCode) return 'That code is not correct.';
	user.emailVerified = true;
	user.emailCode = null;
	user.emailCodeExpires = null;
	save();
	return null;
}

/** Page guards */
export function requireUser(event: Pick<RequestEvent, 'locals' | 'url'>) {
	const user = event.locals.user;
	if (!user) redirect(303, `/login?next=${encodeURIComponent(event.url.pathname + event.url.search)}`);
	return db.users.find((u) => u.id === user.id)!;
}

export function requireVerifiedEmail(event: Pick<RequestEvent, 'locals' | 'url'>) {
	const user = requireUser(event);
	if (!user.emailVerified) redirect(303, `/verify-email?next=${encodeURIComponent(event.url.pathname)}`);
	return user;
}

export function requireVerifiedSeller(event: Pick<RequestEvent, 'locals' | 'url'>) {
	const user = requireVerifiedEmail(event);
	if (user.sellerStatus !== 'verified') redirect(303, '/account/verification');
	return user;
}

export function requireAdmin(event: Pick<RequestEvent, 'locals' | 'url'>) {
	const user = requireUser(event);
	if (user.role !== 'admin') error(403, 'Admins only');
	return user;
}
