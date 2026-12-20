import { createClient } from "@/lib/supabase/server";
import { clampLimit, decodeCursor, encodeCursor } from "@/lib/paginate";
const after = (cursor: string | undefined, idCol = "id") => {
  const c = decodeCursor<[string, string]>(cursor);
  return c ? `created_at.lt."${c[0]}",and(created_at.eq."${c[0]}",${idCol}.lt.${c[1]})` : null;
};
const clean = (q: string) => `%${q.replace(/[%,()"]/g, " ")}%`;
function finish<T extends { created_at: string }>(all: T[], n: number, idOf: (r: T) => string) {
  const rows = all.slice(0, n), last = rows.at(-1);
  return { rows, nextCursor: all.length > n && last ? encodeCursor([last.created_at, idOf(last)]) : null };
}
export async function listAdminJobs(o: { q?: string; status?: string; review?: string; cursor?: string; limit?: number }) {
  const sb = await createClient(), n = clampLimit(o.limit);
  let q = sb.from("jobs").select("id,title,status,review_status,source,created_at,companies!inner(name)").order("created_at", { ascending: false }).order("id", { ascending: false }).limit(n + 1);
  if (o.q) q = q.ilike("title", clean(o.q));
  if (o.status) q = q.eq("status", o.status);
  if (o.review) q = q.eq("review_status", o.review);
  const k = after(o.cursor); if (k) q = q.or(k);
  const { data } = await q; return finish(data ?? [], n, (r) => r.id);
}
export async function listAdminRecruiters(o: { trust?: string; cursor?: string; limit?: number }) {
  const sb = await createClient(), n = clampLimit(o.limit);
  let q = sb.from("recruiter_profiles").select("user_id,work_email,trust,created_at,profile:profiles!user_id(display_name)").order("created_at", { ascending: false }).order("user_id", { ascending: false }).limit(n + 1);
  if (o.trust) q = q.eq("trust", o.trust);
  const k = after(o.cursor, "user_id"); if (k) q = q.or(k);
  const { data } = await q; return finish(data ?? [], n, (r) => r.user_id);
}
export async function listAdminUsers(o: { q?: string; role?: string; cursor?: string; limit?: number }) {
  const sb = await createClient(), n = clampLimit(o.limit);
  let q = sb.from("profiles").select("id,display_name,role,plan,plan_expires_at,banned_at,created_at").order("created_at", { ascending: false }).order("id", { ascending: false }).limit(n + 1);
  if (o.q) q = q.ilike("display_name", clean(o.q));
  if (o.role) q = q.eq("role", o.role);
  const k = after(o.cursor); if (k) q = q.or(k);
  const { data } = await q; return finish(data ?? [], n, (r) => r.id);
}
// Dropdown helper: first 100 approved companies by name (never the whole table).
export async function companyOptions() {
  const sb = await createClient();
  const { data } = await sb.from("companies").select("id,name").eq("status", "approved").order("name").limit(100);
  return data ?? [];
}
