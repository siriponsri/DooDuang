CREATE TABLE rights_receipts(digest TEXT PRIMARY KEY,author TEXT NOT NULL,statement TEXT NOT NULL,approved_at INTEGER NOT NULL);
CREATE INDEX expiry_sessions ON admin_sessions(expires);
