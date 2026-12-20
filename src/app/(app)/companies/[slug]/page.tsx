import { notFound } from "next/navigation";
import { getCompany, listJobs } from "@/lib/data";
import { toggleFollow } from "@/app/actions/user";
import { PriorityBadge } from "@/components/Badges";
import { ScoreBar } from "@/components/ScoreBar";
import { JobCard } from "@/components/JobCard";
import { EmptyState } from "@/components/EmptyState";
export default async function Company({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getCompany(slug);
  if (!c) notFound();
  const { rows: open } = await listJobs({ companySlug: slug, limit: 6 });
  return (
    <>
      <div className="flex items-center gap-3"><h1 className="font-display text-3xl font-bold">{c.name}</h1><PriorityBadge p={c.priority} /></div>
      <p className="text-muted">{[c.industry, c.size_range && `${c.size_range} people`, c.city].filter(Boolean).join(", ")}</p>
      {c.description && <p className="mt-3 max-w-2xl leading-relaxed">{c.description}</p>}
      <div className="mt-3 flex flex-wrap gap-2">{(c.tech_stack ?? []).map((s: string) => <span key={s} className="rounded-full bg-surface px-3 py-1 text-sm">{s}</span>)}</div>
      {c.value !== null && (
        <section className="mt-5 rounded-card border border-line bg-surface p-4">
          <div className="flex items-baseline justify-between"><h2 className="font-display font-semibold">Value for me</h2><span className="font-display text-3xl font-bold text-accent">{c.value}</span></div>
          <div className="mt-3 grid gap-2">{Object.entries(c.scores).map(([k, v]) => <ScoreBar key={k} label={k} value={v} />)}</div>
        </section>
      )}
      <form action={toggleFollow.bind(null, c.id, c.slug)}>
        <button className={`mt-4 h-12 w-full rounded-full font-semibold md:w-auto md:px-8 ${c.tracked ? "border border-line" : "bg-accent text-bg"}`}>{c.tracked ? "Tracking, tap to stop" : "Track company"}</button>
      </form>
      <h2 className="mt-8 font-display text-xl font-semibold">Open roles</h2>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {open.length ? open.map((j) => <JobCard key={j.id} job={j} />) : <EmptyState title="No open roles right now" hint="Track this company and we will alert you when one appears." />}
      </div>
    </>
  );
}
