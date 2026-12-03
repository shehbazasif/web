import type { Cookies } from '@sveltejs/kit';
import { COUNTRY_CURRENCY, DEFAULT_CURRENCY, isCurrency } from '$lib/currency';

export const CURRENCY_COOKIE = 'currency';

/** Country headers set by common hosts/CDNs. */
const COUNTRY_HEADERS = ['cf-ipcountry', 'x-vercel-ip-country', 'cloudfront-viewer-country', 'fly-client-country', 'x-country-code'];

export function detectCountry(headers: Headers) {
	for (const h of COUNTRY_HEADERS) {
		const v = headers.get(h)?.toUpperCase();
		if (v && /^[A-Z]{2}$/.test(v) && v !== 'XX') return { country: v, source: 'network' as const };
	}
	// Fall back to the browser language, e.g. "en-PK,en;q=0.9" → PK.
	const lang = headers.get('accept-language') ?? '';
	for (const part of lang.split(',')) {
		const tag = part.split(';')[0].trim();
		const region = tag.split('-')[1]?.toUpperCase();
		if (region && /^[A-Z]{2}$/.test(region)) return { country: region, source: 'language' as const };
		if (tag.toLowerCase() === 'ur') return { country: 'PK', source: 'language' as const };
	}
	return null;
}

/** The viewer's currency: their saved choice, else the one for their region, else USD. */
export function resolveCurrency(cookies: Cookies, headers: Headers) {
	const saved = cookies.get(CURRENCY_COOKIE);
	if (isCurrency(saved)) return { currency: saved, auto: false };
	const c = detectCountry(headers);
	return { currency: (c && COUNTRY_CURRENCY[c.country]) || DEFAULT_CURRENCY, auto: true };
}
