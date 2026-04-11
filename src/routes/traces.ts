import type { Context } from 'hono'
import type { DbExecutor } from '../db.js'
import type { Span } from '../types.js'
import { ingestSpan } from '../ingest.js'

type Env = { readonly Variables: { readonly db: DbExecutor } }

export const handleTraces = async (c: Context<Env>) => {
  const body = await c.req.json<{
    readonly spans: readonly Span[]
  }>()
  for (const span of body.spans) {
    ingestSpan(c.var.db, span)
  }
  return c.json({ accepted: body.spans.length })
}
