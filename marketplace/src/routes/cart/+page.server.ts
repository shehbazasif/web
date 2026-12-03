import { fail, redirect } from '@sveltejs/kit';
import { requireUser, requireVerifiedEmail } from '$lib/server/auth';
import { cartLines, checkout, CheckoutError, removeFromCart, setCartQty } from '$lib/server/orders';
import { getRates } from '$lib/server/rates';

export function load(event) {
	const user = requireUser(event);
	return { lines: cartLines(user.id), buyer: { name: user.name, emailVerified: user.emailVerified } };
}

export const actions = {
	update: async (event) => {
		const user = requireUser(event);
		const form = await event.request.formData();
		setCartQty(user.id, String(form.get('listingId')), Math.floor(Number(form.get('qty'))) || 0);
	},
	remove: async (event) => {
		const user = requireUser(event);
		removeFromCart(user.id, String((await event.request.formData()).get('listingId')));
	},
	checkout: async (event) => {
		const user = requireVerifiedEmail(event);
		const form = await event.request.formData();
		const shippingName = String(form.get('shippingName') ?? '').trim().slice(0, 120);
		const shippingAddress = String(form.get('shippingAddress') ?? '').trim().slice(0, 500);
		const paymentMethod = form.get('paymentMethod') === 'card' ? 'card' : 'cod';
		const values = { shippingName, shippingAddress, paymentMethod };

		if (shippingName.length < 2) return fail(400, { ...values, error: 'Enter the recipient name.' });
		if (shippingAddress.length < 10) return fail(400, { ...values, error: 'Enter a full shipping address.' });

		try {
			// The buyer pays in the currency they're viewing, at today's rate.
			checkout(user.id, { currency: event.locals.currency, rates: getRates(), shippingName, shippingAddress, paymentMethod });
		} catch (e) {
			if (e instanceof CheckoutError) return fail(400, { ...values, error: e.message });
			throw e;
		}
		redirect(303, '/orders?placed=1');
	}
};
