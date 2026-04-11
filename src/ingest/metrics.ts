import type { DbExecutor } from '../db.js'
import type { MetricSample } from '../types.js'
import { uid } from './helpers.js'

export const ingestMetric = (
  db: DbExecutor,
  metric: MetricSample
): void => {
  db.run(
    `INSERT INTO quality_samples
     (id, connection_id, timestamp,
      rtt_ms, jitter_ms, packet_loss_pct,
      bitrate_kbps)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    uid(),
    metric.connectionId,
    metric.timestamp,
    metric.rttMs,
    metric.jitterMs,
    metric.packetLossPct,
    metric.bitrateKbps
  )
}
