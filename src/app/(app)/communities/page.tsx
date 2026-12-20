import Link from "next/link";
import { getMyCommunities, type Community } from "@/lib/communities";
import { joinCommunity, leaveCommunity } from "@/app/actions/communities";
import { EmptyState } from "@/components/EmptyState";

function Row({ c, action, label, ghost, disabled }: { c: Community; action: (fd: FormData) => Promise<void>; label: string; ghost?: boolean; disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface p-4">
      <div className="min-w-0">
        <Link href={`/jobs?community=${c.slug}`} className="font-semibold hover:text-accent">{c.name}</Link>
        {c.description && <p className="mt-0.5 text-sm text-muted">{c.description}</p>}
      </div>
      <form action={action}><button disabled={disabled} className={`h-11 shrink-0 rounded-full px-5 text-sm disabled:opacity-50 ${ghost ? "border border-line" : "bg-accent font-semibold text-bg"}`}>{label}</button></form>
    </div>
  );
}

export default async function Communities() {
  const { limit, joined, suggested, browse } = await getMyCommunities();
  const full = limit.max_joined !== null && joined.length >= limit.max_joined;
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-2xl font-bold">Communities</h1>
      <p className="text-sm text-muted">
        Joined {joined.length}{limit.max_joined !== null ? ` of ${limit.max_joined}` : ""}. Jobs from your communities show on the Jobs page.
      </p>

      <h2 className="mb-2 mt-6 text-sm text-muted">Your communities</h2>
      <div className="grid gap-3">
        {joined.length ? joined.map((c) => <Row key={c.id} c={c} action={leaveCommunity.bind(null, c.id)} label="Leave" ghost />)
          : <EmptyState title="No communities yet" hint="Save your roles and level on Me to get suggestions." />}
      </div>

      {suggested.length > 0 && <>
        <h2 className="mb-2 mt-6 text-sm text-muted">Suggested for you</h2>
        <div className="grid gap-3">{suggested.map((c) => full ? <Row key={c.id} c={c} action={joinCommunity.bind(null, c.id)} label="Limit reached" ghost disabled /> : <Row key={c.id} c={c} action={joinCommunity.bind(null, c.id)} label="Join" />)}</div>
      </>}

      {limit.can_browse ? (
        browse.filter((c) => !suggested.some((s) => s.id === c.id)).length > 0 && <>
          <h2 className="mb-2 mt-6 text-sm text-muted">Browse all</h2>
          <div className="grid gap-3">{browse.filter((c) => !suggested.some((s) => s.id === c.id)).map((c) => full ? <Row key={c.id} c={c} action={joinCommunity.bind(null, c.id)} label="Limit reached" ghost disabled /> : <Row key={c.id} c={c} action={joinCommunity.bind(null, c.id)} label="Join" />)}</div>
        </>
      ) : (
        <p className="mt-6 rounded-card border border-line bg-surface p-4 text-sm text-muted">Your plan joins suggested communities only. Upgrade to browse every community.</p>
      )}
      {full && <p className="mt-4 text-sm text-muted">You reached your plan limit. Leave a community to join another.</p>}
    </div>
  );
}
