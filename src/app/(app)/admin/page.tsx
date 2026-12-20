import Link from "next/link";
import { requireAdminPage } from "@/lib/admin-guard";
import { queueCounts } from "@/lib/admin-data";
export default async function AdminHome() {
  await requireAdminPage();
  const c = await queueCounts();
  const add = [["Add company", "/admin/companies/new"], ["Add recruiter", "/admin/recruiters/new"], ["Add job", "/admin/jobs/new"]];
  const manage = [["Review queue", "/admin/queue", `${c.companies + c.jobs + c.recruiters} waiting`], ["Companies", "/admin/companies", "Add, edit, remove"], ["Recruiters", "/admin/recruiters", "Trust, companies, remove"], ["Jobs", "/admin/jobs", "Add, edit, close, remove"], ["Users", "/admin/users", "Roles, plans and bans"], ["Plans", "/admin/plans", "Free, Plus, Premium and limits"]];
  return (
    <>
      <h1 className="font-display text-2xl font-bold">Admin</h1>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {add.map(([l, h]) => <Link key={h} href={h} className="grid h-14 place-items-center rounded-full bg-accent font-semibold text-bg">{l}</Link>)}
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {manage.map(([l, h, m]) => <Link key={h} href={h} className="rounded-card border border-line bg-surface p-4"><p className="font-display font-semibold">{l}</p><p className="text-sm text-muted">{m}</p></Link>)}
      </div>
    </>
  );
}
