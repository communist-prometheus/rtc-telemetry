import type { DbExecutor } from '../db.js'
import type { UserConnection } from '../types.js'

export const getUserConnections = (
  db: DbExecutor,
  roomSessionId: string
): readonly UserConnection[] =>
  db.all<UserConnection>(
    `SELECT * FROM user_connections
     WHERE room_session_id = ?
     ORDER BY joined_at DESC`,
    roomSessionId
  ).results
