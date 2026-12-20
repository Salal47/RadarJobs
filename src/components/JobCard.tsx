import Link from "next/link";
import type { Job } from "@/lib/data";
import { PriorityBadge, SourceBadge } from "./Badges";
export function JobCard({ job }: { job: Job }) {
  return (
    <Link href={`/jobs/${job.id}`} className="block rounded-card border border-line bg-surface p-4 transition-colors hover:border-accent/50">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm text-muted">{job.company}<PriorityBadge p={job.priority} /></div>
        {job.match !== null && <span className="font-display text-lg font-bold text-accent">{job.match}%</span>}
      </div>
      <h3 className="mt-1 font-display text-lg font-semibold">{job.title}</h3>
      <p className="text-sm text-muted">{[job.level, job.mode, job.location].filter(Boolean).join(", ")}</p>
      <div className="mt-3 flex items-center justify-between"><SourceBadge source={job.source} verified={job.verified} /><span className="text-xs text-muted">{job.ago} ago</span></div>
    </Link>
  );
}
