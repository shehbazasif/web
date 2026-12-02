import { fail, redirect } from '@sveltejs/kit';
import { createSession } from '$lib/server/auth';
import { verifyPassword } from '$lib/server/crypto';
import { db } from '$lib/server/db';

function safeNext(next: string | null) {
	return next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

export function load({ locals, url }) {
	if (locals.user) redirect(303, safeNext(url.searchParams.get('next')));
}

export const actions = {
	default: async ({ request, cookies, url }) => {
		const form = await request.formData();
		const email = String(form.get('email') ?? '').trim().toLowerCase();
		const password = String(form.get('password') ?? '');
		const user = db.users.find((u) => u.email === email);
		if (!user || !verifyPassword(password, user.passwordHash)) {
			return fail(400, { email, error: 'Email or password is incorrect.' });
		}
		createSession(cookies, user.id);
		redirect(303, user.emailVerified ? safeNext(url.searchParams.get('next')) : '/verify-email');
	}
};
