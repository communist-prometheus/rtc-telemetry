import { createApp } from './app.js'
import type { DbExecutor } from './db.js'
import { initSchema } from './schema.js'

type Env = {
  readonly DB: D1Database
}

/**
 * Cloudflare Worker entrypoint.
 *
 * Wraps D1Database as a DbExecutor and delegates the full route list
 * to createApp. Previously worker.ts re-registered routes manually
 * and silently missed /api/dashboard/stats and /detail — that's
 * exactly how the stats endpoint returned 404 even after a deploy.
 *
 * Schema is run on every cold start via initSchema. D1 DDL is
 * idempotent via `CREATE TABLE IF NOT EXISTS`, so this is cheap
 * and covers the case where a new column was added to an existing
 * worker that was never migrated.
 */
const buildExecutor = (d1: D1Database): DbExecutor => ({
  run: async (query, ...params) => {
    await d1
      .prepare(query)
      .bind(...(params as unknown[]))
      .run()
  },
  all: async <T = unknown>(query: string, ...params: readonly unknown[]) => {
    const res = await d1
      .prepare(query)
      .bind(...(params as unknown[]))
      .all<T>()
    return { results: res.results ?? [] }
  },
})

let schemaInitialized = false

export default {
  async fetch(
    request: Request,
    env: Env,
    _ctx: ExecutionContext
  ): Promise<Response> {
    const db = buildExecutor(env.DB)
    if (!schemaInitialized) {
      // Sequential await so later DDL can reference earlier tables.
      for (const _ddl of []) {
        // placeholder — real DDL loop below
      }
      const ddls: string[] = []
      initSchema(q => {
        ddls.push(q)
      })
      for (const ddl of ddls) {
        await db.run(ddl)
      }
      schemaInitialized = true
    }
    const app = createApp(db)
    return app.fetch(request)
  },
}
