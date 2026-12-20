export const EmptyState = ({ title, hint }: { title: string; hint: string }) => (
  <div className="rounded-card border border-dashed border-line p-8 text-center"><p className="font-display font-semibold">{title}</p><p className="mt-1 text-sm text-muted">{hint}</p></div>
);
