import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/admin-guard";
import { companyOptions } from "@/lib/admin-lists";
import { deleteJob, updateJob } from "@/app/actions/admin-manage";
import { JobForm } from "@/components/JobForm";
import { ConfirmButton } from "@/components/ConfirmButton";
export default async function EditJob({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdminPage();
  const { id } = await params;
  const { data: j } = await supabase.from("jobs").select("*").eq("id", id).maybeSingle();
  if (!j) notFound();
  let companies = await companyOptions();
  if (!companies.some((c) => c.id === j.company_id)) {
    const { data: c } = await supabase.from("companies").select("id,name").eq("id", j.company_id).maybeSingle();
    if (c) companies = [c, ...companies];
  }
  return (
    <>
      <h1 className="font-display text-2xl font-bold">{j.title}</h1>
      <p className="mb-4 text-sm text-muted">Source: {j.source}. Set Status to Closed or Hidden to take it off the feed.</p>
      <JobForm action={updateJob.bind(null, id)} companies={companies} d={j} submit="Save changes" edit />
      <h2 className="mb-1 mt-10 font-display text-xl font-semibold">Remove job</h2>
      <p className="mb-3 text-sm text-muted">Deletes the job for everyone. Use Closed or Hidden if you may need it again.</p>
      <ConfirmButton action={deleteJob.bind(null, id)} label="Delete job" confirmLabel="Yes, delete job" />
    </>
  );
}
