/**
 * Micro-cache for pages viewed by logged-out visitors.
 *
 * Most traffic on a marketplace is people browsing without logging in, and
 * they all see the same page for a given URL and currency. Rendering it once
 * every few seconds instead of once per request takes most of the CPU load
 * off. If 500 people open the home page in the same instant, it's rendered
 * once and the other 499 wait for that render (no "thundering herd").
 *
 * Logged-in users are never served from this cache. Stock and prices seen by
 * logged-out visitors can be up to TTL_MS old; checkout always re-checks.
 */
interface Entry {
	status: number;
	headers: [string, string][];
	body: ArrayBuffer;
	at: number;
}

const TTL_MS = 5_000;
const MAX_ENTRIES = 500;
const cache = new Map<string, Entry>();
const inflight = new Map<string, Promise<Entry | null>>();

const CACHEABLE = [/^\/$/, /^\/__data\.json$/, /^\/listings\/[\w-]+(\/__data\.json)?$/, /^\/sellers\/[\w-]+(\/__data\.json)?$/];

export function isCacheable(pathname: string) {
	return CACHEABLE.some((re) => re.test(pathname));
}

function toResponse(e: Entry, state: 'HIT' | 'MISS') {
	const headers = new Headers(e.headers);
	headers.set('x-cache', state);
	return new Response(e.body, { status: e.status, headers });
}

export async function cached(key: string, render: () => Promise<Response>): Promise<Response> {
	const hit = cache.get(key);
	if (hit && Date.now() - hit.at < TTL_MS) return toResponse(hit, 'HIT');

	let pending = inflight.get(key);
	const leader = !pending;
	if (!pending) {
		pending = (async () => {
			const res = await render();
			// Only plain successful pages; never anything that sets a cookie.
			if (res.status !== 200 || res.headers.has('set-cookie')) {
				return { status: res.status, headers: [...res.headers], body: await res.arrayBuffer(), at: 0 };
			}
			const entry: Entry = { status: 200, headers: [...res.headers], body: await res.arrayBuffer(), at: Date.now() };
			if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value!);
			cache.set(key, entry);
			return entry;
		})().finally(() => inflight.delete(key));
		inflight.set(key, pending);
	}
	const entry = (await pending)!;
	return toResponse(entry, leader ? 'MISS' : 'HIT');
}
