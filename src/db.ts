export type DbResult<T = unknown> = {
  readonly results: readonly T[]
}

export type DbExecutor = {
  readonly run: (
    query: string,
    ...params: readonly unknown[]
  ) => void
  readonly all: <T = unknown>(
    query: string,
    ...params: readonly unknown[]
  ) => DbResult<T>
}
