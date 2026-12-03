import { fail } from '@sveltejs/kit';
import { CURRENCIES, type Rates } from '$lib/currency';
import { requireAdmin } from '$lib/server/auth';
import { getRates, ratesUpdatedAt, setRates } from '$lib/server/rates';
import { counts } from '$lib/server/users';
import { decide, pendingQueue, recentDecisions, revoke } from '$lib/server/verifications';
import type { RequestEvent } from './$types';

export function load(event) {
	requireAdmin(event);
	const rates = getRates();
	return {
		pending: pendingQueue(),
		history: recentDecisions(),
		counts: counts(),
		fx: { rows: CURRENCIES.map((c) => ({ code: c.code, name: c.name, rate: rates[c.code] })), updatedAt: ratesUpdatedAt() }
	};
}

async function review(event: RequestEvent, approve: boolean) {
	requireAdmin(event);
	const form = await event.request.formData();
	const note = String(form.get('note') ?? '').trim().slice(0, 500);
	if (!approve && note.length < 5) return fail(400, { error: 'Add a short note so the seller knows what to fix.' });
	const r = decide(String(form.get('id')), approve, note || null);
	if ('error' in r) return fail(400, { error: r.error });
	return { done: `${r.name} was ${approve ? 'approved' : 'rejected'}.` };
}

export const actions = {
	approve: (event) => review(event, true),
	reject: (event) => review(event, false),
	revoke: async (event) => {
		requireAdmin(event);
		const r = revoke(String((await event.request.formData()).get('id')));
		if ('error' in r) return fail(400, { error: r.error });
		return { done: `Revoked ${r.name}'s seller verification.` };
	},
	rates: async (event) => {
		requireAdmin(event);
		const form = await event.request.formData();
		const next: Rates = { USD: 1 };
		for (const c of CURRENCIES) {
			if (c.code === 'USD') continue;
			const v = Number(form.get(c.code));
			if (!(v > 0 && v < 1_000_000)) return fail(400, { error: `Enter a valid rate for ${c.code}.` });
			next[c.code] = v;
		}
		setRates(next);
		return { done: 'Exchange rates saved. Listing prices in every currency are updated.' };
	}
};
