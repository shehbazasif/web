import { q } from '$lib/server/db';

/** For load balancers and uptime monitors. */
export function GET() {
	q('SELECT 1').get();
	return new Response('ok', { headers: { 'cache-control': 'no-store' } });
}
