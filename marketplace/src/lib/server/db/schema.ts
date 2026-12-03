/**
 * Ordered migrations. Each runs once; PRAGMA user_version records how many
 * have been applied. Never edit a migration that has shipped: add a new one.
 */
export const MIGRATIONS: string[] = [
	/* 1: initial schema */ `
	CREATE TABLE users (
		id               TEXT PRIMARY KEY,
		name             TEXT NOT NULL,
		email            TEXT NOT NULL UNIQUE COLLATE NOCASE,
		password_hash    TEXT NOT NULL,
		role             TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
		email_verified   INTEGER NOT NULL DEFAULT 0,
		email_code       TEXT,
		email_code_expires INTEGER,
		seller_status    TEXT NOT NULL DEFAULT 'none' CHECK (seller_status IN ('none','pending','verified','rejected')),
		created_at       INTEGER NOT NULL
	);

	CREATE TABLE sessions (
		id       TEXT PRIMARY KEY,
		user_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		expires  INTEGER NOT NULL
	);
	CREATE INDEX sessions_expires ON sessions(expires);
	CREATE INDEX sessions_user ON sessions(user_id);

	CREATE TABLE verifications (
		id            TEXT PRIMARY KEY,
		user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		full_name     TEXT NOT NULL,
		phone         TEXT NOT NULL,
		id_type       TEXT NOT NULL CHECK (id_type IN ('national_id','passport','driving_license')),
		id_number     TEXT NOT NULL,
		address       TEXT NOT NULL,
		document_file TEXT,
		status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
		review_note   TEXT,
		submitted_at  INTEGER NOT NULL,
		reviewed_at   INTEGER
	);
	CREATE INDEX verifications_status ON verifications(status, submitted_at);
	CREATE INDEX verifications_user ON verifications(user_id, submitted_at);
	CREATE INDEX verifications_document ON verifications(document_file) WHERE document_file IS NOT NULL;

	CREATE TABLE currencies (
		code        TEXT PRIMARY KEY,
		usd_rate    REAL NOT NULL CHECK (usd_rate > 0),
		updated_at  INTEGER NOT NULL
	);

	CREATE TABLE listings (
		id              TEXT PRIMARY KEY,
		seller_id       TEXT NOT NULL REFERENCES users(id),
		title           TEXT NOT NULL,
		description     TEXT NOT NULL,
		price_minor     INTEGER NOT NULL CHECK (price_minor > 0),
		currency        TEXT NOT NULL REFERENCES currencies(code),
		-- Price normalised to US cents so we can filter and sort across currencies.
		price_usd_minor INTEGER NOT NULL,
		category        TEXT NOT NULL,
		condition       TEXT NOT NULL,
		location        TEXT NOT NULL,
		stock           INTEGER NOT NULL CHECK (stock >= 0),
		image           TEXT,
		status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','removed')),
		created_at      INTEGER NOT NULL
	);
	CREATE INDEX listings_browse   ON listings(status, created_at DESC);
	CREATE INDEX listings_category ON listings(status, category, created_at DESC);
	CREATE INDEX listings_price    ON listings(status, price_usd_minor);
	CREATE INDEX listings_seller   ON listings(seller_id, status);
	CREATE INDEX listings_currency ON listings(currency);

	-- Full-text search index kept in sync by triggers.
	CREATE VIRTUAL TABLE listings_fts USING fts5(title, description, category, content='listings', content_rowid='rowid', tokenize='porter unicode61');
	CREATE TRIGGER listings_ai AFTER INSERT ON listings BEGIN
		INSERT INTO listings_fts(rowid, title, description, category) VALUES (new.rowid, new.title, new.description, new.category);
	END;
	CREATE TRIGGER listings_ad AFTER DELETE ON listings BEGIN
		INSERT INTO listings_fts(listings_fts, rowid, title, description, category) VALUES ('delete', old.rowid, old.title, old.description, old.category);
	END;
	CREATE TRIGGER listings_au AFTER UPDATE OF title, description, category ON listings BEGIN
		INSERT INTO listings_fts(listings_fts, rowid, title, description, category) VALUES ('delete', old.rowid, old.title, old.description, old.category);
		INSERT INTO listings_fts(rowid, title, description, category) VALUES (new.rowid, new.title, new.description, new.category);
	END;

	CREATE TABLE cart_items (
		user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
		qty        INTEGER NOT NULL CHECK (qty > 0),
		PRIMARY KEY (user_id, listing_id)
	) WITHOUT ROWID;

	CREATE TABLE orders (
		id               TEXT PRIMARY KEY,
		buyer_id         TEXT NOT NULL REFERENCES users(id),
		seller_id        TEXT NOT NULL REFERENCES users(id),
		currency         TEXT NOT NULL,
		total_minor      INTEGER NOT NULL,
		shipping_name    TEXT NOT NULL,
		shipping_address TEXT NOT NULL,
		payment_method   TEXT NOT NULL CHECK (payment_method IN ('cod','card')),
		status           TEXT NOT NULL CHECK (status IN ('paid','shipped','delivered','cancelled')),
		created_at       INTEGER NOT NULL,
		updated_at       INTEGER NOT NULL
	);
	CREATE INDEX orders_buyer  ON orders(buyer_id, created_at DESC);
	CREATE INDEX orders_seller ON orders(seller_id, created_at DESC);

	CREATE TABLE order_items (
		order_id         TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
		listing_id       TEXT NOT NULL,
		title            TEXT NOT NULL,
		unit_price_minor INTEGER NOT NULL,
		-- What the seller asked, in the seller's currency, for the record.
		list_price_minor INTEGER NOT NULL,
		list_currency    TEXT NOT NULL,
		qty              INTEGER NOT NULL CHECK (qty > 0)
	);
	CREATE INDEX order_items_order ON order_items(order_id);
	CREATE INDEX order_items_listing ON order_items(listing_id);

	CREATE TABLE reviews (
		id         TEXT PRIMARY KEY,
		order_id   TEXT NOT NULL UNIQUE REFERENCES orders(id),
		seller_id  TEXT NOT NULL REFERENCES users(id),
		buyer_id   TEXT NOT NULL REFERENCES users(id),
		rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
		comment    TEXT NOT NULL DEFAULT '',
		created_at INTEGER NOT NULL
	);
	CREATE INDEX reviews_seller ON reviews(seller_id, created_at DESC);
	`,

	/* 2: partial indexes over live (active, in-stock) listings only — smaller, and they cover browse counts */ `
	DROP INDEX listings_category;
	DROP INDEX listings_price;
	CREATE INDEX listings_live_new   ON listings(created_at DESC)           WHERE status = 'active' AND stock > 0;
	CREATE INDEX listings_live_cat   ON listings(category, created_at DESC) WHERE status = 'active' AND stock > 0;
	CREATE INDEX listings_live_price ON listings(price_usd_minor)           WHERE status = 'active' AND stock > 0;
	ANALYZE;
	`
];
