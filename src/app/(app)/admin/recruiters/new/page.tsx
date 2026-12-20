import { requireAdminPage } from "@/lib/admin-guard";
import { companyOptions } from "@/lib/admin-lists";
import { createRecruiter } from "@/app/actions/admin-manage";
import { RecruiterForm } from "@/components/RecruiterForm";
export default async function NewRecruiter() {
  await requireAdminPage();
  return (<><h1 className="mb-4 font-display text-2xl font-bold">Add recruiter</h1><RecruiterForm action={createRecruiter} companies={await companyOptions()} submit="Create recruiter" />
    <p className="mt-3 max-w-xl text-sm text-muted">The account is created and confirmed straight away. Share the temporary password with the recruiter.</p></>);
}
