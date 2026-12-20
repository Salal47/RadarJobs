import Link from "next/link";
import { getStats, listJobs } from "@/lib/data";
import { JobCard } from "@/components/JobCard";
import { EmptyState } from "@/components/EmptyState";
import { RefreshButton } from "@/components/RefreshButton";
import { getMyQuota, quotaLeft } from "@/lib/plans";
import { getMyCommunities } from "@/lib/communities";
type SP = Promise<{ q?: string; priority?: string; community?: string; cursor?: string }>;
export default async function Jobs({ searchParams }: { searchParams: SP }) {
  const { q = "", priority = "", community = "", cursor } = await searchParams;
  const [{ rows, nextCursor }, stats, quota] = await Promise.all([listJobs({ q, priority, community, cursor }), getStats(), getMyQuota()]);
  const { joined } = await getMyCommunities();
  const href = (o: Record<string, string>) => `/jobs?${new URLSearchParams({ q, priority, community, ...o })}`;
  return (
    <>
      <div className="flex items-start justify-between gap-3"><h1 className="font-display text-2xl font-bold">Jobs for you</h1><RefreshButton left={quotaLeft(quota, "job_refresh")} plan={quota?.label ?? "Free"} /></div>
      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        {[["New today", stats.newToday], ["P1 companies", stats.p1], ["Applied", stats.applied]].map(([l, v]) => (
          <div key={l} className="rounded-card border border-line bg-surface p-3"><div className="font-display text-2xl font-bold">{v}</div><div className="text-xs text-muted">{l}</div></div>
        ))}
      </div>
      <form className="mt-4"><input name="q" defaultValue={q} placeholder="Search job titles" className="h-12 w-full rounded-input border border-line bg-surface px-4" />{priority && <input type="hidden" name="priority" value={priority} />}{community && <input type="hidden" name="community" value={community} />}</form>
      <div className="mt-3 flex gap-2 overflow-x-auto">
        {[["All", ""], ["P1 only", "P1"], ["P2 only", "P2"]].map(([l, v]) => (
          <Link key={l} href={href({ priority: v })} className={`grid min-h-11 place-items-center whitespace-nowrap rounded-full border px-4 text-sm ${priority === v ? "border-accent bg-accent text-bg" : "border-line"}`}>{l}</Link>
        ))}
      </div>
      {joined.length > 0 && (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {[{ slug: "", name: "All communities" }, ...joined].map((c) => (
            <Link key={c.slug} href={href({ community: c.slug })} className={`grid min-h-11 place-items-center whitespace-nowrap rounded-full border px-4 text-sm ${community === c.slug ? "border-accent bg-accent text-bg" : "border-line"}`}>{c.name}</Link>
          ))}
        </div>
      )}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {rows.length ? rows.map((j) => <JobCard key={j.id} job={j} />) : <EmptyState title="No jobs yet" hint="New openings appear here once companies are added and scraped." />}
      </div>
      {nextCursor && <Link href={href({ cursor: nextCursor })} className="mt-4 grid h-12 place-items-center rounded-full border border-line">Load more</Link>}
    </>
  );
}
