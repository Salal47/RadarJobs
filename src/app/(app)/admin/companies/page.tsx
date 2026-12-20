import Link from "next/link";
import { listAdminCompanies } from "@/lib/admin-data";
import { PriorityBadge } from "@/components/Badges";
import { EmptyState } from "@/components/EmptyState";
import type { Priority } from "@/lib/mock";
type SP = Promise<{ q?: string; priority?: string; status?: string; cursor?: string }>;
export default async function AdminCompanies({ searchParams }: { searchParams: SP }) {
  const { q = "", priority = "", status = "", cursor } = await searchParams;
  const { rows, nextCursor } = await listAdminCompanies({ q, priority, status, cursor });
  const href = (o: Record<string, string>) => `/admin/companies?${new URLSearchParams({ q, priority, status, ...o })}`;
  const chip = (on: boolean) => `grid min-h-11 place-items-center whitespace-nowrap rounded-full border px-4 text-sm ${on ? "border-accent bg-accent text-bg" : "border-line"}`;
  return (
    <>
      <div className="flex items-center justify-between"><h1 className="font-display text-2xl font-bold">Companies</h1><Link href="/admin/companies/new" className="grid h-11 place-items-center rounded-full bg-accent px-5 text-sm font-semibold text-bg">Add company</Link></div>
      <form className="mt-4"><input name="q" defaultValue={q} placeholder="Search companies" className="h-12 w-full rounded-input border border-line bg-surface px-4" /></form>
      <div className="mt-3 flex gap-2 overflow-x-auto">
        {[["All", ""], ["P1", "P1"], ["P2", "P2"], ["P3", "P3"], ["P4", "P4"]].map(([l, v]) => <Link key={l} href={href({ priority: v })} className={chip(priority === v)}>{l}</Link>)}
        {[["Pending", "pending"], ["Approved", "approved"], ["Rejected", "rejected"]].map(([l, v]) => <Link key={l} href={href({ status: status === v ? "" : v })} className={chip(status === v)}>{l}</Link>)}
      </div>
      <div className="mt-4 grid gap-2">
        {rows.length ? rows.map((c) => (
          <Link key={c.id} href={`/admin/companies/${c.id}`} className="flex min-h-14 items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3">
            <span className="font-semibold">{c.name}</span>
            <span className="flex items-center gap-2 text-sm text-muted">{c.status !== "approved" && <span className="capitalize">{c.status}</span>}{c.scrape_enabled ? "Scraping" : "Not scraping"}<PriorityBadge p={c.priority as Priority} /></span>
          </Link>)) : <EmptyState title="No companies match" hint="Clear the filters or add a company." />}
      </div>
      {nextCursor && <Link href={href({ cursor: nextCursor })} className="mt-4 grid h-12 place-items-center rounded-full border border-line">Load more</Link>}
    </>
  );
}
