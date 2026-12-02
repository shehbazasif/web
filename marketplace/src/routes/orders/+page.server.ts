import { error, fail } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth';
import { db, findUser, id, save, type Order } from '$lib/server/db';

function restock(order: Order) {
	for (const item of order.items) {
		const listing = db.listings.find((l) => l.id === item.listingId);
		if (listing) listing.stock += item.qty;
	}
}

export function load(event) {
	const user = requireUser(event);
	const decorate = (o: Order) => ({
		...o,
		buyerName: findUser(o.buyerId)?.name ?? 'Buyer',
		sellerName: findUser(o.sellerId)?.name ?? 'Seller',
		sellerVerified: findUser(o.sellerId)?.sellerStatus === 'verified',
		review: db.reviews.find((r) => r.orderId === o.id) ?? null
	});
	const newest = (a: Order, b: Order) => b.createdAt - a.createdAt;
	return {
		purchases: db.orders.filter((o) => o.buyerId === user.id).sort(newest).map(decorate),
		sales: db.orders.filter((o) => o.sellerId === user.id).sort(newest).map(decorate),
		tab: event.url.searchParams.get('tab') === 'sales' ? 'sales' : 'purchases',
		placed: event.url.searchParams.has('placed')
	};
}

async function getOrder(event: { request: Request }) {
	const form = await event.request.formData();
	const order = db.orders.find((o) => o.id === String(form.get('orderId')));
	if (!order) error(404, 'Order not found');
	return { order, form };
}

export const actions = {
	ship: async (event) => {
		const user = requireUser(event);
		const { order } = await getOrder(event);
		if (order.sellerId !== user.id) error(403, 'Not your order');
		if (order.status !== 'paid') return fail(400, { error: 'Only new orders can be marked as shipped.' });
		order.status = 'shipped';
		order.updatedAt = Date.now();
		save();
	},
	deliver: async (event) => {
		const user = requireUser(event);
		const { order } = await getOrder(event);
		if (order.buyerId !== user.id) error(403, 'Not your order');
		if (order.status !== 'shipped') return fail(400, { error: 'You can confirm delivery once the order has shipped.' });
		order.status = 'delivered';
		order.updatedAt = Date.now();
		save();
	},
	cancel: async (event) => {
		const user = requireUser(event);
		const { order } = await getOrder(event);
		if (order.buyerId !== user.id && order.sellerId !== user.id) error(403, 'Not your order');
		if (order.status !== 'paid') return fail(400, { error: 'Orders can only be cancelled before they ship.' });
		order.status = 'cancelled';
		order.updatedAt = Date.now();
		restock(order);
		save();
	},
	review: async (event) => {
		const user = requireUser(event);
		const { order, form } = await getOrder(event);
		if (order.buyerId !== user.id) error(403, 'Not your order');
		if (order.status !== 'delivered') return fail(400, { error: 'You can review once the order is delivered.' });
		if (db.reviews.some((r) => r.orderId === order.id)) return fail(400, { error: 'You already reviewed this order.' });
		const rating = Math.round(Number(form.get('rating')));
		if (!(rating >= 1 && rating <= 5)) return fail(400, { error: 'Choose a rating from 1 to 5 stars.' });
		db.reviews.push({
			id: id('rev'),
			orderId: order.id,
			sellerId: order.sellerId,
			buyerId: user.id,
			rating,
			comment: String(form.get('comment') ?? '').trim().slice(0, 1000),
			createdAt: Date.now()
		});
		save();
	}
};
