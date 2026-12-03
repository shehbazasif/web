import { newId, q } from './db';
import type { PublicUser, SellerStatus, User } from './types';

const cols = (t = 'users') => `${t}.id, ${t}.name, ${t}.email, ${t}.password_hash AS passwordHash, ${t}.role,
	${t}.email_verified AS emailVerified, ${t}.email_code AS emailCode, ${t}.email_code_expires AS emailCodeExpires,
	${t}.seller_status AS sellerStatus, ${t}.created_at AS createdAt`;
const COLS = cols();

type Row = Omit<User, 'emailVerified'> & { emailVerified: number };
const toUser = (r: Row | undefined): User | undefined => (r ? { ...r, emailVerified: !!r.emailVerified } : undefined);

export function getUser(id: string) {
	return toUser(q<Row>(`SELECT ${COLS} FROM users WHERE id = ?`).get(id));
}

export function getUserByEmail(email: string) {
	return toUser(q<Row>(`SELECT ${COLS} FROM users WHERE email = ?`).get(email));
}

/** Session lookup: one indexed join per request. */
export function getUserBySession(sessionId: string) {
	return toUser(
		q<Row>(`SELECT ${cols('u')} FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires > ?`).get(
			sessionId,
			Date.now()
		)
	);
}

export function createUser(name: string, email: string, passwordHash: string) {
	const id = newId('usr');
	q(`INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)`).run(id, name, email, passwordHash, Date.now());
	return getUser(id)!;
}

export function setEmailCode(userId: string, code: string | null, expires: number | null) {
	q('UPDATE users SET email_code = ?, email_code_expires = ? WHERE id = ?').run(code, expires, userId);
}

export function markEmailVerified(userId: string) {
	q('UPDATE users SET email_verified = 1, email_code = NULL, email_code_expires = NULL WHERE id = ?').run(userId);
}

export function setSellerStatus(userId: string, status: SellerStatus) {
	q('UPDATE users SET seller_status = ? WHERE id = ?').run(status, userId);
}

export function toPublic(u: User): PublicUser {
	const { passwordHash: _p, emailCode: _c, emailCodeExpires: _e, ...rest } = u;
	return rest;
}

export interface SellerSummary {
	id: string;
	name: string;
	verified: boolean;
	memberSince: number;
	rating: number | null;
	reviewCount: number;
	sales: number;
}

export function sellerSummary(sellerId: string): SellerSummary | undefined {
	const r = q<Omit<SellerSummary, 'verified'> & { verified: number }>(`
		SELECT u.id, u.name, u.seller_status = 'verified' AS verified, u.created_at AS memberSince,
			(SELECT AVG(rating) FROM reviews WHERE seller_id = u.id) AS rating,
			(SELECT COUNT(*) FROM reviews WHERE seller_id = u.id) AS reviewCount,
			(SELECT COUNT(*) FROM orders WHERE seller_id = u.id AND status != 'cancelled') AS sales
		FROM users u WHERE u.id = ?`).get(sellerId);
	return r ? { ...r, verified: !!r.verified } : undefined;
}

export function reviewsForSeller(sellerId: string, limit = 50) {
	return q<{ id: string; rating: number; comment: string; createdAt: number; buyerName: string }>(`
		SELECT r.id, r.rating, r.comment, r.created_at AS createdAt, u.name AS buyerName
		FROM reviews r JOIN users u ON u.id = r.buyer_id
		WHERE r.seller_id = ? ORDER BY r.created_at DESC LIMIT ?`).all(sellerId, limit);
}

export function counts() {
	return q<{ users: number; verifiedSellers: number; listings: number; orders: number }>(`
		SELECT (SELECT COUNT(*) FROM users) AS users,
			(SELECT COUNT(*) FROM users WHERE seller_status = 'verified') AS verifiedSellers,
			(SELECT COUNT(*) FROM listings WHERE status = 'active') AS listings,
			(SELECT COUNT(*) FROM orders) AS orders`).get()!;
}
