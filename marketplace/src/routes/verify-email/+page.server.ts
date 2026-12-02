import { fail, redirect } from '@sveltejs/kit';
import { checkEmailCode, DEMO_MODE, issueEmailCode, requireUser } from '$lib/server/auth';

function safeNext(next: string | null) {
	return next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

export function load(event) {
	const user = requireUser(event);
	if (user.emailVerified) redirect(303, safeNext(event.url.searchParams.get('next')));
	if (!user.emailCode || (user.emailCodeExpires ?? 0) < Date.now()) issueEmailCode(user);
	return {
		email: user.email,
		// No email provider is wired up, so in demo mode we show the "inbox" on screen.
		demoCode: DEMO_MODE ? user.emailCode : null
	};
}

export const actions = {
	verify: async (event) => {
		const user = requireUser(event);
		const code = String((await event.request.formData()).get('code') ?? '');
		const problem = checkEmailCode(user, code);
		if (problem) return fail(400, { error: problem });
		redirect(303, safeNext(event.url.searchParams.get('next')));
	},
	resend: async (event) => {
		const user = requireUser(event);
		issueEmailCode(user);
		return { resent: true };
	}
};
