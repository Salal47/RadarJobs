import { requireAdminPage } from "@/lib/admin-guard";
import { companyOptions } from "@/lib/admin-lists";
import { createJob } from "@/app/actions/admin-manage";
import { JobForm } from "@/components/JobForm";
export default async function NewJob() {
  await requireAdminPage();
  return (<><h1 className="mb-4 font-display text-2xl font-bold">Add job</h1><JobForm action={createJob} companies={await companyOptions()} submit="Add job" /></>);
}
