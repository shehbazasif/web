/**
 * Production entry point: runs one server process per CPU core.
 *
 * Node runs JavaScript on a single thread, so one process can only use one
 * core. The cluster module starts a worker per core; they share port 3000 and
 * the operating system spreads incoming connections across them. SQLite in WAL
 * mode lets all workers read at the same time.
 *
 * If a worker crashes it is replaced, and the others keep serving meanwhile.
 *
 *   WEB_CONCURRENCY=4 node server.js   # choose the worker count (default: all cores)
 */
import cluster from 'node:cluster';
import os from 'node:os';

process.env.BODY_SIZE_LIMIT ??= '8M'; // photo and ID uploads are up to 5 MB
process.env.SHUTDOWN_TIMEOUT ??= '15'; // seconds to finish in-flight requests on deploy

// SvelteKit needs the public address to accept form posts. When running on your
// own computer without one, assume http://localhost. On a real host, set ORIGIN.
if (!process.env.ORIGIN && process.env.NODE_ENV !== 'production') {
	process.env.ORIGIN = `http://localhost:${process.env.PORT || 3000}`;
}

const workers = Math.max(1, Number(process.env.WEB_CONCURRENCY) || os.availableParallelism());

if (cluster.isPrimary && workers > 1) {
	console.log(`[server] Starting ${workers} workers on port ${process.env.PORT || 3000}`);
	let stopping = false;
	const start = (index) => {
		const w = cluster.fork({ WORKER_INDEX: String(index) });
		w.on('exit', (code, signal) => {
			if (stopping) return;
			console.error(`[server] Worker ${index} exited (${signal || code}); restarting`);
			setTimeout(() => start(index), 1000);
		});
	};
	for (let i = 0; i < workers; i++) start(i);

	for (const sig of ['SIGTERM', 'SIGINT']) {
		process.on(sig, () => {
			stopping = true;
			for (const w of Object.values(cluster.workers ?? {})) w?.process.kill(sig);
		});
	}
} else {
	await import('./build/index.js');
}
