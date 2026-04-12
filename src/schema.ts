export const ROOM_SESSIONS = `CREATE TABLE IF NOT EXISTS room_sessions (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  ended_at TEXT,
  user_count INTEGER NOT NULL DEFAULT 0
)` as const

export const USER_CONNECTIONS = `CREATE TABLE IF NOT EXISTS user_connections (
  id TEXT PRIMARY KEY,
  room_session_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  nickname TEXT,
  joined_at TEXT NOT NULL DEFAULT (datetime('now')),
  left_at TEXT,
  ip_address TEXT,
  geo_country TEXT,
  geo_city TEXT,
  user_agent TEXT,
  FOREIGN KEY (room_session_id) REFERENCES room_sessions(id)
)` as const

export const ICE_EVENTS = `CREATE TABLE IF NOT EXISTS ice_events (
  id TEXT PRIMARY KEY,
  connection_id TEXT NOT NULL,
  timestamp TEXT NOT NULL DEFAULT (datetime('now')),
  event_type TEXT NOT NULL,
  candidate_type TEXT,
  protocol TEXT,
  ice_state TEXT,
  details TEXT,
  FOREIGN KEY (connection_id) REFERENCES user_connections(id)
)` as const

export const QUALITY_SAMPLES = `CREATE TABLE IF NOT EXISTS quality_samples (
  id TEXT PRIMARY KEY,
  connection_id TEXT NOT NULL,
  timestamp TEXT NOT NULL DEFAULT (datetime('now')),
  rtt_ms REAL,
  jitter_ms REAL,
  packet_loss_pct REAL,
  bitrate_kbps REAL,
  FOREIGN KEY (connection_id) REFERENCES user_connections(id)
)` as const

export const ALL_TABLES = [
  ROOM_SESSIONS,
  USER_CONNECTIONS,
  ICE_EVENTS,
  QUALITY_SAMPLES,
] as const

/**
 * Additive DDL applied after table creation. Each entry is expected
 * to fail with "duplicate column name" on DBs where it already ran —
 * the caller catches and ignores that specific error so the migration
 * is idempotent on any version of the schema, fresh or existing.
 */
export const MIGRATIONS = [
  `ALTER TABLE user_connections ADD COLUMN nickname TEXT`,
] as const

export const initSchema = (run: (query: string) => void): void => {
  for (const ddl of ALL_TABLES) {
    run(ddl)
  }
}
