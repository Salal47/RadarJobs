import Link from "next/link";
import { decideCompany, decideJob, decideRecruiter } from "@/app/actions/admin";
import { listPendingCompanies, listPendingJobs, listUnverifiedRecruiters, queueCounts } from "@/lib/admin-data";
import { EmptyState } from "@/components/EmptyState";
const tabs = ["companies", "jobs", "recruiters", "reviews", "reports"];
const reasons = ["Duplicate", "Not in Lahore", "Spam or scam", "Missing details", "Other"];
const FREE = /@(gmail|yahoo|outlook|hotmail)\./i;
const btn = "h-11 flex-1 rounded-full border border-line px-4 text-sm";
const Reason = () => <select name="reason" aria-label="Reason" className="h-11 w-full rounded-input border border-line bg-bg px-3 text-sm">{reasons.map((r) => <option key={r}>{r}</option>)}</select>;
const Card = ({ title, meta, flag, children }: { title: string; meta?: string; flag?: string; children: React.ReactNode }) => (
  <div className="rounded-card border border-line bg-surface p-4">
    <div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{title}</p>{meta && <p className="text-sm text-muted">{meta}</p>}</div>{flag && <span className="shrink-0 rounded-full bg-[#3A1E22] px-2.5 py-0.5 text-xs text-[#FF9A9A]">{flag}</span>}</div>
    <div className="mt-3 flex flex-col gap-2">{children}</div>
  </div>
);
export default async function Queue({ searchParams }: { searchParams: Promise<{ tab?: string; cursor?: string }> }) {
  const { tab = "companies", cursor } = await searchParams;
  const counts = await queueCounts();
  const next = (c: string | null) => c && <Link href={`/admin/queue?tab=${tab}&cursor=${c}`} className="mt-4 grid h-12 place-items-center rounded-full border border-line">Load more</Link>;
  let body: React.ReactNode;
  if (tab === "companies") {
    const { rows, nextCursor } = await listPendingCompanies(cursor);
    body = <>{rows.map((c) => (
      <Card key={c.id} title={c.name} meta={[c.website, c.careers_url].filter(Boolean).join(", ") || "No links given"}>
        <form action={decideCompany.bind(null, c.id)} className="flex flex-col gap-2"><Reason />
          <div className="flex gap-2"><button name="decision" value="approved" className="h-11 flex-1 rounded-full bg-accent text-sm font-semibold text-bg">Approve</button>
            <button name="decision" value="needs_edit" className={btn}>Needs edit</button><button name="decision" value="rejected" className={btn}>Reject</button></div></form>
      </Card>))}{!rows.length && <EmptyState title="No companies waiting" hint="Suggested companies appear here for approval." />}{next(nextCursor)}</>;
  } else if (tab === "jobs") {
    const { rows, nextCursor } = await listPendingJobs(cursor);
    body = <>{rows.map((j) => {
      const co = Array.isArray(j.companies) ? j.companies[0] : j.companies; const po = Array.isArray(j.poster) ? j.poster[0] : j.poster;
      return (
        <Card key={j.id} title={j.title} meta={`${co?.name}, posted by ${po?.display_name ?? "unknown"}`} flag={j.ai_flags ? "Flagged" : undefined}>
          <form action={decideJob.bind(null, j.id)} className="flex flex-col gap-2"><Reason />
            <div className="flex gap-2"><button name="decision" value="approved" className="h-11 flex-1 rounded-full bg-accent text-sm font-semibold text-bg">Approve</button>
              <button name="decision" value="needs_edit" className={btn}>Needs edit</button><button name="decision" value="rejected" className={btn}>Reject</button></div></form>
        </Card>);
    })}{!rows.length && <EmptyState title="No jobs waiting" hint="Jobs from recruiters who are not trusted appear here." />}{next(nextCursor)}</>;
  } else if (tab === "recruiters") {
    const { rows, nextCursor } = await listUnverifiedRecruiters(cursor);
    body = <>{rows.map((r) => {
      const pr = Array.isArray(r.profile) ? r.profile[0] : r.profile;
      return (
        <Card key={r.user_id} title={pr?.display_name ?? "Recruiter"} meta={r.work_email ?? ""} flag={r.work_email && FREE.test(r.work_email) ? "Personal email" : undefined}>
          {r.linkedin_url && <a href={r.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-sm text-accent">Open LinkedIn profile</a>}
          <form action={decideRecruiter.bind(null, r.user_id)} className="flex gap-2">
            <button name="decision" value="verified" className={btn}>Verify</button>
            <button name="decision" value="trusted" className="h-11 flex-1 rounded-full bg-accent text-sm font-semibold text-bg">Verify and trust</button></form>
        </Card>);
    })}{!rows.length && <EmptyState title="No recruiters waiting" hint="New recruiter signups appear here." />}{next(nextCursor)}</>;
  } else body = <EmptyState title="Nothing here yet" hint="Reviews and reports arrive with the community milestone." />;
  return (
    <>
      <h1 className="font-display text-2xl font-bold">Review queue</h1>
      <div className="mt-3 flex gap-2 overflow-x-auto">
        {tabs.map((t) => <Link key={t} href={`/admin/queue?tab=${t}`} className={`flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm capitalize ${tab === t ? "border-accent bg-accent text-bg" : "border-line"}`}>{t}{counts[t] > 0 && <span className="rounded-full bg-bg/30 px-1.5 text-xs">{counts[t]}</span>}</Link>)}
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">{body}</div>
    </>
  );
}
