import { Hono } from 'hono'
import { cors } from 'hono/cors'
import {
  handleConnections,
  handleIceEvents,
  handleQuality,
  handleRooms,
} from './routes/dashboard.js'
import { handleMetrics } from './routes/metrics.js'
import { handleTraces } from './routes/traces.js'

type Env = {
  readonly DB: D1Database
}

const app = new Hono<{ Bindings: Env }>()

app.use('/*', cors())

app.use('/*', async (c, next) => {
  c.set('db', {
    run: (q: string, ...p: unknown[]) =>
      c.env.DB.prepare(q)
        .bind(...p)
        .run(),
    all: (q: string, ...p: unknown[]) =>
      c.env.DB.prepare(q)
        .bind(...p)
        .all(),
  })
  await next()
})

app.post('/v1/traces', handleTraces)
app.post('/v1/metrics', handleMetrics)
app.get('/api/dashboard/rooms', handleRooms)
app.get('/api/dashboard/rooms/:roomId/connections', handleConnections)
app.get('/api/dashboard/connections/:id/ice-events', handleIceEvents)
app.get('/api/dashboard/connections/:id/quality', handleQuality)
app.get('/health', c => c.json({ status: 'ok' }))

export default app
