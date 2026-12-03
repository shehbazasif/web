import { convert, parseAmount } from '$lib/currency';
import { browse } from '$lib/server/listings';
import { getRates } from '$lib/server/rates';
import { CATEGORIES, CONDITIONS } from '$lib/server/types';

export function load({ url, locals }) {
	const p = url.searchParams;
	const sort = (['new', 'price-asc', 'price-desc'] as const).find((s) => s === p.get('sort')) ?? 'new';
	const rates = getRates();
	// Price filters are typed in the viewer's currency; listings are compared in USD.
	const toUsd = (v: string | null) => {
		const minor = v ? parseAmount(v) : null;
		return minor ? convert(minor, locals.currency, 'USD', rates) : undefined;
	};

	const result = browse({
		q: p.get('q')?.slice(0, 100) ?? '',
		category: p.get('category') ?? '',
		condition: p.get('condition') ?? '',
		verifiedOnly: p.get('verified') === '1',
		minUsd: toUsd(p.get('min')),
		maxUsd: toUsd(p.get('max')),
		sort,
		page: Number(p.get('page')) || 1
	});

	return {
		...result,
		categories: CATEGORIES,
		conditions: CONDITIONS,
		filters: {
			q: p.get('q') ?? '',
			category: p.get('category') ?? '',
			condition: p.get('condition') ?? '',
			verifiedOnly: p.get('verified') === '1',
			sort,
			min: p.get('min') ?? '',
			max: p.get('max') ?? ''
		}
	};
}
