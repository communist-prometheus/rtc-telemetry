import type { Context } from 'hono'
import type { DbExecutor } from '../db.js'
import { ingestSpan } from '../ingest.js'
import type { Span } from '../types.js'

type Env = { readonly Variables: { readonly db: DbExecutor } }

export const handleTraces = async (c: Context<Env>) => {
  const body = await c.req.json<{
    readonly spans: readonly Span[]
  }>()
  for (const span of body.spans) {
    await ingestSpan(c.var.db, span)
  }
  return c.json({ accepted: body.spans.length })
}
