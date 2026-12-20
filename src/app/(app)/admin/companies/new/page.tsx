import { CompanyForm } from "@/components/CompanyForm";
import { createCompany } from "@/app/actions/admin";
export default function NewCompany() {
  return (<><h1 className="mb-4 font-display text-2xl font-bold">Add company</h1>
    <CompanyForm action={createCompany} submit="Add company" />
    <p className="mt-3 max-w-xl text-sm text-muted">With a careers link, the worker detects the job board type on its next run. You can override it on the next screen.</p></>);
}
