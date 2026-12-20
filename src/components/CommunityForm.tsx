"use client";
import { useActionState } from "react";
import { saveCommunity, saveCommunityRules } from "@/app/actions/communities";
type D = { name: string; slug: string; description: string; aiBrief: string; active: boolean; rules: string };
const field = "w-full rounded-input border border-line bg-bg px-3 py-2";
export function CommunityForm({ id, d }: { id: string | null; d: D }) {
  const [s1, a1, p1] = useActionState(saveCommunity.bind(null, id), undefined);
  const [s2, a2, p2] = useActionState(saveCommunityRules.bind(null, id ?? ""), undefined);
  return (
    <div className="mt-3 grid gap-3">
      <form action={a1} className="grid gap-2">
        <input name="name" defaultValue={d.name} placeholder="Name, e.g. AI Fresher" aria-label="Name" className={`${field} h-11`} />
        {!id && <input name="slug" defaultValue={d.slug} placeholder="Slug (optional)" aria-label="Slug" className={`${field} h-11`} />}
        <input name="description" defaultValue={d.description} placeholder="Short description for users" aria-label="Description" className={`${field} h-11`} />
        <textarea name="aiBrief" defaultValue={d.aiBrief} rows={3} placeholder="Tell the AI which jobs belong here" aria-label="AI brief" className={field} />
        <label className="flex min-h-11 items-center justify-between text-sm"><span>Active</span><input type="checkbox" name="active" defaultChecked={d.active} className="size-5 accent-[#B6F24A]" /></label>
        {s1?.error && <p role="alert" className="text-sm text-[#FF9A9A]">{s1.error}</p>}
        {s1?.ok && <p role="status" className="text-sm text-ok">{s1.ok}</p>}
        <button disabled={p1} className="h-11 rounded-full bg-accent font-semibold text-bg disabled:opacity-60">{id ? "Save community" : "Add community"}</button>
      </form>
      {id && (
        <form action={a2} className="grid gap-2">
          <label className="text-sm text-muted">Rules, one per line (role, level, work_mode, keyword, city; add x3 for weight)</label>
          <textarea name="rules" defaultValue={d.rules} rows={5} placeholder={"role: Data / ML x3\nlevel: fresher x2\nkeyword: machine learning"} className={field} />
          {s2?.error && <p role="alert" className="text-sm text-[#FF9A9A]">{s2.error}</p>}
          {s2?.ok && <p role="status" className="text-sm text-ok">{s2.ok}</p>}
          <button disabled={p2} className="h-11 rounded-full border border-line text-sm disabled:opacity-60">Save rules</button>
        </form>
      )}
    </div>
  );
}
