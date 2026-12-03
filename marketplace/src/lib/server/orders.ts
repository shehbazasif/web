import { convert, type Rates } from '$lib/currency';
import { newId, q, tx } from './db';
import type { OrderStatus } from './types';

// ---------------------------------------------------------------- cart

export interface CartLine {
	listingId: string;
	qty: number;
	title: string;
	image: string | null;
	category: string;
	priceMinor: number;
	currency: string;
	stock: number;
	sellerId: string;
	sellerName: string;
	sellerVerified: boolean;
}

export function cartLines(userId: string): CartLine[] {
	return q<Omit<CartLine, 'sellerVerified'> & { sellerVerified: number }>(`
		SELECT c.listing_id AS listingId, c.qty, l.title, l.image, l.category, l.price_minor AS priceMinor, l.currency, l.stock,
			l.seller_id AS sellerId, u.name AS sellerName, u.seller_status = 'verified' AS sellerVerified
		FROM cart_items c JOIN listings l ON l.id = c.listing_id JOIN users u ON u.id = l.seller_id
		WHERE c.user_id = ? AND l.status = 'active'`)
		.all(userId)
		.map((r) => ({ ...r, sellerVerified: !!r.sellerVerified }));
}

export function cartCount(userId: string) {
	return q<{ n: number }>('SELECT COALESCE(SUM(qty), 0) AS n FROM cart_items WHERE user_id = ?').get(userId)!.n;
}

export function cartQty(userId: string, listingId: string) {
	return q<{ qty: number }>('SELECT qty FROM cart_items WHERE user_id = ? AND listing_id = ?').get(userId, listingId)?.qty ?? 0;
}

/** Adds to the cart without ever exceeding stock. Returns an error message or null. */
export function addToCart(userId: string, listingId: string, qty: number): string | null {
	return tx(() => {
		const l = q<{ stock: number; sellerId: string }>(`SELECT stock, seller_id AS sellerId FROM listings WHERE id = ? AND status = 'active'`).get(listingId);
		if (!l) return 'This listing is no longer available.';
		if (l.sellerId === userId) return "You can't buy your own listing.";
		const total = cartQty(userId, listingId) + qty;
		if (total > l.stock) return `Only ${l.stock} available.`;
		q('INSERT INTO cart_items (user_id, listing_id, qty) VALUES (?, ?, ?) ON CONFLICT(user_id, listing_id) DO UPDATE SET qty = excluded.qty').run(userId, listingId, total);
		return null;
	});
}

export function setCartQty(userId: string, listingId: string, qty: number) {
	if (qty < 1) return removeFromCart(userId, listingId);
	q(`UPDATE cart_items SET qty = MIN(?, (SELECT stock FROM listings WHERE id = ?)) WHERE user_id = ? AND listing_id = ?`).run(qty, listingId, userId, listingId);
	q('DELETE FROM cart_items WHERE qty <= 0 AND user_id = ?').run(userId);
}

export function removeFromCart(userId: string, listingId: string) {
	q('DELETE FROM cart_items WHERE user_id = ? AND listing_id = ?').run(userId, listingId);
}

// ---------------------------------------------------------------- checkout

export class CheckoutError extends Error {}

/**
 * Turns the cart into orders (one per seller) in a single transaction.
 * Stock is decremented with `WHERE stock >= qty`, so two people buying the
 * last item at the same moment can't both succeed: the second gets an error
 * and nothing is charged or saved.
 */
export function checkout(
	userId: string,
	opts: { currency: string; rates: Rates; shippingName: string; shippingAddress: string; paymentMethod: 'cod' | 'card' }
) {
	return tx(() => {
		const lines = cartLines(userId);
		if (!lines.length) throw new CheckoutError('Your cart is empty.');

		const bySeller = new Map<string, CartLine[]>();
		for (const line of lines) {
			if (line.sellerId === userId) throw new CheckoutError(`You can't buy your own item “${line.title}”.`);
			bySeller.set(line.sellerId, [...(bySeller.get(line.sellerId) ?? []), line]);
		}

		const now = Date.now();
		const orderIds: string[] = [];
		for (const [sellerId, group] of bySeller) {
			const orderId = newId('ord');
			let total = 0;
			const items = group.map((g) => {
				const unit = convert(g.priceMinor, g.currency, opts.currency, opts.rates);
				total += unit * g.qty;
				return { ...g, unit };
			});
			q(`INSERT INTO orders (id, buyer_id, seller_id, currency, total_minor, shipping_name, shipping_address, payment_method, status, created_at, updated_at)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?)`).run(
				orderId, userId, sellerId, opts.currency, total, opts.shippingName, opts.shippingAddress, opts.paymentMethod, now, now
			);
			for (const it of items) {
				const res = q(`UPDATE listings SET stock = stock - ? WHERE id = ? AND status = 'active' AND stock >= ?`).run(it.qty, it.listingId, it.qty);
				if (res.changes === 0) throw new CheckoutError(`Sorry, “${it.title}” just sold out or has fewer left. Update your cart.`);
				q(`INSERT INTO order_items (order_id, listing_id, title, unit_price_minor, list_price_minor, list_currency, qty) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
					orderId, it.listingId, it.title, it.unit, it.priceMinor, it.currency, it.qty
				);
			}
			orderIds.push(orderId);
		}
		q('DELETE FROM cart_items WHERE user_id = ?').run(userId);
		return orderIds;
	});
}

// ---------------------------------------------------------------- orders

export interface OrderView {
	id: string;
	buyerId: string;
	sellerId: string;
	buyerName: string;
	sellerName: string;
	sellerVerified: boolean;
	currency: string;
	totalMinor: number;
	shippingName: string;
	shippingAddress: string;
	paymentMethod: 'cod' | 'card';
	status: OrderStatus;
	createdAt: number;
	items: { listingId: string; title: string; unitPriceMinor: number; qty: number }[];
	review: { rating: number; comment: string } | null;
}

/** Most recent orders where the user is the buyer or the seller. Two queries total, no N+1. */
export function ordersFor(userId: string, as: 'buyer' | 'seller', limit = 50): OrderView[] {
	const rows = q<Omit<OrderView, 'items' | 'review' | 'sellerVerified'> & { sellerVerified: number; rating: number | null; comment: string | null }>(`
		SELECT o.id, o.buyer_id AS buyerId, o.seller_id AS sellerId, b.name AS buyerName, s.name AS sellerName,
			s.seller_status = 'verified' AS sellerVerified, o.currency, o.total_minor AS totalMinor, o.shipping_name AS shippingName,
			o.shipping_address AS shippingAddress, o.payment_method AS paymentMethod, o.status, o.created_at AS createdAt,
			r.rating, r.comment
		FROM orders o JOIN users b ON b.id = o.buyer_id JOIN users s ON s.id = o.seller_id LEFT JOIN reviews r ON r.order_id = o.id
		WHERE o.${as}_id = ? ORDER BY o.created_at DESC LIMIT ?`).all(userId, limit);
	if (!rows.length) return [];

	const items = q<{ orderId: string; listingId: string; title: string; unitPriceMinor: number; qty: number }>(
		`SELECT order_id AS orderId, listing_id AS listingId, title, unit_price_minor AS unitPriceMinor, qty FROM order_items
		 WHERE order_id IN (SELECT value FROM json_each(?))`
	).all(JSON.stringify(rows.map((r) => r.id)));
	const byOrder = new Map<string, typeof items>();
	for (const i of items) byOrder.set(i.orderId, [...(byOrder.get(i.orderId) ?? []), i]);

	return rows.map(({ rating, comment, sellerVerified, ...o }) => ({
		...o,
		sellerVerified: !!sellerVerified,
		items: (byOrder.get(o.id) ?? []).map(({ orderId: _, ...i }) => i),
		review: rating ? { rating, comment: comment ?? '' } : null
	}));
}

export function orderCounts(userId: string) {
	return q<{ purchases: number; sales: number }>(
		'SELECT (SELECT COUNT(*) FROM orders WHERE buyer_id = ?) AS purchases, (SELECT COUNT(*) FROM orders WHERE seller_id = ?) AS sales'
	).get(userId, userId)!;
}

function getOrder(id: string) {
	return q<{ id: string; buyerId: string; sellerId: string; status: OrderStatus }>(
		'SELECT id, buyer_id AS buyerId, seller_id AS sellerId, status FROM orders WHERE id = ?'
	).get(id);
}

/** Moves an order between states. The `WHERE status = ?` makes it safe if two requests race. */
export function transition(orderId: string, userId: string, action: 'ship' | 'deliver' | 'cancel'): string | null {
	return tx(() => {
		const o = getOrder(orderId);
		if (!o) return 'Order not found.';
		const rules = {
			ship: { who: o.sellerId === userId, from: 'paid', to: 'shipped', msg: 'Only new orders can be marked as shipped.' },
			deliver: { who: o.buyerId === userId, from: 'shipped', to: 'delivered', msg: 'You can confirm delivery once the order has shipped.' },
			cancel: { who: o.buyerId === userId || o.sellerId === userId, from: 'paid', to: 'cancelled', msg: 'Orders can only be cancelled before they ship.' }
		}[action];
		if (!rules.who) return 'Not your order.';
		const res = q('UPDATE orders SET status = ?, updated_at = ? WHERE id = ? AND status = ?').run(rules.to, Date.now(), orderId, rules.from);
		if (res.changes === 0) return rules.msg;
		if (action === 'cancel') {
			q(`UPDATE listings SET stock = stock + (SELECT SUM(qty) FROM order_items WHERE order_id = ? AND listing_id = listings.id)
				WHERE id IN (SELECT listing_id FROM order_items WHERE order_id = ?)`).run(orderId, orderId);
		}
		return null;
	});
}

export function addReview(orderId: string, userId: string, rating: number, comment: string): string | null {
	const o = getOrder(orderId);
	if (!o || o.buyerId !== userId) return 'Not your order.';
	if (o.status !== 'delivered') return 'You can review once the order is delivered.';
	if (!(rating >= 1 && rating <= 5)) return 'Choose a rating from 1 to 5 stars.';
	const res = q(`INSERT INTO reviews (id, order_id, seller_id, buyer_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(order_id) DO NOTHING`).run(
		newId('rev'), orderId, o.sellerId, userId, rating, comment.slice(0, 1000), Date.now()
	);
	return res.changes ? null : 'You already reviewed this order.';
}

/** Totals per currency, so the dashboard can convert them to whatever the viewer picked. */
export function sellerStats(sellerId: string) {
	const revenue = q<{ currency: string; total: number }>(
		`SELECT currency, SUM(total_minor) AS total FROM orders WHERE seller_id = ? AND status != 'cancelled' GROUP BY currency`
	).all(sellerId);
	const { toShip } = q<{ toShip: number }>(`SELECT COUNT(*) AS toShip FROM orders WHERE seller_id = ? AND status = 'paid'`).get(sellerId)!;
	return { revenue, toShip };
}
