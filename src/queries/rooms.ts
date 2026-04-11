import type { DbExecutor } from '../db.js'
import type {
  RoomFilters,
  RoomSession,
} from '../types.js'

export const getRoomSessions = (
  db: DbExecutor,
  filters: RoomFilters = {}
): readonly RoomSession[] => {
  const limit = filters.limit ?? 50
  const offset = filters.offset ?? 0

  if (filters.roomId) {
    return db.all<RoomSession>(
      `SELECT * FROM room_sessions
       WHERE room_id = ?
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      filters.roomId,
      limit,
      offset
    ).results
  }

  return db.all<RoomSession>(
    `SELECT * FROM room_sessions
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`,
    limit,
    offset
  ).results
}
