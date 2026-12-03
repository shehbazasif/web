import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { building } from '$app/environment';
import { env } from '$env/dynamic/private';
import { MIGRATIONS } from './schema';
import { seed } from './seed';

export const DATA_DIR = path.resolve(env.DATA_DIR || '.data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
if (!building) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/**
 * One connection per process. better-sqlite3 is synchronous, which is the
 * fastest way to use SQLite from Node: queries take microseconds, so there is
 * no pool or callback overhead. To use every CPU, `server.js` runs one process
 * per core; WAL mode lets all of them read at once while writes take turns.
 */
// During `vite build` SvelteKit imports server modules to analyse them; use a throwaway in-memory DB then.
export const sql = new Database(building ? ':memory:' : path.join(DATA_DIR, 'marketplace.db'));
sql.pragma('journal_mode = WAL'); // readers never block the writer, and vice versa
sql.pragma('synchronous = NORMAL'); // safe with WAL, far fewer fsyncs
sql.pragma('busy_timeout = 5000'); // wait for another process's write instead of failing
sql.pragma('foreign_keys = ON');
sql.pragma('cache_size = -32000'); // 32 MB page cache per process
sql.pragma('temp_store = MEMORY');
sql.pragma('mmap_size = 268435456'); // 256 MB memory-mapped reads

const statements = new Map<string, Database.Statement>();

/** Prepared statements are compiled once per process and reused. */
export function q<Row = unknown>(text: string) {
	let s = statements.get(text);
	if (!s) {
		s = sql.prepare(text);
		statements.set(text, s);
	}
	return s as Database.Statement<unknown[], Row>;
}

/** Run `fn` in a write transaction (BEGIN IMMEDIATE), rolled back if it throws. */
export function tx<T>(fn: () => T): T {
	return sql.transaction(fn).immediate();
}

export function newId(prefix: string) {
	return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

// Migrate + seed. BEGIN IMMEDIATE means that when several worker processes boot
// together, one does the work and the rest wait, then see it's already done.
tx(() => {
	const version = sql.pragma('user_version', { simple: true }) as number;
	for (let i = version; i < MIGRATIONS.length; i++) {
		sql.exec(MIGRATIONS[i]);
		sql.pragma(`user_version = ${i + 1}`);
	}
	if (!sql.prepare('SELECT 1 FROM users LIMIT 1').get()) seed();
});

/** Housekeeping that should run in one process only. */
export function cleanup() {
	q('DELETE FROM sessions WHERE expires < ?').run(Date.now());
	sql.pragma('optimize');
}
