import type { DbExecutor } from '../db.js'
import type { Span } from '../types.js'
import { attr, uid } from './helpers.js'

const ingestRoomStart = (db: DbExecutor, span: Span): void => {
  // INSERT OR IGNORE so every peer joining the room can call
  // room.session.start with the same deterministic session id (roomId)
  // and only the first one creates the row.
  db.run(
    `INSERT OR IGNORE INTO room_sessions (id, room_id, created_at)
     VALUES (?, ?, ?)`,
    span.spanId,
    attr(span.attributes, 'room.id') ?? '',
    span.timestamp
  )
}

const ingestRoomEnd = (db: DbExecutor, span: Span): void => {
  db.run(
    `UPDATE room_sessions SET ended_at = ?
     WHERE id = ?`,
    span.timestamp,
    attr(span.attributes, 'session.id') ?? span.spanId
  )
}

const ingestUserConnect = (db: DbExecutor, span: Span): void => {
  const a = span.attributes
  db.run(
    `INSERT INTO user_connections
     (id, room_session_id, user_id, nickname, joined_at,
      ip_address, geo_country, geo_city, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    span.spanId,
    attr(a, 'session.id') ?? '',
    attr(a, 'user.id') ?? '',
    attr(a, 'nickname'),
    span.timestamp,
    attr(a, 'net.ip'),
    attr(a, 'geo.country'),
    attr(a, 'geo.city'),
    attr(a, 'user_agent')
  )
  db.run(
    `UPDATE room_sessions
     SET user_count = user_count + 1
     WHERE id = ?`,
    attr(a, 'session.id') ?? ''
  )
}

const ingestUserDisconnect = (db: DbExecutor, span: Span): void => {
  db.run(
    `UPDATE user_connections SET left_at = ?
     WHERE id = ?`,
    span.timestamp,
    attr(span.attributes, 'connection.id') ?? span.spanId
  )
}

const ingestIceEvent = (db: DbExecutor, span: Span): void => {
  const a = span.attributes
  db.run(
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

const spanRoutes: Record<Span['name'], (db: DbExecutor, span: Span) => void> =
  {
    'room.session.start': ingestRoomStart,
    'room.session.end': ingestRoomEnd,
    'user.connect': ingestUserConnect,
    'user.disconnect': ingestUserDisconnect,
    'ice.event': ingestIceEvent,
  }

export const ingestSpan = (db: DbExecutor, span: Span): void => {
  const handler = spanRoutes[span.name]
  if (handler) handler(db, span)
}
