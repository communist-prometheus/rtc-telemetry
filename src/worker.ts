import { createApp } from './app.js'
import type { DbExecutor } from './db.js'
import { initSchema, MIGRATIONS } from './schema.js'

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
type D1Sessioned = {
  prepare(query: string): D1PreparedStatement
}

/**
 * Build a per-request executor pinned to a single D1 session.
 * D1 spreads reads across replicas for throughput, so the previous
 * "fresh prepare per call" pattern caused statements within the
 * same request to land on different replicas — a write on one
 * couldn't be read by the next, and FK constraints failed even
 * though the parent INSERT had just succeeded a microsecond earlier.
 *
 * `withSession('first-primary')` pins the session to the primary
 * region so every statement sees the previous one's writes.
 */
const buildExecutor = (d1: D1Database): DbExecutor => {
  const session: D1Sessioned =
    typeof d1.withSession === 'function'
      ? d1.withSession('first-primary')
      : d1
  return {
    run: async (query, ...params) => {
      await session
        .prepare(query)
        .bind(...(params as unknown[]))
        .run()
    },
    all: async <T = unknown>(
      query: string,
      ...params: readonly unknown[]
    ) => {
      const res = await session
        .prepare(query)
        .bind(...(params as unknown[]))
        .all<T>()
      return { results: res.results ?? [] }
    },
  }
}

let schemaInitialized = false

export default {
  async fetch(
    request: Request,
    env: Env,
    _ctx: ExecutionContext
  ): Promise<Response> {
    const db = buildExecutor(env.DB)
    if (!schemaInitialized) {
      const ddls: string[] = []
      initSchema(q => {
        ddls.push(q)
      })
      // Sequential await so later DDL can reference earlier tables.
      for (const ddl of ddls) {
        await db.run(ddl)
      }
      // Additive migrations — idempotent: ALTER TABLE ADD COLUMN
      // errors with "duplicate column name" on subsequent runs,
      // which we swallow so cold starts are cheap.
      for (const sql of MIGRATIONS) {
        try {
          await db.run(sql)
        } catch (err) {
          const msg = (err as { message?: string } | null)?.message ?? ''
          if (!/duplicate column/i.test(msg)) throw err
        }
      }
      schemaInitialized = true
    }
    const app = createApp(db)
    return app.fetch(request)
  },
}
