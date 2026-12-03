/**
 * Currency helpers shared by server and browser.
 *
 * Every amount is stored as an integer in minor units (1/100 of the currency),
 * so 18,999.00 PKR is stored as 1899900. Rates are "units of this currency per
 * 1 USD", the same shape most FX APIs return.
 */

export interface CurrencyInfo {
	code: string;
	name: string;
	locale: string;
	/** Fraction digits to show. Storage always uses 2. */
	decimals: number;
}

export const CURRENCIES: CurrencyInfo[] = [
	{ code: 'PKR', name: 'Pakistani rupee', locale: 'en-PK', decimals: 0 },
	{ code: 'USD', name: 'US dollar', locale: 'en-US', decimals: 2 },
	{ code: 'EUR', name: 'Euro', locale: 'de-DE', decimals: 2 },
	{ code: 'GBP', name: 'British pound', locale: 'en-GB', decimals: 2 },
	{ code: 'AED', name: 'UAE dirham', locale: 'en-AE', decimals: 2 },
	{ code: 'SAR', name: 'Saudi riyal', locale: 'en-SA', decimals: 2 },
	{ code: 'INR', name: 'Indian rupee', locale: 'en-IN', decimals: 0 },
	{ code: 'CAD', name: 'Canadian dollar', locale: 'en-CA', decimals: 2 },
	{ code: 'AUD', name: 'Australian dollar', locale: 'en-AU', decimals: 2 }
];

export const CURRENCY_CODES = CURRENCIES.map((c) => c.code);
export const DEFAULT_CURRENCY = 'USD';

export function isCurrency(code: unknown): code is string {
	return typeof code === 'string' && CURRENCY_CODES.includes(code);
}

export type Rates = Record<string, number>;

/** Convert minor units between currencies. Result is rounded to a whole minor unit. */
export function convert(minor: number, from: string, to: string, rates: Rates) {
	if (from === to) return minor;
	const rFrom = rates[from];
	const rTo = rates[to];
	if (!rFrom || !rTo) return minor;
	return Math.round((minor / rFrom) * rTo);
}

const formatters = new Map<string, Intl.NumberFormat>();

export function formatMoney(minor: number, currency: string) {
	const info = CURRENCIES.find((c) => c.code === currency);
	let f = formatters.get(currency);
	if (!f) {
		f = new Intl.NumberFormat(info?.locale ?? 'en-US', {
			style: 'currency',
			currency,
			currencyDisplay: 'narrowSymbol',
			minimumFractionDigits: info?.decimals ?? 2,
			maximumFractionDigits: info?.decimals ?? 2
		});
		formatters.set(currency, f);
	}
	return f.format(minor / 100);
}

/** Parse what a person typed ("1,250.50") into minor units, or null. */
export function parseAmount(input: string) {
	const n = Number(String(input).replace(/,/g, '').trim());
	if (!Number.isFinite(n) || n < 0) return null;
	return Math.round(n * 100);
}

/** Country (ISO 3166 alpha-2) → default currency for that region. */
export const COUNTRY_CURRENCY: Record<string, string> = {
	PK: 'PKR',
	US: 'USD',
	GB: 'GBP',
	AE: 'AED',
	SA: 'SAR',
	IN: 'INR',
	CA: 'CAD',
	AU: 'AUD',
	// Eurozone
	AT: 'EUR', BE: 'EUR', CY: 'EUR', DE: 'EUR', EE: 'EUR', ES: 'EUR', FI: 'EUR', FR: 'EUR', GR: 'EUR', HR: 'EUR',
	IE: 'EUR', IT: 'EUR', LT: 'EUR', LU: 'EUR', LV: 'EUR', MT: 'EUR', NL: 'EUR', PT: 'EUR', SI: 'EUR', SK: 'EUR'
};

/** Starting rates (units per 1 USD). Admins can edit them, or set FX_API_URL to refresh automatically. */
export const DEFAULT_RATES: Rates = {
	USD: 1,
	PKR: 280,
	EUR: 0.92,
	GBP: 0.79,
	AED: 3.6725,
	SAR: 3.75,
	INR: 84,
	CAD: 1.38,
	AUD: 1.52
};
