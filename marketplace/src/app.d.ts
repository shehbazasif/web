import type { PublicUser } from '$lib/server/types';

declare global {
	namespace App {
		interface Locals {
			user: PublicUser | null;
			sessionId: string | null;
			/** The currency prices are shown in for this viewer. */
			currency: string;
			/** True when picked from region, false when the viewer chose it. */
			currencyAuto: boolean;
		}
	}
}

export {};
