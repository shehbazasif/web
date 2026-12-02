import { fail, redirect } from '@sveltejs/kit';
import { requireUser, requireVerifiedEmail } from '$lib/server/auth';
import { db, id, save, sellerSummary, type Order } from '$lib/server/db';

function cartLines(userId: string) {
	return db.cart
		.filter((c) => c.userId === userId)
		.map((c) => ({ ...c, listing: db.listings.find((l) => l.id === c.listingId && l.status === 'active') }))
		.filter((c) => c.listing);
}

export function load(event) {
	const user = requireUser(event);
	const lines = cartLines(user.id).map((c) => ({
		listingId: c.listingId,
		qty: c.qty,
		title: c.listing!.title,
		image: c.listing!.image,
		category: c.listing!.category,
		priceCents: c.listing!.priceCents,
		stock: c.listing!.stock,
		seller: sellerSummary(c.listing!.sellerId)
	}));
	return { lines, user: { name: user.name, emailVerified: user.emailVerified } };
}

export const actions = {
	update: async (event) => {
		const user = requireUser(event);
		const form = await event.request.formData();
		const listingId = String(form.get('listingId'));
		const qty = Math.floor(Number(form.get('qty')));
		const item = db.cart.find((c) => c.userId === user.id && c.listingId === listingId);
		if (!item) return fail(404, { error: 'Item not in cart.' });
		const listing = db.listings.find((l) => l.id === listingId);
		if (!qty || qty < 1) db.cart = db.cart.filter((c) => c !== item);
		else item.qty = Math.min(qty, listing?.stock ?? qty);
		save();
	},
	remove: async (event) => {
		const user = requireUser(event);
		const listingId = String((await event.request.formData()).get('listingId'));
		db.cart = db.cart.filter((c) => !(c.userId === user.id && c.listingId === listingId));
		save();
	},
	checkout: async (event) => {
		const user = requireVerifiedEmail(event);
		const form = await event.request.formData();
		const shippingName = String(form.get('shippingName') ?? '').trim();
		const shippingAddress = String(form.get('shippingAddress') ?? '').trim();
		const paymentMethod = form.get('paymentMethod') === 'card' ? 'card' : 'cod';
		const values = { shippingName, shippingAddress, paymentMethod };

		if (shippingName.length < 2) return fail(400, { ...values, error: 'Enter the recipient name.' });
		if (shippingAddress.length < 10) return fail(400, { ...values, error: 'Enter a full shipping address.' });

		const lines = cartLines(user.id);
		if (!lines.length) return fail(400, { ...values, error: 'Your cart is empty.' });
		for (const line of lines) {
			if (line.listing!.sellerId === user.id) return fail(400, { ...values, error: `You can't buy your own item “${line.listing!.title}”.` });
			if (line.qty > line.listing!.stock) {
				return fail(400, { ...values, error: `Only ${line.listing!.stock} left of “${line.listing!.title}”. Update your cart.` });
			}
		}

		// One order per seller, so each seller ships and gets reviewed independently.
		const bySeller = new Map<string, typeof lines>();
		for (const line of lines) {
			const sid = line.listing!.sellerId;
			bySeller.set(sid, [...(bySeller.get(sid) ?? []), line]);
		}
		const now = Date.now();
		for (const [sellerId, group] of bySeller) {
			const items = group.map((g) => ({ listingId: g.listingId, title: g.listing!.title, priceCents: g.listing!.priceCents, qty: g.qty }));
			const order: Order = {
				id: id('ord'),
				buyerId: user.id,
				sellerId,
				items,
				totalCents: items.reduce((s, i) => s + i.priceCents * i.qty, 0),
				shippingName,
				shippingAddress,
				paymentMethod,
				status: 'paid',
				createdAt: now,
				updatedAt: now
			};
			db.orders.push(order);
			for (const g of group) g.listing!.stock -= g.qty;
		}
		db.cart = db.cart.filter((c) => c.userId !== user.id);
		save();
		redirect(303, '/orders?placed=1');
	}
};
