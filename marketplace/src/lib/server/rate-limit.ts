/**
 * In-memory sliding-window limiter, per process. With several servers behind a
 * load balancer, move these counters to Redis so limits are shared.
 */
interface Bucket {
	count: number;
	resetAt: number;
}
const buckets = new Map<string, Bucket>();

export function rateLimit(key: string, limit: number, windowMs: number) {
	const now = Date.now();
	let b = buckets.get(key);
	if (!b || b.resetAt <= now) {
		b = { count: 0, resetAt: now + windowMs };
		buckets.set(key, b);
	}
	b.count++;
	return { ok: b.count <= limit, retryAfter: Math.ceil((b.resetAt - now) / 1000) };
}

// Drop expired buckets so memory stays flat.
setInterval(() => {
	const now = Date.now();
	for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
}, 60_000).unref();
