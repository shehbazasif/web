import { redirect } from '@sveltejs/kit';
import { destroySession } from '$lib/server/auth';

export function load() {
	redirect(303, '/');
}

export const actions = {
	default: ({ cookies, locals }) => {
		destroySession(cookies, locals.sessionId);
		redirect(303, '/');
	}
};
