import { Hono } from 'hono'
import { cors } from 'hono/cors'
import type { DbExecutor } from './db.js'
import {
  handleConnections,
  handleIceEvents,
  handleQuality,
  handleRoomDetail,
  handleRooms,
  handleStats,
} from './routes/dashboard.js'
import { handleMetrics } from './routes/metrics.js'
import { handleTraces } from './routes/traces.js'

type AppEnv = {
  readonly Variables: { readonly db: DbExecutor }
}

export const createApp = (db: DbExecutor) => {
  const app = new Hono<AppEnv>()

  app.use('/*', cors())
  app.use('/*', async (c, next) => {
    c.set('db', db)
    await next()
  })

  app.post('/v1/traces', handleTraces)
  app.post('/v1/metrics', handleMetrics)

  app.get('/api/dashboard/stats', handleStats)
  app.get('/api/dashboard/rooms', handleRooms)
  app.get('/api/dashboard/rooms/:roomId/detail', handleRoomDetail)
  app.get('/api/dashboard/rooms/:roomId/connections', handleConnections)
  app.get('/api/dashboard/connections/:id/ice-events', handleIceEvents)
  app.get('/api/dashboard/connections/:id/quality', handleQuality)

  app.get('/health', c =>
    c.json({
      status: 'ok',
      service: 'rtc-telemetry',
    })
  )

  /* Debug: dump the actual column list for every table so we can
     verify the migration landed in prod. Cheap, read-only. */
  app.get('/debug/schema', async c => {
    const tables = [
      'room_sessions',
      'user_connections',
      'ice_events',
      'quality_samples',
    ] as const
    const result: Record<string, unknown> = {}
    for (const t of tables) {
      try {
        const r = await c.var.db.all<{
          cid: number
          name: string
          type: string
          notnull: number
          pk: number
        }>(`PRAGMA table_info(${t})`)
        result[t] = r.results
      } catch (err) {
        result[t] = {
          error:
            (err as { message?: string } | null)?.message ??
            'unknown',
        }
      }
    }
    return c.json(result)
  })

  /* Debug: attempt a single user.connect INSERT with a known-good
     row and return the exact error if it fails. */
  app.get('/debug/try-connect', async c => {
    try {
      await c.var.db.run(
        `INSERT INTO user_connections
         (id, room_session_id, user_id, nickname, joined_at,
          ip_address, geo_country, geo_city, user_agent)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        'debug-probe-' + String(Date.now()),
        'nonexistent',
        'u-debug',
        'ProbeNick',
        new Date().toISOString(),
        null,
        null,
        null,
        'probe'
      )
      return c.json({ ok: true })
    } catch (err) {
      return c.json({
        ok: false,
        error:
          (err as { message?: string } | null)?.message ?? 'unknown',
      })
    }
  })

  return app
}
