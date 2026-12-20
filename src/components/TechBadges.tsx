// Tech stack as badges. `max` limits how many show on a card; the rest become "+N more". Leave `max` off to show all.
export function TechBadges({ items, max }: { items: string[] | null | undefined; max?: number }) {
  const all = items ?? [];
  if (!all.length) return null;
  const shown = max ? all.slice(0, max) : all, rest = all.length - shown.length;
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((s) => <span key={s} className="rounded-full bg-info-bg px-2.5 py-0.5 text-xs text-info">{s}</span>)}
      {rest > 0 && <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">+{rest} more</span>}
    </div>
  );
}
