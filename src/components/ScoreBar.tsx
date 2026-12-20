export function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-20 text-muted">{label}</span>
      <div className="h-2 flex-1 rounded-full bg-line"><div className="h-2 rounded-full bg-accent" style={{ width: `${value}%` }} /></div>
      <span className="w-8 text-right">{value}</span>
    </div>
  );
}
