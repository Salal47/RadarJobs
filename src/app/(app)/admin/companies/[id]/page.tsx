import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateCompany } from "@/app/actions/admin";
import { deleteCompany } from "@/app/actions/admin-manage";
import { CompanyForm } from "@/components/CompanyForm";
import { SourceForm } from "@/components/SourceForm";
import { ConfirmButton } from "@/components/ConfirmButton";
export default async function EditCompany({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await createClient();
  const { data: c } = await sb.from("companies").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();
  const { data: src } = await sb.from("sources").select("kind,url,last_success_at,last_failure_at,consecutive_failures").eq("company_id", id).limit(1).maybeSingle();
  const when = (v: string | null) => (v ? new Date(v).toLocaleString() : "never");
  return (
    <>
      <h1 className="font-display text-2xl font-bold">{c.name}</h1>
      <p className="mb-4 text-sm capitalize text-muted">{c.status}</p>
      <CompanyForm action={updateCompany.bind(null, id)} d={c} submit="Save changes" edit />
      <h2 className="mb-1 mt-10 font-display text-xl font-semibold">Job source</h2>
      <p className="mb-3 text-sm text-muted">{src ? `Last success ${when(src.last_success_at)}, last failure ${when(src.last_failure_at)}, ${src.consecutive_failures} failures in a row.` : "No source yet. The worker will try to detect one from the careers link, or set it here."}</p>
      <SourceForm companyId={id} kind={src?.kind} url={src?.url ?? c.careers_url ?? ""} />
      <h2 className="mb-1 mt-10 font-display text-xl font-semibold">Remove company</h2>
      <p className="mb-3 max-w-xl text-sm text-muted">Deletes the company with its jobs, source and tracked links. This cannot be undone.</p>
      <ConfirmButton action={deleteCompany.bind(null, id)} label="Delete company" confirmLabel="Yes, delete company" />
    </>
  );
}
