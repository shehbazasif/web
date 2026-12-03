import { fail, redirect } from '@sveltejs/kit';
import { createSession, safeNext } from '$lib/server/auth';
import { DUMMY_HASH, verifyPassword } from '$lib/server/crypto';
import { getUserByEmail } from '$lib/server/users';

export function load({ locals, url }) {
	if (locals.user) redirect(303, safeNext(url.searchParams.get('next')));
}

export const actions = {
	default: async ({ request, cookies, url }) => {
		const form = await request.formData();
		const email = String(form.get('email') ?? '').trim().toLowerCase();
		const password = String(form.get('password') ?? '').slice(0, 200);
		const user = getUserByEmail(email);
		const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
		if (!user || !ok) return fail(400, { email, error: 'Email or password is incorrect.' });
		createSession(cookies, user.id);
		redirect(303, user.emailVerified ? safeNext(url.searchParams.get('next')) : '/verify-email');
	}
};
