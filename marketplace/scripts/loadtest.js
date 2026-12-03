/**
 * Simulates many people browsing at once. Start the server first (npm start).
 *   node scripts/loadtest.js [url] [connections] [seconds]
 */
import autocannon from 'autocannon';

const url = process.argv[2] || 'http://localhost:3000';
const connections = Number(process.argv[3]) || 1000;
const duration = Number(process.argv[4]) || 15;

const res = await autocannon({
	url,
	connections,
	duration,
	requests: [
		{ path: '/' },
		{ path: '/?category=Electronics' },
		{ path: '/?q=leather' },
		{ path: '/?sort=price-asc&page=1' }
	]
});
console.log(autocannon.printResult(res));
const failed = res.errors + res.timeouts + res.non2xx;
console.log(`${res.requests.total} requests, ${Math.round(res.requests.average)} req/s, p99 latency ${res.latency.p99} ms, ${failed} failed`);
