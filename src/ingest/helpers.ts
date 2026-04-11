import type { SpanAttributes } from '../types.js'

export const uid = () => crypto.randomUUID()

export const attr = (
  attrs: SpanAttributes,
  key: string
): string | undefined => {
  const v = attrs[key]
  return v === undefined ? undefined : String(v)
}
