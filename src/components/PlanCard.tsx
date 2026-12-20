import { ACTION_LABELS, type Quota } from "@/lib/plans";
export function PlanCard({ q }: { q: Quota }) {
  return (
    <section className="mt-4 rounded-card border border-line bg-surface p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-semibold">Your plan</h2>
        <span className="rounded-full bg-accent px-3 py-0.5 text-sm font-semibold text-bg">{q.label}</span>
      </div>
      {q.expires_at && <p className="mt-1 text-xs text-muted">Active until {new Date(q.expires_at).toLocaleDateString()}</p>}
      <ul className="mt-3 grid gap-1.5 text-sm">
        {q.limits.map((l) => (
          <li key={l.action} className="flex justify-between"><span className="text-muted">{ACTION_LABELS[l.action] ?? l.action}</span>
            <span>{l.limit === null ? "Unlimited" : `${l.used} of ${l.limit} used today`}</span></li>
        ))}
      </ul>
    </section>
  );
}
