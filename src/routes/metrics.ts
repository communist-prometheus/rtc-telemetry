import type { Context } from 'hono'
import type { DbExecutor } from '../db.js'
import { ingestMetric } from '../ingest.js'
import type { MetricSample } from '../types.js'

type Env = { readonly Variables: { readonly db: DbExecutor } }

export const handleMetrics = async (c: Context<Env>) => {
  const body = await c.req.json<{
    readonly metrics: readonly MetricSample[]
  }>()
  for (const metric of body.metrics) {
    await ingestMetric(c.var.db, metric)
  }
  return c.json({ accepted: body.metrics.length })
}
