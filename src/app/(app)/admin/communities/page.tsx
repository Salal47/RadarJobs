import { requireAdminPage } from "@/lib/admin-guard";
import { saveCommunityLimit, deleteCommunity } from "@/app/actions/communities";
import { CommunityForm } from "@/components/CommunityForm";
import { ConfirmButton } from "@/components/ConfirmButton";

export default async function AdminCommunities() {
  const { supabase } = await requireAdminPage();
  const [{ data: cs }, { data: rules }, { data: plans }, { data: limits }, { data: counts }] = await Promise.all([
    supabase.from("communities").select("id,slug,name,description,ai_brief,active").order("name").limit(200),
    supabase.from("community_rules").select("community_id,kind,value,weight").limit(2000),
    supabase.from("plans").select("key,label").order("sort").limit(50),
    supabase.from("plan_community_limits").select("plan,max_joined,can_browse").limit(100),
    supabase.from("user_communities").select("community_id").limit(5000),
  ]);
  const members = (id: string) => (counts ?? []).filter((r) => r.community_id === id).length;
  const rulesText = (id: string) => (rules ?? []).filter((r) => r.community_id === id).map((r) => `${r.kind}: ${r.value}${r.weight > 1 ? ` x${r.weight}` : ""}`).join("\n");
  return (
    <>
      <h1 className="font-display text-2xl font-bold">Communities</h1>
      <p className="text-sm text-muted">Create communities, set the rules used for user suggestions, and choose how many each plan can join.</p>

      <section className="mt-4 rounded-card border border-line bg-surface p-4">
        <h2 className="font-display text-lg font-semibold">Plan limits</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {(plans ?? []).map((p) => {
            const l = limits?.find((x) => x.plan === p.key);
            return (
              <form key={p.key} action={saveCommunityLimit.bind(null, p.key)} className="grid gap-2 rounded-input border border-line p-3">
                <p className="font-semibold">{p.label}</p>
                <label className="flex items-center justify-between gap-2 text-sm"><span className="text-muted">Max communities</span>
                  <input name="max" type="number" min={0} defaultValue={l?.max_joined ?? ""} placeholder="Unlimited" className="h-11 w-24 rounded-input border border-line bg-bg px-3 text-right" /></label>
                <label className="flex min-h-11 items-center justify-between text-sm"><span className="text-muted">Can browse all</span>
                  <input type="checkbox" name="browse" defaultChecked={l?.can_browse ?? false} className="size-5 accent-[#B6F24A]" /></label>
                <button className="h-11 rounded-full border border-line text-sm">Save</button>
              </form>
            );
          })}
        </div>
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {(cs ?? []).map((c) => (
          <section key={c.id} className="rounded-card border border-line bg-surface p-4">
            <div className="flex items-center justify-between"><h2 className="font-display text-lg font-semibold">{c.name}</h2><span className="text-xs text-muted">{members(c.id)} members{c.active ? "" : " (inactive)"}</span></div>
            <p className="text-xs text-muted">/{c.slug}</p>
            <CommunityForm id={c.id} d={{ name: c.name, slug: c.slug, description: c.description, aiBrief: c.ai_brief, active: c.active, rules: rulesText(c.id) }} />
            <div className="mt-2"><ConfirmButton action={deleteCommunity.bind(null, c.id)} label="Delete community" confirmLabel="Yes, delete" /></div>
          </section>
        ))}
      </div>

      <section className="mt-6 max-w-xl rounded-card border border-line bg-surface p-4">
        <h2 className="font-display text-lg font-semibold">Add a community</h2>
        <CommunityForm id={null} d={{ name: "", slug: "", description: "", aiBrief: "", active: true, rules: "" }} />
      </section>
    </>
  );
}
