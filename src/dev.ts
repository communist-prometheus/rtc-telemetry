import { serve } from '@hono/node-server'
import Database from 'better-sqlite3'
import { createApp } from './app.js'
import type { DbExecutor } from './db.js'
import { initSchema } from './schema.js'

const sqlite = new Database(':memory:')
sqlite.pragma('journal_mode = WAL')

const db: DbExecutor = {
  run: async (query, ...params) => {
    sqlite.prepare(query).run(...params)
  },
  all: async <T = unknown>(query: string, ...params: readonly unknown[]) => ({
    results: sqlite.prepare(query).all(...params) as T[],
  }),
}

// initSchema is sync — call prepared statements directly since
// the better-sqlite3 handle is synchronous.
initSchema(q => {
  sqlite.prepare(q).run()
})

const app = createApp(db)

const port = Number(process.env.PORT ?? '8788')

serve({ fetch: app.fetch, port }, info => {
  console.log(`[rtc-telemetry] listening on :${info.port}`)
})
