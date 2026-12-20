import { notFound } from "next/navigation";
import { requireAdminPage, one } from "@/lib/admin-guard";
import { companyOptions } from "@/lib/admin-lists";
import { addMembership, deleteRecruiter, removeMembership, revokeRecruiterAccess, setTrust, updateRecruiter } from "@/app/actions/admin-manage";
import { RecruiterForm } from "@/components/RecruiterForm";
import { ConfirmButton } from "@/components/ConfirmButton";
const sel = "h-12 flex-1 rounded-input border border-line bg-surface px-4";
export default async function EditRecruiter({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdminPage();
  const { id } = await params;
  const { data: r } = await supabase.from("recruiter_profiles").select("user_id,linkedin_url,work_email,trust,profile:profiles!user_id(display_name)").eq("user_id", id).maybeSingle();
  if (!r) notFound();
  const [{ data: members }, companies] = await Promise.all([
    supabase.from("company_members").select("id,status,companies(name)").eq("user_id", id),
    companyOptions(),
  ]);
  const name = one(r.profile)?.display_name ?? "Recruiter";
  return (
    <>
      <h1 className="font-display text-2xl font-bold">{name}</h1>
      <p className="mb-4 text-sm text-muted">{r.work_email}</p>
      <RecruiterForm action={updateRecruiter.bind(null, id)} d={{ name, linkedin: r.linkedin_url ?? "", email: r.work_email ?? "" }} submit="Save changes" edit />

      <h2 className="mb-2 mt-10 font-display text-xl font-semibold">Trust</h2>
      <form action={setTrust.bind(null, id)} className="flex max-w-xl gap-2">
        <select name="trust" defaultValue={r.trust} className={sel}><option value="none">None: cannot post</option><option value="verified">Verified: posts are reviewed</option><option value="trusted">Trusted: posts go live</option></select>
        <button className="h-12 rounded-full border border-line px-5">Save</button>
      </form>

      <h2 className="mb-2 mt-10 font-display text-xl font-semibold">Companies</h2>
      <div className="grid max-w-xl gap-2">
        {(members ?? []).map((m) => (
          <form key={m.id} action={removeMembership.bind(null, m.id, id)} className="flex min-h-12 items-center justify-between rounded-card border border-line bg-surface px-4">
            <span>{one(m.companies)?.name} <span className="text-sm capitalize text-muted">({m.status})</span></span>
            <button className="text-sm text-[#FF9A9A]">Remove</button>
          </form>))}
        {!members?.length && <p className="text-sm text-muted">Not a member of any company yet.</p>}
      </div>
      <form action={addMembership.bind(null, id)} className="mt-3 flex max-w-xl gap-2">
        <select name="companyId" defaultValue="" className={sel}><option value="" disabled>Add to a company</option>{companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <button className="h-12 rounded-full border border-line px-5">Add</button>
      </form>

      <h2 className="mb-1 mt-10 font-display text-xl font-semibold">Remove access</h2>
      <p className="mb-3 max-w-xl text-sm text-muted">Revoke removes trust and company links and hides their jobs. Delete also removes the account.</p>
      <div className="flex flex-wrap gap-3">
        <ConfirmButton action={revokeRecruiterAccess.bind(null, id)} label="Revoke access" confirmLabel="Yes, revoke" />
        <ConfirmButton action={deleteRecruiter.bind(null, id)} label="Delete account" confirmLabel="Yes, delete account" />
      </div>
    </>
  );
}
