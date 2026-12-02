import { fail, redirect } from '@sveltejs/kit';
import { createSession, issueEmailCode } from '$lib/server/auth';
import { hashPassword } from '$lib/server/crypto';
import { db, id, save, type User } from '$lib/server/db';

export function load({ locals }) {
	if (locals.user) redirect(303, '/');
}

export const actions = {
	default: async ({ request, cookies }) => {
		const form = await request.formData();
		const name = String(form.get('name') ?? '').trim();
		const email = String(form.get('email') ?? '').trim().toLowerCase();
		const password = String(form.get('password') ?? '');

		const values = { name, email };
		if (name.length < 2) return fail(400, { ...values, error: 'Enter your name.' });
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, { ...values, error: 'Enter a valid email address.' });
		if (password.length < 8) return fail(400, { ...values, error: 'Use a password of at least 8 characters.' });
		if (db.users.some((u) => u.email === email)) return fail(400, { ...values, error: 'An account with that email already exists.' });

		const user: User = {
			id: id('usr'),
			name,
			email,
			passwordHash: hashPassword(password),
			role: 'user',
			emailVerified: false,
			emailCode: null,
			emailCodeExpires: null,
			sellerStatus: 'none',
			createdAt: Date.now()
		};
		db.users.push(user);
		issueEmailCode(user); // also saves
		save();
		createSession(cookies, user.id);
		redirect(303, '/verify-email');
	}
};
