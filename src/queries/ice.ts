import type { DbExecutor } from '../db.js'
import type { IceEvent } from '../types.js'

export const getIceEvents = async (
  db: DbExecutor,
  connectionId: string
): Promise<readonly IceEvent[]> => {
  const r = await db.all<IceEvent>(
    `SELECT * FROM ice_events
     WHERE connection_id = ?
     ORDER BY timestamp ASC`,
    connectionId
  )
  return r.results
}
