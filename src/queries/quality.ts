import type { DbExecutor } from '../db.js'
import type {
  QualitySample,
  TimeRange,
} from '../types.js'

export const getQualitySamples = (
  db: DbExecutor,
  connectionId: string,
  range?: TimeRange
): readonly QualitySample[] => {
  if (range) {
    return db.all<QualitySample>(
      `SELECT * FROM quality_samples
       WHERE connection_id = ?
         AND timestamp >= ?
         AND timestamp <= ?
       ORDER BY timestamp ASC`,
      connectionId,
      range.from,
      range.to
    ).results
  }

  return db.all<QualitySample>(
    `SELECT * FROM quality_samples
     WHERE connection_id = ?
     ORDER BY timestamp ASC`,
    connectionId
  ).results
}
