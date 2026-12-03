import { redirect } from '@sveltejs/kit';
import { isCurrency } from '$lib/currency';
import { safeNext } from '$lib/server/auth';
import { CURRENCY_COOKIE } from '$lib/server/region';

export function load() {
	redirect(303, '/');
}

export const actions = {
	default: async ({ request, cookies }) => {
		const form = await request.formData();
		const code = form.get('currency');
		if (code === 'auto') cookies.delete(CURRENCY_COOKIE, { path: '/' });
		else if (isCurrency(code)) cookies.set(CURRENCY_COOKIE, code, { path: '/', httpOnly: false, sameSite: 'lax', secure: false, maxAge: 365 * 86400 });
		redirect(303, safeNext(String(form.get('next') ?? '/')));
	}
};
