import { db } from '$lib/server/db';

export function load({ locals }) {
	const user = locals.user;
	const cartCount = user ? db.cart.filter((c) => c.userId === user.id).reduce((n, c) => n + c.qty, 0) : 0;
	const pendingReviews = user?.role === 'admin' ? db.verifications.filter((v) => v.status === 'pending').length : 0;
	return { user, cartCount, pendingReviews };
}
