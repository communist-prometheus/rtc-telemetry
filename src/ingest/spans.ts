import type { DbExecutor } from '../db.js'
import type { Span } from '../types.js'
import { attr, uid } from './helpers.js'

const ingestRoomStart = async (db: DbExecutor, span: Span): Promise<void> => {
  // INSERT OR IGNORE so every peer joining the room can call
  // room.session.start with the same deterministic session id (roomId)
  // and only the first one creates the row.
  await db.run(
    `INSERT OR IGNORE INTO room_sessions (id, room_id, created_at)
     VALUES (?, ?, ?)`,
    span.spanId,
    attr(span.attributes, 'room.id') ?? '',
    span.timestamp
  )
}

const ingestRoomEnd = async (db: DbExecutor, span: Span): Promise<void> => {
  await db.run(
    `UPDATE room_sessions SET ended_at = ?
     WHERE id = ?`,
    span.timestamp,
    attr(span.attributes, 'session.id') ?? span.spanId
  )
}

const ingestUserConnect = async (
  db: DbExecutor,
  span: Span
): Promise<void> => {
  const a = span.attributes
  const sessionId = attr(a, 'session.id') ?? ''

  // D1 can route consecutive POSTs to different replicas before the
  // earlier write replicates, so even with a client-side `await`
  // chain a follow-up user.connect can arrive at an instance that
  // hasn't seen the room.session.start yet — FK constraint fails.
  // Defensive: ensure the parent row exists right here. Idempotent
  // via INSERT OR IGNORE; uses the same id == roomId convention
  // the client uses.
  await db.run(
    `INSERT OR IGNORE INTO room_sessions (id, room_id, created_at)
     VALUES (?, ?, ?)`,
    sessionId,
    sessionId,
    span.timestamp
  )

  await db.run(
    `INSERT INTO user_connections
     (id, room_session_id, user_id, nickname, joined_at,
      ip_address, geo_country, geo_city, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    span.spanId,
    sessionId,
    attr(a, 'user.id') ?? '',
    attr(a, 'nickname'),
    span.timestamp,
    attr(a, 'net.ip'),
    attr(a, 'geo.country'),
    attr(a, 'geo.city'),
    attr(a, 'user_agent')
  )
  await db.run(
    `UPDATE room_sessions
     SET user_count = user_count + 1
     WHERE id = ?`,
    sessionId
  )
}

const ingestUserDisconnect = async (
  db: DbExecutor,
  span: Span
): Promise<void> => {
  await db.run(
    `UPDATE user_connections SET left_at = ?
     WHERE id = ?`,
    span.timestamp,
    attr(span.attributes, 'connection.id') ?? span.spanId
  )
}

const ingestIceEvent = async (db: DbExecutor, span: Span): Promise<void> => {
  const a = span.attributes
  await db.run(
    `INSERT INTO ice_events
     (id, connection_id, timestamp, event_type,
      candidate_type, protocol, ice_state, details)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    uid(),
    attr(a, 'connection.id') ?? '',
    span.timestamp,
    attr(a, 'ice.event_type') ?? '',
    attr(a, 'ice.candidate_type'),
    attr(a, 'ice.protocol'),
    attr(a, 'ice.state'),
    attr(a, 'ice.details')
  )
}

const spanRoutes: Record<
  Span['name'],
  (db: DbExecutor, span: Span) => Promise<void>
> = {
  'room.session.start': ingestRoomStart,
  'room.session.end': ingestRoomEnd,
  'user.connect': ingestUserConnect,
  'user.disconnect': ingestUserDisconnect,
  'ice.event': ingestIceEvent,
}

export const ingestSpan = async (
  db: DbExecutor,
  span: Span
): Promise<void> => {
  const handler = spanRoutes[span.name]
  if (handler) await handler(db, span)
}
