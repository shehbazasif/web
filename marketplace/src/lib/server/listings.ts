import { isCurrency, parseAmount } from '$lib/currency';
import { newId, q, sql } from './db';
import { getRates } from './rates';
import { CATEGORIES, CONDITIONS, type Category, type Condition } from './types';

export interface Listing {
	id: string;
	sellerId: string;
	title: string;
	description: string;
	priceMinor: number;
	currency: string;
	category: Category;
	condition: Condition;
	location: string;
	stock: number;
	image: string | null;
	status: 'active' | 'removed';
	createdAt: number;
}

export interface ListingCardData extends Omit<Listing, 'description'> {
	seller: { id: string; name: string; verified: boolean };
}

const COLS = `l.id, l.seller_id AS sellerId, l.title, l.description, l.price_minor AS priceMinor, l.currency, l.category,
	l.condition, l.location, l.stock, l.image, l.status, l.created_at AS createdAt`;
// Cards don't show the description, so it isn't fetched or sent to the browser.
const WITH_SELLER = `${COLS.replace('l.description, ', '')}, u.name AS sellerName, u.seller_status = 'verified' AS sellerVerified`;

type CardRow = Omit<Listing, 'description'> & { sellerName: string; sellerVerified: number };
function toCard({ sellerName, sellerVerified, ...l }: CardRow): ListingCardData {
	return { ...l, seller: { id: l.sellerId, name: sellerName, verified: !!sellerVerified } };
}

export const PAGE_SIZE = 24;

export interface BrowseFilters {
	q?: string;
	category?: string;
	condition?: string;
	verifiedOnly?: boolean;
	/** Price bounds in US cents (already converted from the viewer's currency). */
	minUsd?: number;
	maxUsd?: number;
	sort?: 'new' | 'price-asc' | 'price-desc';
	page?: number;
}

/** Turns free text into a safe FTS5 query: every word must match, as a prefix. */
function ftsQuery(text: string) {
	const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
	return words.slice(0, 8).map((w) => `"${w}"*`).join(' ');
}

/**
 * Paginated browse. Every filter maps to an index (see schema.ts) and search
 * uses the FTS5 index, so this stays fast with hundreds of thousands of rows.
 * Sold-out items are left out of browsing.
 */
export function browse(f: BrowseFilters) {
	const where = [`l.status = 'active'`, 'l.stock > 0'];
	const args: (string | number)[] = [];
	const fts = f.q ? ftsQuery(f.q) : '';
	if (fts) {
		where.push('l.rowid IN (SELECT rowid FROM listings_fts WHERE listings_fts MATCH ?)');
		args.push(fts);
	}
	if (f.category) (where.push('l.category = ?'), args.push(f.category));
	if (f.condition) (where.push('l.condition = ?'), args.push(f.condition));
	if (f.verifiedOnly) where.push(`u.seller_status = 'verified'`);
	if (f.minUsd) (where.push('l.price_usd_minor >= ?'), args.push(f.minUsd));
	if (f.maxUsd) (where.push('l.price_usd_minor <= ?'), args.push(f.maxUsd));

	const order =
		f.sort === 'price-asc' ? 'l.price_usd_minor ASC' : f.sort === 'price-desc' ? 'l.price_usd_minor DESC' : 'l.created_at DESC';
	const page = Math.min(1000, Math.max(1, Math.floor(f.page ?? 1)));
	const cond = where.join(' AND ');

	const items = q<CardRow>(`SELECT ${WITH_SELLER} FROM listings l JOIN users u ON u.id = l.seller_id WHERE ${cond} ORDER BY ${order} LIMIT ? OFFSET ?`)
		.all(...args, PAGE_SIZE, (page - 1) * PAGE_SIZE)
		.map(toCard);
	// With no filters, SQLite's planner prefers a table scan; the slim partial index is ~4x faster.
	const total = countCached(cond, args, !!f.verifiedOnly, where.length === 2 ? 'INDEXED BY listings_live_new' : '');
	return { items, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/*
 * Counting every match is the most expensive part of browsing, and the number
 * doesn't need to be exact to the second. Counts are cached per process for
 * 30 s, so the home page and popular filters are counted at most twice a minute.
 */
const countCache = new Map<string, { n: number; at: number }>();
const COUNT_TTL = 30_000;

function countCached(cond: string, args: (string | number)[], needsJoin: boolean, hint: string) {
	const key = cond + '\u0000' + args.join('\u0000');
	const hit = countCache.get(key);
	if (hit && Date.now() - hit.at < COUNT_TTL) return hit.n;
	const from = needsJoin ? `listings l ${hint} JOIN users u ON u.id = l.seller_id` : `listings l ${hint}`;
	const n = q<{ n: number }>(`SELECT COUNT(*) AS n FROM ${from} WHERE ${cond}`).get(...args)!.n;
	if (countCache.size >= 1000) countCache.delete(countCache.keys().next().value!);
	countCache.set(key, { n, at: Date.now() });
	return n;
}

export function getListing(id: string, includeRemoved = false) {
	return q<Listing>(`SELECT ${COLS} FROM listings l WHERE l.id = ?${includeRemoved ? '' : ` AND l.status = 'active'`}`).get(id);
}

export function moreFromSeller(sellerId: string, exceptId: string, limit = 4) {
	return q<CardRow>(
		`SELECT ${WITH_SELLER} FROM listings l JOIN users u ON u.id = l.seller_id
		 WHERE l.seller_id = ? AND l.id != ? AND l.status = 'active' AND l.stock > 0 ORDER BY l.created_at DESC LIMIT ?`
	)
		.all(sellerId, exceptId, limit)
		.map(toCard);
}

export function sellerListings(sellerId: string) {
	return q<CardRow>(
		`SELECT ${WITH_SELLER} FROM listings l JOIN users u ON u.id = l.seller_id
		 WHERE l.seller_id = ? AND l.status = 'active' ORDER BY l.stock = 0, l.created_at DESC LIMIT 200`
	)
		.all(sellerId)
		.map(toCard);
}

/** The seller's own listings with units sold, for the dashboard. */
export function dashboardListings(sellerId: string) {
	return q<Listing & { sold: number }>(
		`SELECT ${COLS}, COALESCE((SELECT SUM(oi.qty) FROM order_items oi JOIN orders o ON o.id = oi.order_id
			WHERE oi.listing_id = l.id AND o.status != 'cancelled'), 0) AS sold
		 FROM listings l WHERE l.seller_id = ? AND l.status = 'active' ORDER BY l.created_at DESC LIMIT 500`
	).all(sellerId);
}

function usdMinor(priceMinor: number, currency: string) {
	return Math.round(priceMinor / (getRates()[currency] ?? 1));
}

export type ListingInput = Pick<Listing, 'title' | 'description' | 'priceMinor' | 'currency' | 'category' | 'condition' | 'location' | 'stock'>;

export function createListing(sellerId: string, input: ListingInput, image: string | null) {
	const id = newId('lst');
	q(`INSERT INTO listings (id, seller_id, title, description, price_minor, currency, price_usd_minor, category, condition, location, stock, image, created_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
		id, sellerId, input.title, input.description, input.priceMinor, input.currency, usdMinor(input.priceMinor, input.currency),
		input.category, input.condition, input.location, input.stock, image, Date.now()
	);
	return id;
}

export function updateListing(id: string, sellerId: string, input: ListingInput, image: string | null) {
	q(`UPDATE listings SET title = ?, description = ?, price_minor = ?, currency = ?, price_usd_minor = ?, category = ?, condition = ?,
		location = ?, stock = ?, image = COALESCE(?, image) WHERE id = ? AND seller_id = ?`).run(
		input.title, input.description, input.priceMinor, input.currency, usdMinor(input.priceMinor, input.currency),
		input.category, input.condition, input.location, input.stock, image, id, sellerId
	);
}

export function removeListing(id: string, sellerId: string) {
	sql.transaction(() => {
		q(`UPDATE listings SET status = 'removed' WHERE id = ? AND seller_id = ?`).run(id, sellerId);
		q('DELETE FROM cart_items WHERE listing_id = ?').run(id);
	}).immediate();
}

/** Validates the sell form. Returns clean values, or an error plus what the person typed. */
export function parseListing(form: FormData) {
	const raw = {
		title: String(form.get('title') ?? '').trim(),
		description: String(form.get('description') ?? '').trim(),
		price: String(form.get('price') ?? '').trim(),
		currency: String(form.get('currency') ?? ''),
		category: String(form.get('category') ?? ''),
		condition: String(form.get('condition') ?? ''),
		location: String(form.get('location') ?? '').trim(),
		stock: String(form.get('stock') ?? '1').trim()
	};
	const priceMinor = parseAmount(raw.price);
	const stock = Number(raw.stock);
	let error: string | null = null;
	if (raw.title.length < 3 || raw.title.length > 80) error = 'Title must be 3 to 80 characters.';
	else if (raw.description.length < 10 || raw.description.length > 5000) error = 'Describe the item in 10 to 5000 characters.';
	else if (!priceMinor || priceMinor > 100_000_000_00) error = 'Enter a price greater than 0.';
	else if (!isCurrency(raw.currency)) error = 'Choose a currency.';
	else if (!CATEGORIES.includes(raw.category as Category)) error = 'Choose a category.';
	else if (!CONDITIONS.includes(raw.condition as Condition)) error = 'Choose a condition.';
	else if (raw.location.length < 2 || raw.location.length > 80) error = 'Enter the city the item ships from.';
	else if (!Number.isInteger(stock) || stock < 0 || stock > 9999) error = 'Quantity must be a whole number from 0 to 9999.';

	if (error) return { error, raw } as const;
	const value: ListingInput = {
		title: raw.title,
		description: raw.description,
		priceMinor: priceMinor!,
		currency: raw.currency,
		category: raw.category as Category,
		condition: raw.condition as Condition,
		location: raw.location,
		stock
	};
	return { value, raw } as const;
}
