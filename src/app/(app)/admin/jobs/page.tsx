import Link from "next/link";
import { requireAdminPage } from "@/lib/admin-guard";
import { listAdminJobs } from "@/lib/admin-lists";
import { EmptyState } from "@/components/EmptyState";
import { one } from "@/lib/admin-guard";
type SP = Promise<{ q?: string; status?: string; review?: string; cursor?: string }>;
export default async function AdminJobs({ searchParams }: { searchParams: SP }) {
  await requireAdminPage();
  const { q = "", status = "", review = "", cursor } = await searchParams;
  const { rows, nextCursor } = await listAdminJobs({ q, status, review, cursor });
  const href = (o: Record<string, string>) => `/admin/jobs?${new URLSearchParams({ q, status, review, ...o })}`;
  const chip = (on: boolean) => `grid min-h-11 place-items-center whitespace-nowrap rounded-full border px-4 text-sm ${on ? "border-accent bg-accent text-bg" : "border-line"}`;
  return (
    <>
      <div className="flex items-center justify-between"><h1 className="font-display text-2xl font-bold">Jobs</h1><Link href="/admin/jobs/new" className="grid h-11 place-items-center rounded-full bg-accent px-5 text-sm font-semibold text-bg">Add job</Link></div>
      <form className="mt-4"><input name="q" defaultValue={q} placeholder="Search job titles" className="h-12 w-full rounded-input border border-line bg-surface px-4" /></form>
      <div className="mt-3 flex gap-2 overflow-x-auto">
        {[["All", ""], ["Open", "open"], ["Closed", "closed"], ["Hidden", "hidden"]].map(([l, v]) => <Link key={l} href={href({ status: v })} className={chip(status === v)}>{l}</Link>)}
        {[["Pending", "pending"], ["Rejected", "rejected"]].map(([l, v]) => <Link key={l} href={href({ review: review === v ? "" : v })} className={chip(review === v)}>{l}</Link>)}
      </div>
      <div className="mt-4 grid gap-2">
        {rows.length ? rows.map((j) => (
          <Link key={j.id} href={`/admin/jobs/${j.id}`} className="flex min-h-14 items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3">
            <span><span className="block font-semibold">{j.title}</span><span className="text-sm text-muted">{one(j.companies)?.name}</span></span>
            <span className="text-sm capitalize text-muted">{j.status}{j.review_status !== "approved" ? `, ${j.review_status.replace("_", " ")}` : ""}</span>
          </Link>)) : <EmptyState title="No jobs match" hint="Clear the filters or add a job." />}
      </div>
      {nextCursor && <Link href={href({ cursor: nextCursor })} className="mt-4 grid h-12 place-items-center rounded-full border border-line">Load more</Link>}
    </>
  );
}
