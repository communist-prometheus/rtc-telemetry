import type { DbExecutor } from '../db.js'
import type { UserConnection } from '../types.js'

export const getUserConnections = async (
  db: DbExecutor,
  roomSessionId: string
): Promise<readonly UserConnection[]> => {
  const r = await db.all<UserConnection>(
    `SELECT * FROM user_connections
     WHERE room_session_id = ?
     ORDER BY joined_at DESC`,
    roomSessionId
  )
  return r.results
}
