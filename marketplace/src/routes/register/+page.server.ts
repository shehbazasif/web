import { fail, redirect } from '@sveltejs/kit';
import { createSession, issueEmailCode } from '$lib/server/auth';
import { hashPassword } from '$lib/server/crypto';
import { createUser, getUserByEmail } from '$lib/server/users';

export function load({ locals }) {
	if (locals.user) redirect(303, '/');
}

export const actions = {
	default: async ({ request, cookies }) => {
		const form = await request.formData();
		const name = String(form.get('name') ?? '').trim().slice(0, 80);
		const email = String(form.get('email') ?? '').trim().toLowerCase().slice(0, 200);
		const password = String(form.get('password') ?? '');

		const values = { name, email };
		if (name.length < 2) return fail(400, { ...values, error: 'Enter your name.' });
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, { ...values, error: 'Enter a valid email address.' });
		if (password.length < 8 || password.length > 200) return fail(400, { ...values, error: 'Use a password of 8 to 200 characters.' });
		if (getUserByEmail(email)) return fail(400, { ...values, error: 'An account with that email already exists.' });

		const hash = await hashPassword(password);
		let user;
		try {
			user = createUser(name, email, hash);
		} catch {
			// Two sign-ups with the same email at the same moment: the UNIQUE index catches it.
			return fail(400, { ...values, error: 'An account with that email already exists.' });
		}
		issueEmailCode(user);
		createSession(cookies, user.id);
		redirect(303, '/verify-email');
	}
};
