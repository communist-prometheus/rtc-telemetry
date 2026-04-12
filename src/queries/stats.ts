import type { DbExecutor } from '../db.js'

export type DashboardStats = {
  readonly totalRooms: number
  readonly activeRooms: number
  readonly totalConnections: number
}

export const getDashboardStats = (db: DbExecutor): DashboardStats => {
  const total = db.all<{ count: number }>(
    `SELECT COUNT(*) AS count FROM room_sessions`
  ).results[0]
  const active = db.all<{ count: number }>(
    `SELECT COUNT(*) AS count FROM room_sessions WHERE ended_at IS NULL`
  ).results[0]
  const conns = db.all<{ count: number }>(
    `SELECT COUNT(*) AS count FROM user_connections`
  ).results[0]
  return {
    totalRooms: total?.count ?? 0,
    activeRooms: active?.count ?? 0,
    totalConnections: conns?.count ?? 0,
  }
}
