import { fail } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth';
import { addReview, orderCounts, ordersFor, transition } from '$lib/server/orders';
import type { RequestEvent } from './$types';

export function load(event) {
	const user = requireUser(event);
	const tab = event.url.searchParams.get('tab') === 'sales' ? 'sales' : 'purchases';
	return {
		tab,
		orders: ordersFor(user.id, tab === 'sales' ? 'seller' : 'buyer'),
		counts: orderCounts(user.id),
		placed: event.url.searchParams.has('placed')
	};
}

function act(action: 'ship' | 'deliver' | 'cancel') {
	return async (event: RequestEvent) => {
		const user = requireUser(event);
		const orderId = String((await event.request.formData()).get('orderId'));
		const problem = transition(orderId, user.id, action);
		if (problem) return fail(400, { error: problem });
	};
}

export const actions = {
	ship: act('ship'),
	deliver: act('deliver'),
	cancel: act('cancel'),
	review: async (event) => {
		const user = requireUser(event);
		const form = await event.request.formData();
		const problem = addReview(String(form.get('orderId')), user.id, Math.round(Number(form.get('rating'))), String(form.get('comment') ?? '').trim());
		if (problem) return fail(400, { error: problem });
	}
};
