import type { DbExecutor } from '../db.js'
import type { IceEvent } from '../types.js'

export const getIceEvents = (
  db: DbExecutor,
  connectionId: string
): readonly IceEvent[] =>
  db.all<IceEvent>(
    `SELECT * FROM ice_events
     WHERE connection_id = ?
     ORDER BY timestamp ASC`,
    connectionId
  ).results
