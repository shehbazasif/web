import { DEFAULT_RATES } from '$lib/currency';
import { hashPasswordSync } from '../crypto';
import { newId, sql } from './index';

/** Demo data, created the first time the database is empty. */
export function seed() {
	const now = Date.now();
	const day = 86_400_000;

	const rate = sql.prepare('INSERT OR IGNORE INTO currencies (code, usd_rate, updated_at) VALUES (?, ?, ?)');
	for (const [code, r] of Object.entries(DEFAULT_RATES)) rate.run(code, r, now);

	const insertUser = sql.prepare(`INSERT INTO users (id, name, email, password_hash, role, email_verified, seller_status, created_at)
		VALUES (@id, @name, @email, @hash, @role, 1, @status, @createdAt)`);
	const mk = (name: string, email: string, password: string, role = 'user', status = 'none', createdAt = now - 120 * day) => {
		const id = newId('usr');
		insertUser.run({ id, name, email, hash: hashPasswordSync(password), role, status, createdAt });
		return id;
	};
	mk('Market Admin', 'admin@market.test', 'admin123', 'admin');
	const ayesha = mk('Ayesha Khan', 'ayesha@market.test', 'password123', 'user', 'verified');
	const bilal = mk('Bilal Traders', 'bilal@market.test', 'password123', 'user', 'verified');
	const james = mk('James Carter', 'james@market.test', 'password123', 'user', 'verified');
	const sara = mk('Sara Malik', 'sara@market.test', 'password123', 'user', 'pending', now - 3 * day);

	const ver = sql.prepare(`INSERT INTO verifications (id, user_id, full_name, phone, id_type, id_number, address, status, review_note, submitted_at, reviewed_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
	ver.run(newId('ver'), ayesha, 'Ayesha Khan', '+92 300 0000000', 'national_id', '35202-XXXXXXX-X', 'Lahore, Pakistan', 'approved', 'Documents checked.', now - 100 * day, now - 99 * day);
	ver.run(newId('ver'), bilal, 'Bilal Traders', '+92 333 0000000', 'national_id', '61101-XXXXXXX-X', 'Islamabad, Pakistan', 'approved', 'Documents checked.', now - 100 * day, now - 99 * day);
	ver.run(newId('ver'), james, 'James Carter', '+44 20 0000 0000', 'passport', 'GB-XXXXXXX', 'London, United Kingdom', 'approved', 'Documents checked.', now - 90 * day, now - 89 * day);
	ver.run(newId('ver'), sara, 'Sara Malik', '+92 321 1234567', 'passport', 'AB1234567', 'Karachi, Pakistan', 'pending', null, now - 2 * day, null);

	const listing = sql.prepare(`INSERT INTO listings (id, seller_id, title, description, price_minor, currency, price_usd_minor, category, condition, location, stock, created_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
	const items: Array<[string, string, string, number, string, string, string, string, number]> = [
		[ayesha, 'Noise-cancelling headphones', 'Over-ear wireless headphones with 30h battery. Comes with case and cable.', 18999, 'PKR', 'Electronics', 'Like new', 'Lahore', 2],
		[ayesha, 'Handmade leather tote', 'Full-grain leather tote bag, stitched by hand. Fits a 14" laptop.', 7499, 'PKR', 'Fashion', 'New', 'Lahore', 5],
		[ayesha, 'Ceramic plant pots (set of 3)', 'Matte glazed pots with drainage holes and bamboo trays.', 2999, 'PKR', 'Home & Garden', 'New', 'Lahore', 8],
		[bilal, 'Mechanical keyboard, 75%', 'Hot-swappable, tactile switches, PBT keycaps. Lightly used for 2 months.', 11500, 'PKR', 'Electronics', 'Good', 'Islamabad', 1],
		[bilal, 'Road bike helmet', 'Size M, MIPS protection. Never crashed.', 4500, 'PKR', 'Sports', 'Like new', 'Islamabad', 3],
		[bilal, 'Clean Code (paperback)', 'Robert C. Martin. Some highlights in the first chapters.', 1500, 'PKR', 'Books', 'Good', 'Islamabad', 1],
		[bilal, 'Wooden building blocks, 100 pcs', 'Non-toxic paint, sturdy storage box included.', 3200, 'PKR', 'Toys', 'New', 'Rawalpindi', 6],
		[ayesha, 'Linen bedsheet set, queen', 'Stone-washed linen, breathable. Flat sheet, fitted sheet and two pillow covers.', 8900, 'PKR', 'Home & Garden', 'New', 'Lahore', 4],
		[james, 'Vintage denim jacket', 'Classic 90s trucker jacket, size L. Soft and broken in.', 45, 'GBP', 'Fashion', 'Good', 'London', 1],
		[james, 'Espresso machine', '15-bar pump, steam wand, descaled last month. Original box.', 120, 'GBP', 'Home & Garden', 'Like new', 'London', 1],
		[james, 'Kindle Paperwhite', '6.8" screen, 16 GB, with cover. Battery lasts weeks.', 85, 'GBP', 'Electronics', 'Like new', 'Manchester', 2]
	];
	items.forEach(([seller, title, desc, price, currency, category, condition, location, stock], i) => {
		const minor = price * 100;
		const usd = Math.round(minor / DEFAULT_RATES[currency]);
		listing.run(newId('lst'), seller, title, desc, minor, currency, usd, category, condition, location, stock, now - (i + 1) * day);
	});
}
