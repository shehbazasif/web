import { CATEGORIES, CONDITIONS } from '$lib/server/db';
import { activeListings, withSeller } from '$lib/server/listings';

export function load({ url }) {
	const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
	const category = url.searchParams.get('category') ?? '';
	const condition = url.searchParams.get('condition') ?? '';
	const verifiedOnly = url.searchParams.get('verified') === '1';
	const sort = url.searchParams.get('sort') ?? 'new';
	const min = Number(url.searchParams.get('min')) || 0;
	const max = Number(url.searchParams.get('max')) || 0;

	let list = activeListings().map(withSeller);
	if (q) list = list.filter((l) => `${l.title} ${l.description} ${l.category}`.toLowerCase().includes(q));
	if (category) list = list.filter((l) => l.category === category);
	if (condition) list = list.filter((l) => l.condition === condition);
	if (verifiedOnly) list = list.filter((l) => l.seller.verified);
	if (min) list = list.filter((l) => l.priceCents >= min * 100);
	if (max) list = list.filter((l) => l.priceCents <= max * 100);

	list.sort((a, b) => {
		if (sort === 'price-asc') return a.priceCents - b.priceCents;
		if (sort === 'price-desc') return b.priceCents - a.priceCents;
		return b.createdAt - a.createdAt;
	});
	// Sold-out items sink to the bottom.
	list.sort((a, b) => Number(a.stock === 0) - Number(b.stock === 0));

	return {
		listings: list,
		categories: CATEGORIES,
		conditions: CONDITIONS,
		filters: { q: url.searchParams.get('q') ?? '', category, condition, verifiedOnly, sort, min: min || '', max: max || '' }
	};
}
