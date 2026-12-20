import Link from "next/link";
import { notFound } from "next/navigation";
import { getJob } from "@/lib/data";
import { PriorityBadge, SourceBadge } from "@/components/Badges";
export default async function JobDetail({ params }: { params: Promise<{ id: string }> }) {
  const job = await getJob((await params).id);
  if (!job) notFound();
  return (
    <article className="max-w-2xl">
      <Link href={`/companies/${job.slug}`} className="flex items-center gap-2 text-muted">{job.company}<PriorityBadge p={job.priority} /></Link>
      <h1 className="mt-1 font-display text-3xl font-bold">{job.title}</h1>
      <p className="mt-1 text-muted">{[job.level, job.mode, job.location].filter(Boolean).join(", ")}</p>
      <div className="mt-3 flex items-center gap-3"><SourceBadge source={job.source} verified={job.verified} />{job.match !== null && <span className="text-sm text-accent">{job.match}% match</span>}</div>
      <p className="mt-6 whitespace-pre-line leading-relaxed">{job.description || "No description provided."}</p>
      <div className="mt-6 flex gap-3">
        {job.applyUrl && <a href={job.applyUrl} target="_blank" rel="noopener noreferrer" className="grid h-12 flex-1 place-items-center rounded-full bg-accent font-semibold text-bg">Apply on company site</a>}
        <button className="h-12 rounded-full border border-line px-5 text-muted">Report</button>
      </div>
    </article>
  );
}
