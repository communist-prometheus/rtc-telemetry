import type { Context } from 'hono'
import type { DbExecutor } from '../db.js'
import {
  getDashboardStats,
  getIceEvents,
  getQualitySamples,
  getRoomSessions,
  getUserConnections,
} from '../queries.js'
import type {
  IceEvent,
  QualitySample,
  RoomFilters,
  RoomSession,
  TimeRange,
  UserConnection,
} from '../types.js'

type Env = {
  readonly Variables: { readonly db: DbExecutor }
}

type RoomSessionDto = {
  readonly id: string
  readonly roomId: string
  readonly createdAt: string
  readonly closedAt: string | undefined
  readonly participantCount: number
}

const toRoomSessionDto = (r: RoomSession): RoomSessionDto => ({
  id: r.id,
  roomId: r.room_id,
  createdAt: r.created_at,
  closedAt: r.ended_at,
  participantCount: r.user_count,
})

type ConnectionDto = {
  readonly userId: string
  readonly displayName: string
  readonly joinedAt: string
  readonly leftAt: string | undefined
}

const toConnectionDto = (c: UserConnection): ConnectionDto => ({
  userId: c.user_id,
  displayName: c.nickname ?? c.user_id,
  joinedAt: c.joined_at,
  leftAt: c.left_at,
})

type IceEventDto = {
  readonly timestamp: string
  readonly type: string
  readonly candidateType: string
  readonly protocol: string
  readonly address: string
}

const toIceEventDto = (e: IceEvent): IceEventDto => ({
  timestamp: e.timestamp,
  type: e.event_type,
  candidateType: e.candidate_type ?? '',
  protocol: e.protocol ?? '',
  address: e.details ?? '',
})

type QualityMetricDto = {
  readonly timestamp: string
  readonly bitrate: number
  readonly packetLoss: number
  readonly roundTripTime: number
  readonly jitter: number
}

const toQualityMetricDto = (q: QualitySample): QualityMetricDto => ({
  timestamp: q.timestamp,
  bitrate: q.bitrate_kbps ?? 0,
  packetLoss: q.packet_loss_pct ?? 0,
  roundTripTime: q.rtt_ms ?? 0,
  jitter: q.jitter_ms ?? 0,
})

export const handleStats = (c: Context<Env>) =>
  c.json(getDashboardStats(c.var.db))

export const handleRooms = (c: Context<Env>) => {
  const limit = Number(c.req.query('limit') ?? '50')
  const offset = Number(c.req.query('offset') ?? '0')
  const roomIdRaw = c.req.query('roomId')
  const filters: RoomFilters = {
    limit,
    offset,
    ...(roomIdRaw ? { roomId: roomIdRaw } : {}),
  }
  const rows = getRoomSessions(c.var.db, filters)
  return c.json(rows.map(toRoomSessionDto))
}

export const handleConnections = (c: Context<Env>) => {
  const roomId = c.req.param('roomId') ?? ''
  return c.json(getUserConnections(c.var.db, roomId).map(toConnectionDto))
}

export const handleIceEvents = (c: Context<Env>) => {
  const id = c.req.param('id') ?? ''
  return c.json(getIceEvents(c.var.db, id).map(toIceEventDto))
}

export const handleQuality = (c: Context<Env>) => {
  const id = c.req.param('id') ?? ''
  const from = c.req.query('from')
  const to = c.req.query('to')
  const range: TimeRange | undefined = from && to ? { from, to } : undefined
  return c.json(
    getQualitySamples(c.var.db, id, range).map(toQualityMetricDto)
  )
}

/**
 * Aggregated room detail: one call returns room + all connections +
 * all ice events across those connections + all quality samples.
 * The dashboard fetches this to render a full timeline page.
 */
export const handleRoomDetail = (c: Context<Env>) => {
  const roomId = c.req.param('roomId') ?? ''
  const rooms = getRoomSessions(c.var.db, { roomId, limit: 1 })
  const room = rooms[0]
  if (!room) return c.json({ error: 'not found' }, 404)

  const connections = getUserConnections(c.var.db, room.id)
  const iceEvents: IceEventDto[] = []
  const qualityMetrics: QualityMetricDto[] = []
  for (const conn of connections) {
    for (const ev of getIceEvents(c.var.db, conn.id)) {
      iceEvents.push(toIceEventDto(ev))
    }
    for (const q of getQualitySamples(c.var.db, conn.id)) {
      qualityMetrics.push(toQualityMetricDto(q))
    }
  }

  return c.json({
    roomId: room.room_id,
    createdAt: room.created_at,
    closedAt: room.ended_at,
    connections: connections.map(toConnectionDto),
    iceEvents,
    qualityMetrics,
  })
}
