import type { PublicUser } from '$lib/server/db';

declare global {
	namespace App {
		interface Locals {
			user: PublicUser | null;
			sessionId: string | null;
		}
	}
}

export {};
