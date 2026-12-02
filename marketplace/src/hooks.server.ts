import type { Handle } from '@sveltejs/kit';
import { SESSION_COOKIE } from '$lib/server/auth';
import { db, toPublic } from '$lib/server/db';

export const handle: Handle = async ({ event, resolve }) => {
	const sid = event.cookies.get(SESSION_COOKIE) ?? null;
	const session = sid ? db.sessions.find((s) => s.id === sid && s.expires > Date.now()) : undefined;
	const user = session ? db.users.find((u) => u.id === session.userId) : undefined;

	event.locals.sessionId = session ? session.id : null;
	event.locals.user = user ? toPublic(user) : null;

	return resolve(event);
};
