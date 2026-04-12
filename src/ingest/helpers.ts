import type { SpanAttributes } from '../types.js'

export const uid = () => crypto.randomUUID()

/**
 * Read a span attribute as a string OR `null`.
 *
 * D1's `bind()` rejects JavaScript `undefined` with a type error,
 * so every call site that may pass the result to a prepared statement
 * needs `null` for missing values, not `undefined`. Returning `null`
 * here keeps the `?? fallback` patterns working (`null ?? x === x`)
 * while making the prepared statements safe by default.
 */
export const attr = (attrs: SpanAttributes, key: string): string | null => {
  const v = attrs[key]
  return v === undefined ? null : String(v)
}
