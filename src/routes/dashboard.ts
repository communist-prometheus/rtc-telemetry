import type { Context } from 'hono'
import type { DbExecutor } from '../db.js'
import type { RoomFilters, TimeRange } from '../types.js'
import {
  getIceEvents,
  getQualitySamples,
  getRoomSessions,
  getUserConnections,
} from '../queries.js'

type Env = {
  readonly Variables: { readonly db: DbExecutor }
}

export const handleRooms = (c: Context<Env>) => {
  const filters: RoomFilters = {
    limit: Number(c.req.query('limit') ?? '50'),
    offset: Number(c.req.query('offset') ?? '0'),
    roomId: c.req.query('roomId'),
  }
  return c.json(getRoomSessions(c.var.db, filters))
}

export const handleConnections = (
  c: Context<Env>
) => {
  const roomId = c.req.param('roomId') ?? ''
  return c.json(
    getUserConnections(c.var.db, roomId)
  )
}

export const handleIceEvents = (
  c: Context<Env>
) => {
  const id = c.req.param('id') ?? ''
  return c.json(getIceEvents(c.var.db, id))
}

export const handleQuality = (c: Context<Env>) => {
  const id = c.req.param('id') ?? ''
  const from = c.req.query('from')
  const to = c.req.query('to')
  const range: TimeRange | undefined =
    from && to ? { from, to } : undefined
  return c.json(
    getQualitySamples(c.var.db, id, range)
  )
}
