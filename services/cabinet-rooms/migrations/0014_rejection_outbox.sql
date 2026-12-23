CREATE TABLE rejection_outbox(id TEXT PRIMARY KEY, payload TEXT NOT NULL, due INTEGER NOT NULL DEFAULT 0);
CREATE INDEX rejection_outbox_due ON rejection_outbox(due);
