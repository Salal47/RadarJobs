// Keyset pagination helper. Cursor = base64 of last row's sort values. Max page 100 (spec section 7).
export const MAX_LIMIT = 100;
export const clampLimit = (n?: number, def = 20) => Math.min(Math.max(n ?? def, 1), MAX_LIMIT);
export const encodeCursor = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
export const decodeCursor = <T,>(c?: string): T | null => { try { return c ? JSON.parse(Buffer.from(c, "base64url").toString()) : null; } catch { return null; } };
export type Page<T> = { rows: T[]; nextCursor: string | null };
/** In-memory version for mock data; replace with Supabase queries using .or() keyset filters. */
export function paginate<T extends { id: string }>(all: T[], cursor?: string, limit?: number): Page<T> {
  const n = clampLimit(limit), after = decodeCursor<string>(cursor);
  const start = after ? all.findIndex((r) => r.id === after) + 1 : 0;
  const rows = all.slice(start, start + n);
  return { rows, nextCursor: start + n < all.length ? encodeCursor(rows.at(-1)!.id) : null };
}
