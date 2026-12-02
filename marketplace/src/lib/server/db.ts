/**
 * Tiny JSON-file database. Good enough for a demo or a small deployment on a
 * single Node process; swap this module for Postgres/SQLite when you scale.
 */
import fs from 'node:fs';
import path from 'node:path';
import { env } from '$env/dynamic/private';
import { hashPassword } from './crypto';

export type Role = 'user' | 'admin';
export type SellerStatus = 'none' | 'pending' | 'verified' | 'rejected';

export interface User {
	id: string;
	name: string;
	email: string;
	passwordHash: string;
	role: Role;
	emailVerified: boolean;
	emailCode: string | null;
	emailCodeExpires: number | null;
	sellerStatus: SellerStatus;
	createdAt: number;
}

export type PublicUser = Omit<User, 'passwordHash' | 'emailCode' | 'emailCodeExpires'>;

export interface VerificationRequest {
	id: string;
	userId: string;
	fullName: string;
	phone: string;
	idType: 'national_id' | 'passport' | 'driving_license';
	idNumber: string;
	address: string;
	documentFile: string | null;
	status: 'pending' | 'approved' | 'rejected';
	reviewNote: string | null;
	submittedAt: number;
	reviewedAt: number | null;
}

export const CATEGORIES = [
	'Electronics',
	'Fashion',
	'Home & Garden',
	'Books',
	'Sports',
	'Toys',
	'Vehicles',
	'Other'
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'] as const;
export type Condition = (typeof CONDITIONS)[number];

export interface Listing {
	id: string;
	sellerId: string;
	title: string;
	description: string;
	priceCents: number;
	category: Category;
	condition: Condition;
	location: string;
	stock: number;
	image: string | null;
	status: 'active' | 'removed';
	createdAt: number;
}

export interface OrderItem {
	listingId: string;
	title: string;
	priceCents: number;
	qty: number;
}

export type OrderStatus = 'paid' | 'shipped' | 'delivered' | 'cancelled';

export interface Order {
	id: string;
	buyerId: string;
	sellerId: string;
	items: OrderItem[];
	totalCents: number;
	shippingName: string;
	shippingAddress: string;
	paymentMethod: 'cod' | 'card';
	status: OrderStatus;
	createdAt: number;
	updatedAt: number;
}

export interface Review {
	id: string;
	orderId: string;
	sellerId: string;
	buyerId: string;
	rating: number;
	comment: string;
	createdAt: number;
}

export interface Session {
	id: string;
	userId: string;
	expires: number;
}

export interface CartItem {
	userId: string;
	listingId: string;
	qty: number;
}

interface Schema {
	users: User[];
	sessions: Session[];
	verifications: VerificationRequest[];
	listings: Listing[];
	cart: CartItem[];
	orders: Order[];
	reviews: Review[];
}

export const DATA_DIR = path.resolve(env.DATA_DIR || '.data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'db.json');

function empty(): Schema {
	return { users: [], sessions: [], verifications: [], listings: [], cart: [], orders: [], reviews: [] };
}

function load(): Schema {
	fs.mkdirSync(UPLOAD_DIR, { recursive: true });
	if (!fs.existsSync(DB_FILE)) {
		const fresh = empty();
		seed(fresh);
		fs.writeFileSync(DB_FILE, JSON.stringify(fresh, null, 2));
		return fresh;
	}
	return { ...empty(), ...JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) };
}

export const db: Schema = load();

/** Persist the in-memory state. Writes to a temp file first so a crash never leaves half a file. */
export function save() {
	const tmp = DB_FILE + '.tmp';
	fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
	fs.renameSync(tmp, DB_FILE);
}

export function id(prefix: string) {
	return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

export function toPublic(u: User): PublicUser {
	const { passwordHash: _p, emailCode: _c, emailCodeExpires: _e, ...rest } = u;
	return rest;
}

export function findUser(userId: string) {
	return db.users.find((u) => u.id === userId);
}

export function sellerSummary(sellerId: string) {
	const u = findUser(sellerId);
	const reviews = db.reviews.filter((r) => r.sellerId === sellerId);
	const rating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
	return {
		id: sellerId,
		name: u?.name ?? 'Unknown seller',
		verified: u?.sellerStatus === 'verified',
		memberSince: u?.createdAt ?? 0,
		rating,
		reviewCount: reviews.length,
		sales: db.orders.filter((o) => o.sellerId === sellerId && o.status !== 'cancelled').length
	};
}

// ---------------------------------------------------------------------------
// Demo seed data — created once, the first time the database file is missing.
// ---------------------------------------------------------------------------
function seed(s: Schema) {
	const now = Date.now();
	const day = 86_400_000;
	const mkUser = (name: string, email: string, password: string, extra: Partial<User> = {}): User => ({
		id: id('usr'),
		name,
		email,
		passwordHash: hashPassword(password),
		role: 'user',
		emailVerified: true,
		emailCode: null,
		emailCodeExpires: null,
		sellerStatus: 'none',
		createdAt: now - 120 * day,
		...extra
	});

	const admin = mkUser('Market Admin', 'admin@market.test', 'admin123', { role: 'admin' });
	const ayesha = mkUser('Ayesha Khan', 'ayesha@market.test', 'password123', { sellerStatus: 'verified' });
	const bilal = mkUser('Bilal Traders', 'bilal@market.test', 'password123', { sellerStatus: 'verified' });
	const sara = mkUser('Sara Malik', 'sara@market.test', 'password123', {
		sellerStatus: 'pending',
		createdAt: now - 3 * day
	});
	s.users.push(admin, ayesha, bilal, sara);

	for (const seller of [ayesha, bilal]) {
		s.verifications.push({
			id: id('ver'),
			userId: seller.id,
			fullName: seller.name,
			phone: '+92 300 0000000',
			idType: 'national_id',
			idNumber: '35202-XXXXXXX-X',
			address: 'Lahore, Pakistan',
			documentFile: null,
			status: 'approved',
			reviewNote: 'Documents checked.',
			submittedAt: now - 100 * day,
			reviewedAt: now - 99 * day
		});
	}
	s.verifications.push({
		id: id('ver'),
		userId: sara.id,
		fullName: 'Sara Malik',
		phone: '+92 321 1234567',
		idType: 'passport',
		idNumber: 'AB1234567',
		address: 'Karachi, Pakistan',
		documentFile: null,
		status: 'pending',
		reviewNote: null,
		submittedAt: now - 2 * day,
		reviewedAt: null
	});

	const items: Array<[typeof ayesha, string, string, number, Category, Condition, string, number]> = [
		[ayesha, 'Noise-cancelling headphones', 'Over-ear wireless headphones with 30h battery. Comes with case and cable.', 18999, 'Electronics', 'Like new', 'Lahore', 2],
		[ayesha, 'Handmade leather tote', 'Full-grain leather tote bag, stitched by hand. Fits a 14" laptop.', 7499, 'Fashion', 'New', 'Lahore', 5],
		[ayesha, 'Ceramic plant pots (set of 3)', 'Matte glazed pots with drainage holes and bamboo trays.', 2999, 'Home & Garden', 'New', 'Lahore', 8],
		[bilal, 'Mechanical keyboard, 75%', 'Hot-swappable, tactile switches, PBT keycaps. Lightly used for 2 months.', 11500, 'Electronics', 'Good', 'Islamabad', 1],
		[bilal, 'Road bike helmet', 'Size M, MIPS protection. Never crashed.', 4500, 'Sports', 'Like new', 'Islamabad', 3],
		[bilal, 'Clean Code (paperback)', 'Robert C. Martin. Some highlights in the first chapters.', 1500, 'Books', 'Good', 'Islamabad', 1],
		[bilal, 'Wooden building blocks, 100 pcs', 'Non-toxic paint, sturdy storage box included.', 3200, 'Toys', 'New', 'Rawalpindi', 6],
		[ayesha, 'Linen bedsheet set, queen', 'Stone-washed linen, breathable. Flat sheet, fitted sheet and two pillow covers.', 8900, 'Home & Garden', 'New', 'Lahore', 4]
	];
	items.forEach(([seller, title, description, priceRs, category, condition, location, stock], i) => {
		s.listings.push({
			id: id('lst'),
			sellerId: seller.id,
			title,
			description,
			priceCents: priceRs * 100,
			category,
			condition,
			location,
			stock,
			image: null,
			status: 'active',
			createdAt: now - (i + 1) * day
		});
	});
}
