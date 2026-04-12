export type SpanKind =
  | 'room.session.start'
  | 'room.session.end'
  | 'user.connect'
  | 'user.disconnect'
  | 'ice.event'

export type SpanAttributes = {
  readonly [key: string]: string | number | undefined
}

export type Span = {
  readonly traceId: string
  readonly spanId: string
  readonly name: SpanKind
  readonly timestamp: string
  readonly attributes: SpanAttributes
}

export type MetricSample = {
  readonly connectionId: string
  readonly timestamp: string
  readonly rttMs: number
  readonly jitterMs: number
  readonly packetLossPct: number
  readonly bitrateKbps: number
}

export type TimeRange = {
  readonly from: string
  readonly to: string
}

export type RoomFilters = {
  readonly limit?: number
  readonly offset?: number
  readonly roomId?: string
}

export type RoomSession = {
  readonly id: string
  readonly room_id: string
  readonly created_at: string
  readonly ended_at: string | undefined
  readonly user_count: number
}

export type UserConnection = {
  readonly id: string
  readonly room_session_id: string
  readonly user_id: string
  readonly nickname: string | undefined
  readonly joined_at: string
  readonly left_at: string | undefined
  readonly ip_address: string | undefined
  readonly geo_country: string | undefined
  readonly geo_city: string | undefined
  readonly user_agent: string | undefined
}

export type IceEvent = {
  readonly id: string
  readonly connection_id: string
  readonly timestamp: string
  readonly event_type: string
  readonly candidate_type: string | undefined
  readonly protocol: string | undefined
  readonly ice_state: string | undefined
  readonly details: string | undefined
}

export type QualitySample = {
  readonly id: string
  readonly connection_id: string
  readonly timestamp: string
  readonly rtt_ms: number | undefined
  readonly jitter_ms: number | undefined
  readonly packet_loss_pct: number | undefined
  readonly bitrate_kbps: number | undefined
}
