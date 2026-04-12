import type { DbExecutor } from '../db.js'
import type { QualitySample, TimeRange } from '../types.js'

export const getQualitySamples = async (
  db: DbExecutor,
  connectionId: string,
  range?: TimeRange
): Promise<readonly QualitySample[]> => {
  if (range) {
    const r = await db.all<QualitySample>(
      `SELECT * FROM quality_samples
       WHERE connection_id = ?
         AND timestamp >= ?
         AND timestamp <= ?
       ORDER BY timestamp ASC`,
      connectionId,
      range.from,
      range.to
    )
    return r.results
  }

  const r = await db.all<QualitySample>(
    `SELECT * FROM quality_samples
     WHERE connection_id = ?
     ORDER BY timestamp ASC`,
    connectionId
  )
  return r.results
}
