import { CURRENCIES } from '$lib/currency';
import { cartCount } from '$lib/server/orders';
import { getRates } from '$lib/server/rates';
import { pendingCount } from '$lib/server/verifications';

export function load({ locals }) {
	const user = locals.user;
	return {
		user,
		cartCount: user ? cartCount(user.id) : 0,
		pendingReviews: user?.role === 'admin' ? pendingCount() : 0,
		currency: locals.currency,
		currencyAuto: locals.currencyAuto,
		currencies: CURRENCIES.map(({ code, name }) => ({ code, name })),
		rates: getRates()
	};
}
