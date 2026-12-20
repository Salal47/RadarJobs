import Link from "next/link";
import { requireAdminPage, one } from "@/lib/admin-guard";
import { listAdminRecruiters } from "@/lib/admin-lists";
import { EmptyState } from "@/components/EmptyState";
export default async function AdminRecruiters({ searchParams }: { searchParams: Promise<{ trust?: string; cursor?: string }> }) {
  await requireAdminPage();
  const { trust = "", cursor } = await searchParams;
  const { rows, nextCursor } = await listAdminRecruiters({ trust, cursor });
  const chip = (on: boolean) => `grid min-h-11 place-items-center whitespace-nowrap rounded-full border px-4 text-sm ${on ? "border-accent bg-accent text-bg" : "border-line"}`;
  return (
    <>
      <div className="flex items-center justify-between"><h1 className="font-display text-2xl font-bold">Recruiters</h1><Link href="/admin/recruiters/new" className="grid h-11 place-items-center rounded-full bg-accent px-5 text-sm font-semibold text-bg">Add recruiter</Link></div>
      <div className="mt-3 flex gap-2 overflow-x-auto">
        {[["All", ""], ["Not verified", "none"], ["Verified", "verified"], ["Trusted", "trusted"]].map(([l, v]) => <Link key={l} href={`/admin/recruiters?trust=${v}`} className={chip(trust === v)}>{l}</Link>)}
      </div>
      <div className="mt-4 grid gap-2">
        {rows.length ? rows.map((r) => (
          <Link key={r.user_id} href={`/admin/recruiters/${r.user_id}`} className="flex min-h-14 items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3">
            <span><span className="block font-semibold">{one(r.profile)?.display_name ?? "Recruiter"}</span><span className="text-sm text-muted">{r.work_email}</span></span>
            <span className="rounded-full bg-bg px-3 py-1 text-xs capitalize">{r.trust === "none" ? "Not verified" : r.trust}</span>
          </Link>)) : <EmptyState title="No recruiters yet" hint="Add one here, or wait for signups." />}
      </div>
      {nextCursor && <Link href={`/admin/recruiters?${new URLSearchParams({ trust, cursor: nextCursor })}`} className="mt-4 grid h-12 place-items-center rounded-full border border-line">Load more</Link>}
    </>
  );
}
