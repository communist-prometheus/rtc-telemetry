import type { DbExecutor } from '../db.js'

export type DashboardStats = {
  readonly totalRooms: number
  readonly activeRooms: number
  readonly totalConnections: number
}

export const getDashboardStats = async (
  db: DbExecutor
): Promise<DashboardStats> => {
  const total = await db.all<{ count: number }>(
    `SELECT COUNT(*) AS count FROM room_sessions`
  )
  const active = await db.all<{ count: number }>(
    `SELECT COUNT(*) AS count FROM room_sessions WHERE ended_at IS NULL`
  )
  const conns = await db.all<{ count: number }>(
    `SELECT COUNT(*) AS count FROM user_connections`
  )
  return {
    totalRooms: total.results[0]?.count ?? 0,
    activeRooms: active.results[0]?.count ?? 0,
    totalConnections: conns.results[0]?.count ?? 0,
  }
}
