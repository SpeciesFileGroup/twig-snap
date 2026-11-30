/**
 * The app's database schema: one SQL string per change, applied in order (see openDatabase).
 * Append new ones at the end; never edit or remove one once the app is released.
 */
export const MIGRATIONS: readonly string[] = [
  // photos: JSON array of stored photos (see features/records/data/repository); remote: JSON, see RecordRemote
  `CREATE TABLE records (
     id            TEXT PRIMARY KEY NOT NULL,
     identifier    TEXT NOT NULL,
     format        TEXT NOT NULL,
     created_at    INTEGER NOT NULL,
     photos        TEXT NOT NULL DEFAULT '[]',
     transcription TEXT NOT NULL DEFAULT '',
     sync_status   TEXT NOT NULL DEFAULT 'pending',
     sync_error    TEXT,
     sync_attempts INTEGER NOT NULL DEFAULT 0,
     synced_at     INTEGER,
     remote        TEXT
   );
   CREATE INDEX records_sync_status ON records (sync_status);
   CREATE INDEX records_identifier ON records (identifier, format);`,
]
