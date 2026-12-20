import Link from "next/link";
import { requireAdminPage } from "@/lib/admin-guard";
import { listAdminUsers } from "@/lib/admin-lists";
import { setBanned, setUserRole } from "@/app/actions/admin-manage";
import { setUserPlan } from "@/app/actions/admin-plans";
import { EmptyState } from "@/components/EmptyState";
export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; cursor?: string }> }) {
  const { user, supabase } = await requireAdminPage();
  const { q = "", role = "", cursor } = await searchParams;
  const [{ rows, nextCursor }, { data: plans }] = await Promise.all([listAdminUsers({ q, role, cursor }), supabase.from("plans").select("key,label").order("sort").limit(50)]);
  const href = (o: Record<string, string>) => `/admin/users?${new URLSearchParams({ q, role, ...o })}`;
  const chip = (on: boolean) => `grid min-h-11 place-items-center whitespace-nowrap rounded-full border px-4 text-sm ${on ? "border-accent bg-accent text-bg" : "border-line"}`;
  return (
    <>
      <h1 className="font-display text-2xl font-bold">Users</h1>
      <form className="mt-4"><input name="q" defaultValue={q} placeholder="Search by name" className="h-12 w-full rounded-input border border-line bg-surface px-4" /></form>
      <div className="mt-3 flex gap-2 overflow-x-auto">
        {[["All", ""], ["Users", "user"], ["Recruiters", "recruiter"], ["Moderators", "moderator"], ["Admins", "admin"]].map(([l, v]) => <Link key={l} href={href({ role: v })} className={chip(role === v)}>{l}</Link>)}
      </div>
      <div className="mt-4 grid gap-2 md:grid-cols-2">
        {rows.length ? rows.map((u) => (
          <div key={u.id} className="rounded-card border border-line bg-surface p-4">
            <div className="flex items-center justify-between"><p className="font-semibold">{u.display_name ?? "No name"}{u.id === user.id && <span className="text-sm text-muted"> (you)</span>}</p><span className="flex items-center gap-2"><span className="rounded-full bg-surface px-2.5 py-0.5 text-xs capitalize text-accent">{u.plan}</span>{u.banned_at && <span className="rounded-full bg-[#3A1E22] px-2.5 py-0.5 text-xs text-[#FF9A9A]">Banned</span>}</span></div>
            <form action={setUserPlan.bind(null, u.id)} className="mt-3 flex gap-2">
              <select name="plan" defaultValue={u.plan} aria-label="Plan" className="h-11 min-w-0 flex-1 rounded-input border border-line bg-bg px-3 text-sm">{(plans ?? []).map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}</select>
              <input type="date" name="expires" defaultValue={u.plan_expires_at?.slice(0, 10) ?? ""} aria-label="Plan ends (optional)" className="h-11 rounded-input border border-line bg-bg px-2 text-sm" />
              <button className="h-11 rounded-full border border-line px-4 text-sm">Save plan</button>
            </form>
            {u.id !== user.id && (
              <div className="mt-3 flex flex-col gap-2">
                <form action={setUserRole.bind(null, u.id)} className="flex gap-2">
                  <select name="role" defaultValue={u.role} aria-label="Role" className="h-11 flex-1 rounded-input border border-line bg-bg px-3 text-sm capitalize">{["user", "recruiter", "moderator", "admin"].map((r) => <option key={r}>{r}</option>)}</select>
                  <button className="h-11 rounded-full border border-line px-4 text-sm">Save role</button>
                </form>
                <form action={setBanned.bind(null, u.id, !u.banned_at)}><button className="h-11 w-full rounded-full border border-line text-sm">{u.banned_at ? "Unban user" : "Ban user"}</button></form>
              </div>)}
          </div>)) : <EmptyState title="No users match" hint="Clear the search or the role filter." />}
      </div>
      {nextCursor && <Link href={href({ cursor: nextCursor })} className="mt-4 grid h-12 place-items-center rounded-full border border-line">Load more</Link>}
    </>
  );
}
