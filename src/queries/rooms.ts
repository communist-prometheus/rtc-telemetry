import type { DbExecutor } from '../db.js'
import type { RoomFilters, RoomSession } from '../types.js'

export const getRoomSessions = async (
  db: DbExecutor,
  filters: RoomFilters = {}
): Promise<readonly RoomSession[]> => {
  const limit = filters.limit ?? 50
  const offset = filters.offset ?? 0

  if (filters.roomId) {
    const r = await db.all<RoomSession>(
      `SELECT * FROM room_sessions
       WHERE room_id = ?
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      filters.roomId,
      limit,
      offset
    )
    return r.results
  }

  const r = await db.all<RoomSession>(
    `SELECT * FROM room_sessions
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`,
    limit,
    offset
  )
  return r.results
}
