import { requireAdminPage } from "@/lib/admin-guard";
import { ACTION_LABELS } from "@/lib/plans";
import { savePlanLimits, deletePlan } from "@/app/actions/admin-plans";
import { PlanForm } from "@/components/PlanForm";
import { ConfirmButton } from "@/components/ConfirmButton";
export default async function AdminPlans() {
  const { supabase } = await requireAdminPage();
  const [{ data: plans }, { data: limits }] = await Promise.all([
    supabase.from("plans").select("key,label,description,sort,active").order("sort").order("key").limit(50),
    supabase.from("plan_limits").select("plan,action,daily_limit").limit(500),
  ]);
  const lim = (p: string, a: string) => limits?.find((l) => l.plan === p && l.action === a)?.daily_limit ?? null;
  return (
    <>
      <h1 className="font-display text-2xl font-bold">Plans</h1>
      <p className="text-sm text-muted">Daily limits per plan. Leave a box empty for unlimited. Set a user&apos;s plan on the Users page.</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {(plans ?? []).map((p) => (
          <section key={p.key} className="rounded-card border border-line bg-surface p-4">
            <div className="flex items-center justify-between"><h2 className="font-display text-lg font-semibold">{p.label}</h2><span className="text-xs text-muted">{p.key}{p.active ? "" : " (inactive)"}</span></div>
            <form action={savePlanLimits.bind(null, p.key)} className="mt-3 grid gap-2">
              {Object.entries(ACTION_LABELS).map(([a, label]) => (
                <label key={a} className="flex items-center justify-between gap-3 text-sm"><span className="text-muted">{label} per day</span>
                  <input name={`limit_${a}`} type="number" min={0} defaultValue={lim(p.key, a) ?? ""} placeholder="Unlimited" className="h-11 w-28 rounded-input border border-line bg-bg px-3 text-right" /></label>
              ))}
              <button className="mt-1 h-11 rounded-full border border-line text-sm">Save limits</button>
            </form>
            <details className="mt-3"><summary className="min-h-11 cursor-pointer py-2 text-sm text-accent">Edit name and status</summary>
              <PlanForm d={{ key: p.key, label: p.label, description: p.description, sort: p.sort, active: p.active }} submit="Save plan" /></details>
            {p.key !== "free" && <div className="mt-2"><ConfirmButton action={deletePlan.bind(null, p.key)} label="Delete plan" confirmLabel="Yes, delete plan" /></div>}
          </section>
        ))}
      </div>
      <section className="mt-6 max-w-xl rounded-card border border-line bg-surface p-4">
        <h2 className="font-display text-lg font-semibold">Add a plan</h2>
        <p className="mb-3 text-sm text-muted">It starts with the Free plan&apos;s limits. Change them after saving.</p>
        <PlanForm submit="Add plan" />
      </section>
    </>
  );
}
