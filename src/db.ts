export type DbResult<T = unknown> = {
  readonly results: readonly T[]
}

/**
 * Async by default because D1 in production is async. The dev server
 * wraps a synchronous better-sqlite3 handle with Promise.resolve and
 * the Worker forwards directly to D1's native async API.
 */
export type DbExecutor = {
  readonly run: (
    query: string,
    ...params: readonly unknown[]
  ) => Promise<void>
  readonly all: <T = unknown>(
    query: string,
    ...params: readonly unknown[]
  ) => Promise<DbResult<T>>
}
