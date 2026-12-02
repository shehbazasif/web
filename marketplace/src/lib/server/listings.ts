import { CATEGORIES, CONDITIONS, db, sellerSummary, type Category, type Condition, type Listing } from './db';

export function withSeller(l: Listing) {
	const s = sellerSummary(l.sellerId);
	return { ...l, seller: { id: s.id, name: s.name, verified: s.verified } };
}

export function activeListings() {
	return db.listings.filter((l) => l.status === 'active');
}

export type ListingInput = {
	title: string;
	description: string;
	priceCents: number;
	category: Category;
	condition: Condition;
	location: string;
	stock: number;
};

/** Validates the sell form. Returns the clean values or an error message plus what the user typed. */
export function parseListing(form: FormData) {
	const raw = {
		title: String(form.get('title') ?? '').trim(),
		description: String(form.get('description') ?? '').trim(),
		price: String(form.get('price') ?? '').trim(),
		category: String(form.get('category') ?? ''),
		condition: String(form.get('condition') ?? ''),
		location: String(form.get('location') ?? '').trim(),
		stock: String(form.get('stock') ?? '1').trim()
	};
	const price = Number(raw.price);
	const stock = Number(raw.stock);
	let error: string | null = null;
	if (raw.title.length < 3 || raw.title.length > 80) error = 'Title must be 3 to 80 characters.';
	else if (raw.description.length < 10) error = 'Describe the item in at least 10 characters.';
	else if (!Number.isFinite(price) || price <= 0 || price > 10_000_000) error = 'Enter a price greater than 0.';
	else if (!CATEGORIES.includes(raw.category as Category)) error = 'Choose a category.';
	else if (!CONDITIONS.includes(raw.condition as Condition)) error = 'Choose a condition.';
	else if (raw.location.length < 2) error = 'Enter the city the item ships from.';
	else if (!Number.isInteger(stock) || stock < 0 || stock > 9999) error = 'Quantity must be a whole number from 0 to 9999.';

	if (error) return { error, raw } as const;
	const value: ListingInput = {
		title: raw.title,
		description: raw.description,
		priceCents: Math.round(price * 100),
		category: raw.category as Category,
		condition: raw.condition as Condition,
		location: raw.location,
		stock
	};
	return { value, raw } as const;
}
