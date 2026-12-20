import { createClient } from "@/lib/supabase/server";
import { clampLimit, decodeCursor, encodeCursor } from "@/lib/paginate";
type K = { created_at: string };
const after = (cursor: string | undefined, dir: "asc" | "desc", idCol = "id") => {
  const c = decodeCursor<[string, string]>(cursor); if (!c) return null;
  const op = dir === "asc" ? "gt" : "lt";
  return `created_at.${op}."${c[0]}",and(created_at.eq."${c[0]}",${idCol}.${op}.${c[1]})`;
};
function finish<T extends K>(all: T[], n: number, idOf: (r: T) => string) {
  const rows = all.slice(0, n), last = rows.at(-1);
  return { rows, nextCursor: all.length > n && last ? encodeCursor([last.created_at, idOf(last)]) : null };
}
const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;

export async function queueCounts() {
  const sb = await createClient();
  const [companies, jobs, recruiters] = await Promise.all([
    count(sb.from("companies").select("id", { count: "exact", head: true }).eq("status", "pending")),
    count(sb.from("jobs").select("id", { count: "exact", head: true }).eq("review_status", "pending")),
    count(sb.from("recruiter_profiles").select("user_id", { count: "exact", head: true }).eq("trust", "none")),
  ]);
  return { companies, jobs, recruiters, reviews: 0, reports: 0 } as Record<string, number>;
}
export async function listPendingCompanies(cursor?: string, limit?: number) {
  const sb = await createClient(), n = clampLimit(limit);
  let q = sb.from("companies").select("id,name,website,careers_url,created_at,creator:profiles!created_by(display_name)").eq("status", "pending")
    .order("created_at").order("id").limit(n + 1);
  const k = after(cursor, "asc"); if (k) q = q.or(k);
  const { data } = await q; return finish(data ?? [], n, (r) => r.id);
}
export async function listPendingJobs(cursor?: string, limit?: number) {
  const sb = await createClient(), n = clampLimit(limit);
  let q = sb.from("jobs").select("id,title,source,ai_flags,created_at,companies!inner(name),poster:profiles!posted_by(display_name)").eq("review_status", "pending")
    .order("created_at").order("id").limit(n + 1);
  const k = after(cursor, "asc"); if (k) q = q.or(k);
  const { data } = await q; return finish(data ?? [], n, (r) => r.id);
}
export async function listUnverifiedRecruiters(cursor?: string, limit?: number) {
  const sb = await createClient(), n = clampLimit(limit);
  let q = sb.from("recruiter_profiles").select("user_id,linkedin_url,work_email,created_at,profile:profiles!user_id(display_name)").eq("trust", "none")
    .order("created_at").order("user_id").limit(n + 1);
  const k = after(cursor, "asc", "user_id"); if (k) q = q.or(k);
  const { data } = await q; return finish(data ?? [], n, (r) => r.user_id);
}
export async function listAdminCompanies(o: { q?: string; priority?: string; status?: string; cursor?: string; limit?: number }) {
  const sb = await createClient(), n = clampLimit(o.limit);
  let q = sb.from("companies").select("id,slug,name,priority,status,scrape_enabled,created_at").order("created_at", { ascending: false }).order("id", { ascending: false }).limit(n + 1);
  if (o.q) q = q.ilike("name", `%${o.q.replace(/[%,()"]/g, " ")}%`);
  if (o.priority) q = q.eq("priority", o.priority);
  if (o.status) q = q.eq("status", o.status);
  const k = after(o.cursor, "desc"); if (k) q = q.or(k);
  const { data } = await q; return finish(data ?? [], n, (r) => r.id);
}
