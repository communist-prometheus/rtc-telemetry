import { serve } from '@hono/node-server'
import Database from 'better-sqlite3'
import type { DbExecutor } from './db.js'
import { initSchema } from './schema.js'
import { createApp } from './app.js'

const sqlite = new Database(':memory:')
sqlite.pragma('journal_mode = WAL')

const db: DbExecutor = {
  run: (query, ...params) => {
    sqlite.prepare(query).run(...params)
  },
  all: <T = unknown>(query: string, ...params: readonly unknown[]) => ({
    results: sqlite.prepare(query).all(...params) as T[],
  }),
}

initSchema(q => db.run(q))

const app = createApp(db)

const port = Number(process.env.PORT ?? '8788')

serve({ fetch: app.fetch, port }, info => {
  console.log(
    `[rtc-telemetry] listening on :${info.port}`
  )
})
