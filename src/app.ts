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

  // Temporary: show route handler errors in the response body so we
  // can see exactly which D1 statement is throwing in prod. Will
  // revert once the pipeline is verified end-to-end.
  app.onError((err, c) => {
    console.error('telemetry error', err)
    return c.json(
      {
        error: (err as { message?: string } | null)?.message ?? 'unknown',
        stack: (err as { stack?: string } | null)?.stack ?? '',
      },
      500
    )
  })

  return app
}
