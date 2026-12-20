import { createClient } from "@/lib/supabase/server";
import { clampLimit, decodeCursor, encodeCursor } from "@/lib/paginate";
import type { Priority, Source } from "@/lib/mock";
import { jobIdsInCommunity } from "@/lib/communities";

export type Job = { id: string; company: string; slug: string; priority: Priority; title: string; level: string; mode: string; location: string; match: number | null; source: Source; verified: boolean; ago: string; description: string; applyUrl?: string };

const ago = (iso: string) => {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 60 ? `${Math.max(m, 1)}m` : m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`;
};
const keyset = (cursor?: string) => {
  const c = decodeCursor<[string, string]>(cursor);
  return c ? `created_at.lt."${c[0]}",and(created_at.eq."${c[0]}",id.lt.${c[1]})` : null;
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const toJob = (r: any, match: number | null = null): Job => ({
  id: r.id, title: r.title, description: r.description ?? "", location: r.location ?? "Lahore",
  level: r.level ?? "", mode: r.work_mode ?? "", company: r.companies.name, slug: r.companies.slug,
  priority: r.companies.priority, source: r.source, verified: r.source === "recruiter", // posting gate guarantees verified or trusted
  match, ago: ago(r.created_at), applyUrl: r.apply_url ?? undefined,
});
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export async function listJobs(o: { q?: string; priority?: string; companySlug?: string; community?: string; cursor?: string; limit?: number }) {
  const supabase = await createClient(), n = clampLimit(o.limit);
  const ids = o.community ? await jobIdsInCommunity(o.community) : null;
  if (ids && !ids.length) return { rows: [] as Job[], nextCursor: null as string | null };
  let qb = supabase.from("jobs")
    .select("id,title,description,location,level,work_mode,source,created_at,companies!inner(name,slug,priority)")
    .eq("status", "open").eq("review_status", "approved")
    .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(n + 1);
  if (o.q) qb = qb.ilike("title", `%${o.q.replace(/[%,()"]/g, " ")}%`);
  if (o.priority) qb = qb.eq("companies.priority", o.priority);
  if (o.companySlug) qb = qb.eq("companies.slug", o.companySlug);
  if (ids) qb = qb.in("id", ids);
  const k = keyset(o.cursor); if (k) qb = qb.or(k);
  const { data } = await qb;
  const all = data ?? [], page = all.slice(0, n);
  const scores = new Map<string, number>();
  if (page.length) {
    const { data: m } = await supabase.from("job_matches").select("job_id,score").in("job_id", page.map((r) => r.id));
    m?.forEach((x) => scores.set(x.job_id, x.score));
  }
  const last = page.at(-1);
  return { rows: page.map((r) => ({ ...toJob(r, scores.get(r.id) ?? null), level: cap(r.level ?? ""), mode: cap(r.work_mode ?? "") })),
    nextCursor: all.length > n && last ? encodeCursor([last.created_at, last.id]) : null };
}

export async function getJob(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("jobs")
    .select("id,title,description,location,level,work_mode,source,apply_url,created_at,companies!inner(name,slug,priority)")
    .eq("id", id).maybeSingle();
  return data ? { ...toJob(data), level: cap(data.level ?? ""), mode: cap(data.work_mode ?? "") } : null;
}

export async function getStats() {
  const supabase = await createClient();
  const day = new Date(); day.setHours(0, 0, 0, 0);
  const [a, b, c] = await Promise.all([
    supabase.from("jobs").select("id", { count: "exact", head: true }).eq("status", "open").eq("review_status", "approved").gte("created_at", day.toISOString()),
    supabase.from("companies").select("id", { count: "exact", head: true }).eq("status", "approved").eq("priority", "P1"),
    supabase.from("applications").select("id", { count: "exact", head: true }).eq("status", "applied"),
  ]);
  return { newToday: a.count ?? 0, p1: b.count ?? 0, applied: c.count ?? 0 };
}

export async function listCompanies(o: { q?: string; cursor?: string; limit?: number }) {
  const supabase = await createClient(), n = clampLimit(o.limit);
  let qb = supabase.from("companies").select("id,slug,name,priority,industry,size_range,tech_stack,created_at")
    .eq("status", "approved").order("created_at", { ascending: false }).order("id", { ascending: false }).limit(n + 1);
  if (o.q) qb = qb.ilike("name", `%${o.q.replace(/[%,()"]/g, " ")}%`);
  const k = keyset(o.cursor); if (k) qb = qb.or(k);
  const { data } = await qb;
  const all = data ?? [], rows = all.slice(0, n), last = rows.at(-1);
  return { rows, nextCursor: all.length > n && last ? encodeCursor([last.created_at, last.id]) : null };
}

export async function getCompany(slug: string) {
  const supabase = await createClient();
  // admin_notes is deliberately not selected.
  const { data } = await supabase.from("companies")
    .select("id,slug,name,website,linkedin_url,careers_url,industry,size_range,city,tech_stack,description,priority,company_scores(admin_tech,admin_pay,admin_learning,admin_culture,value_score)")
    .eq("slug", slug).eq("status", "approved").maybeSingle();
  if (!data) return null;
  const s = (Array.isArray(data.company_scores) ? data.company_scores[0] : data.company_scores) ?? null;
  const { data: w } = await supabase.from("user_company_watch").select("company_id").eq("company_id", data.id).maybeSingle();
  const parts = s ? { Tech: s.admin_tech, Pay: s.admin_pay, Learning: s.admin_learning, Culture: s.admin_culture } : {};
  const vals = Object.values(parts).filter((v): v is number => typeof v === "number");
  const value = s?.value_score != null ? Math.round(Number(s.value_score)) : vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
  return { ...data, scores: Object.fromEntries(Object.entries(parts).filter(([, v]) => typeof v === "number")) as Record<string, number>, value, tracked: !!w };
}
