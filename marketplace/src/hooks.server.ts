import { building } from '$app/environment';
import { env } from '$env/dynamic/private';
import type { Handle } from '@sveltejs/kit';
import { SESSION_COOKIE } from '$lib/server/auth';
import { cleanup } from '$lib/server/db';
import { cached, isCacheable } from '$lib/server/page-cache';
import { rateLimit } from '$lib/server/rate-limit';
import { refreshRatesFromApi } from '$lib/server/rates';
import { resolveCurrency } from '$lib/server/region';
import { getUserBySession, toPublic } from '$lib/server/users';

// Background jobs run in one process only (server.js gives each worker an index).
if (!building && (env.WORKER_INDEX ?? '0') === '0') {
	cleanup();
	setInterval(cleanup, 60 * 60_000).unref();
	refreshRatesFromApi();
	setInterval(refreshRatesFromApi, 6 * 60 * 60_000).unref();
}

/** Strict limits on endpoints attackers like to hammer; looser ones on other writes. */
const LIMITS: Array<[RegExp, number, number]> = [
	[/^\/(login|register)/, 10, 60_000],
	[/^\/verify-email/, 10, 60_000],
	[/./, 120, 60_000]
];

export const handle: Handle = async ({ event, resolve }) => {
	if (event.request.method !== 'GET' && event.request.method !== 'HEAD') {
		const ip = event.getClientAddress();
		const [re, limit, windowMs] = LIMITS.find(([re]) => re.test(event.url.pathname))!;
		const r = rateLimit(`${re.source}:${ip}`, limit, windowMs);
		if (!r.ok) {
			return new Response('Too many requests. Please wait a moment and try again.', {
				status: 429,
				headers: { 'retry-after': String(r.retryAfter) }
			});
		}
	}

	const sid = event.cookies.get(SESSION_COOKIE);
	const user = sid ? getUserBySession(sid) : undefined;
	event.locals.user = user ? toPublic(user) : null;
	event.locals.sessionId = user ? sid! : null;

	const { currency, auto } = resolveCurrency(event.cookies, event.request.headers);
	event.locals.currency = currency;
	event.locals.currencyAuto = auto;

	const anonymousPage = event.request.method === 'GET' && !user && isCacheable(event.url.pathname);
	const response = anonymousPage
		? await cached(`${currency}|${event.url.pathname}${event.url.search}`, async () => resolve(event))
		: await resolve(event);
	response.headers.set('x-content-type-options', 'nosniff');
	response.headers.set('x-frame-options', 'DENY');
	response.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
	return response;
};
