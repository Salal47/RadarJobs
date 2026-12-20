import Link from "next/link";
import { listCompanies } from "@/lib/data";
import { PriorityBadge } from "@/components/Badges";
import { EmptyState } from "@/components/EmptyState";
import { TechBadges } from "@/components/TechBadges";
export default async function Companies({ searchParams }: { searchParams: Promise<{ q?: string; cursor?: string }> }) {
  const { q = "", cursor } = await searchParams;
  const { rows, nextCursor } = await listCompanies({ q, cursor });
  return (
    <>
      <div className="flex items-center justify-between"><h1 className="font-display text-2xl font-bold">Companies</h1><Link href="/companies/suggest" className="text-sm text-accent">Suggest a company</Link></div>
      <form className="mt-4"><input name="q" defaultValue={q} placeholder="Search companies" className="h-12 w-full rounded-input border border-line bg-surface px-4" /></form>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {rows.length ? rows.map((c) => (
          <Link key={c.id} href={`/companies/${c.slug}`} className="rounded-card border border-line bg-surface p-4">
            <div className="flex items-center justify-between"><h2 className="font-display text-lg font-semibold">{c.name}</h2><PriorityBadge p={c.priority} /></div>
            <p className="text-sm text-muted">{[c.industry, c.size_range && `${c.size_range} people`].filter(Boolean).join(", ")}</p>
            <div className="mt-3"><TechBadges items={c.tech_stack} max={8} /></div>
          </Link>
        )) : <EmptyState title="No companies found" hint="Try another name, or suggest one to add." />}
      </div>
      {nextCursor && <Link href={`/companies?${new URLSearchParams({ q, cursor: nextCursor })}`} className="mt-4 grid h-12 place-items-center rounded-full border border-line">Load more</Link>}
    </>
  );
}
