import { CURRENCY_CODES, DEFAULT_RATES, type Rates } from '$lib/currency';
import { env } from '$env/dynamic/private';
import { q, tx } from './db';

/*
 * Rates are read on almost every request, so each process keeps them in memory
 * for 30 seconds. A change made by an admin in one process shows up in the
 * others within that window.
 */
let cache: { rates: Rates; updatedAt: number; at: number } | null = null;
const TTL = 30_000;

export function getRates(): Rates {
	if (cache && Date.now() - cache.at < TTL) return cache.rates;
	const rows = q<{ code: string; usdRate: number; updatedAt: number }>('SELECT code, usd_rate AS usdRate, updated_at AS updatedAt FROM currencies').all();
	const rates: Rates = { ...DEFAULT_RATES };
	let updatedAt = 0;
	for (const r of rows) {
		rates[r.code] = r.usdRate;
		updatedAt = Math.max(updatedAt, r.updatedAt);
	}
	cache = { rates, updatedAt, at: Date.now() };
	return rates;
}

export function ratesUpdatedAt() {
	getRates();
	return cache!.updatedAt;
}

/** Saves new rates and re-normalises the USD price of every listing priced in those currencies. */
export function setRates(next: Rates) {
	const now = Date.now();
	tx(() => {
		for (const [code, rate] of Object.entries(next)) {
			if (!CURRENCY_CODES.includes(code) || !(rate > 0)) continue;
			q('INSERT INTO currencies (code, usd_rate, updated_at) VALUES (?, ?, ?) ON CONFLICT(code) DO UPDATE SET usd_rate = excluded.usd_rate, updated_at = excluded.updated_at').run(code, rate, now);
			q('UPDATE listings SET price_usd_minor = CAST(ROUND(price_minor / ?) AS INTEGER) WHERE currency = ?').run(rate, code);
		}
	});
	cache = null;
}

/**
 * Optional: pull live rates. Set FX_API_URL to an endpoint that returns
 * `{ "rates": { "PKR": 280.1, ... } }` relative to USD, for example
 * https://open.er-api.com/v6/latest/USD
 */
export async function refreshRatesFromApi() {
	const url = env.FX_API_URL;
	if (!url) return false;
	try {
		const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const body = (await res.json()) as { rates?: Record<string, number> };
		if (!body.rates) throw new Error('No "rates" in response');
		const picked: Rates = {};
		for (const code of CURRENCY_CODES) if (body.rates[code] > 0) picked[code] = body.rates[code];
		picked.USD = 1;
		setRates(picked);
		console.log(`[fx] Updated ${Object.keys(picked).length} exchange rates`);
		return true;
	} catch (e) {
		console.warn('[fx] Could not refresh exchange rates:', (e as Error).message);
		return false;
	}
}
