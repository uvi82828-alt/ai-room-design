ALTER TABLE shipsite_contact_messages RENAME TO shipsite_contact_messages_legacy;
CREATE TABLE shipsite_contact_messages (id TEXT PRIMARY KEY, path TEXT NOT NULL, payload TEXT NOT NULL, created_at TEXT NOT NULL);
INSERT INTO shipsite_contact_messages (id, path, payload, created_at)
SELECT id, '/contact/', json_object('name', '', 'email', email, 'message', message), created_at FROM shipsite_contact_messages_legacy;
DROP TABLE shipsite_contact_messages_legacy;
