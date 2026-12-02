import { error, fail } from '@sveltejs/kit';
import { requireAdmin } from '$lib/server/auth';
import { db, findUser, save } from '$lib/server/db';
import type { RequestEvent } from './$types';

export function load(event) {
	requireAdmin(event);
	const withUser = (v: (typeof db.verifications)[number]) => {
		const u = findUser(v.userId);
		return { ...v, accountName: u?.name ?? '—', email: u?.email ?? '—', accountCreated: u?.createdAt ?? 0 };
	};
	return {
		pending: db.verifications.filter((v) => v.status === 'pending').sort((a, b) => a.submittedAt - b.submittedAt).map(withUser),
		history: db.verifications
			.filter((v) => v.status !== 'pending')
			.sort((a, b) => (b.reviewedAt ?? 0) - (a.reviewedAt ?? 0))
			.slice(0, 20)
			.map(withUser),
		counts: {
			users: db.users.length,
			verifiedSellers: db.users.filter((u) => u.sellerStatus === 'verified').length,
			listings: db.listings.filter((l) => l.status === 'active').length,
			orders: db.orders.length
		}
	};
}

async function decide(event: RequestEvent, approve: boolean) {
	requireAdmin(event);
	const form = await event.request.formData();
	const v = db.verifications.find((x) => x.id === String(form.get('id')));
	if (!v) error(404, 'Request not found');
	if (v.status !== 'pending') return fail(400, { error: 'That request was already reviewed.' });
	const note = String(form.get('note') ?? '').trim();
	if (!approve && note.length < 5) return fail(400, { error: 'Add a short note so the seller knows what to fix.', id: v.id });

	v.status = approve ? 'approved' : 'rejected';
	v.reviewNote = note || null;
	v.reviewedAt = Date.now();
	const user = findUser(v.userId);
	if (user) user.sellerStatus = approve ? 'verified' : 'rejected';
	save();
	return { done: `${v.fullName} was ${approve ? 'approved' : 'rejected'}.` };
}

export const actions = {
	approve: (event) => decide(event, true),
	reject: (event) => decide(event, false),
	revoke: async (event) => {
		requireAdmin(event);
		const form = await event.request.formData();
		const v = db.verifications.find((x) => x.id === String(form.get('id')));
		if (!v || v.status !== 'approved') return fail(400, { error: 'Only approved sellers can be revoked.' });
		v.status = 'rejected';
		v.reviewNote = 'Verification revoked by an administrator.';
		v.reviewedAt = Date.now();
		const user = findUser(v.userId);
		if (user) user.sellerStatus = 'rejected';
		save();
		return { done: `Revoked ${v.fullName}'s seller verification.` };
	}
};
